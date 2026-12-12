import { dialog, ipcMain, net } from 'electron'
import { createWriteStream } from 'node:fs'
import { pipeline } from 'node:stream/promises'
import { Readable } from 'node:stream'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import fs from 'fs'
import os from 'os'
import yauzl from 'yauzl'
import AdmZip from 'adm-zip'
import { checkPocketbaseInstance, startPocketBase, stopPocketBase } from './database-setup'

export interface BackupZipCheckResult {
    canceled: boolean
    filePath?: string
    fileName?: string
    size?: number
    entries?: string[]
    hasDataDb?: boolean
    hasAuxiliaryDb?: boolean
    errors: string[]
    warnings: string[]
}

export function registerBackupDownloadIpc(): void {
    ipcMain.handle(
        'backups:downloadToFile',
        async (_event, { url, fileName }: { url: string; fileName: string }) => {
            const { canceled, filePath } = await dialog.showSaveDialog({
                defaultPath: fileName,
                filters: [{ name: 'Zip Archives', extensions: ['zip'] }],
            })

            if (canceled || !filePath) {
                return { saved: false }
            }

            const response = await net.fetch(url)
            if (!response.ok || !response.body) {
                throw new Error(`Failed to download backup (${response.status} ${response.statusText})`)
            }

            const nodeStream = Readable.fromWeb(response.body as import('node:stream/web').ReadableStream)
            await pipeline(nodeStream, createWriteStream(filePath))

            return { saved: true, filePath }
        }
    )
}


function inspectZipEntries(zipPath: string): Promise<string[]> {
    return new Promise((resolve, reject) => {
        yauzl.open(zipPath, { lazyEntries: true }, (err, zipfile) => {
            if (err || !zipfile) {
                reject(err ?? new Error('Unable to open zip archive'))
                return
            }

            const entries: string[] = []
            zipfile.readEntry()

            zipfile.on('entry', (entry) => {
                entries.push(entry.fileName)
                zipfile.readEntry()
            })

            zipfile.on('end', () => resolve(entries))
            zipfile.on('error', reject)
        })
    })
}

export function registerBackupUploadIpc(): void {
    ipcMain.handle('backups:pickAndInspectZip', async (): Promise<BackupZipCheckResult> => {
        const { canceled, filePaths } = await dialog.showOpenDialog({
            properties: ['openFile'],
            filters: [{ name: 'PocketBase Backup Zip', extensions: ['zip'] }],
        })

        const filePath = filePaths[0]
        if (canceled || !filePath) {
            return { canceled: true, errors: [], warnings: [] }
        }

        const errors: string[] = []
        const warnings: string[] = []
        const fileName = path.basename(filePath)

        let entries: string[] = []
        try {
            entries = await inspectZipEntries(filePath)
        } catch (err) {
            return {
                canceled: false,
                filePath,
                fileName,
                errors: [`Invalid or corrupted zip archive: ${(err as Error).message}`],
                warnings,
            }
        }

        const normalized = entries.map((e) => e.replace(/\\/g, '/').toLowerCase())
        const hasDataDb = normalized.some((e) => e === 'data.db' || e.endsWith('/data.db'))
        const hasAuxiliaryDb = normalized.some(
            (e) => e === 'auxiliary.db' || e.endsWith('/auxiliary.db')
        )

        if (entries.length === 0) {
            errors.push('The zip archive is empty.')
        }
        if (!hasDataDb) {
            errors.push('Missing required "data.db" file inside the backup archive.')
        }
        if (!hasAuxiliaryDb) {
            warnings.push('"auxiliary.db" was not found in the archive (logs/auxiliary data may be omitted).')
        }

        const buffer = await readFile(filePath)

        return {
            canceled: false,
            filePath,
            fileName,
            size: buffer.byteLength,
            entries,
            hasDataDb,
            hasAuxiliaryDb,
            errors,
            warnings,
        }
    })

    ipcMain.handle('backups:readZipBuffer', async (_event, filePath: string): Promise<ArrayBuffer> => {
        const buf = await readFile(filePath)
        return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)
    })
}
function moveSyncSafe(src: string, dest: string): void {
    try {
        fs.renameSync(src, dest);
    } catch (err: unknown) {
        if ((err as NodeJS.ErrnoException)?.code === 'EXDEV') {
            fs.cpSync(src, dest, { recursive: true, force: true });
            fs.rmSync(src, { recursive: true, force: true });
            return;
        }
        throw err;
    }
}
export function registerRestoreIpc(pbDataPath: string): void {
    ipcMain.handle('pb:restore', async (_event, zipArrayBuffer: ArrayBuffer) => {
        const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pb-restore-'));
        const tempZipPath = path.join(tempDir, 'backup.zip');
        const tempExtractDir = path.join(tempDir, 'extracted');
        const tempBackupsHold = path.join(tempDir, 'backups_hold');

        try {
            // 1. Write ArrayBuffer to a temporary .zip file
            fs.writeFileSync(tempZipPath, Buffer.from(zipArrayBuffer));

            // 2. Extract the zip first before touching pb_data (validates zip integrity)
            const zip = new AdmZip(tempZipPath);
            zip.extractAllTo(tempExtractDir, true);

            // 3. Stop PocketBase so SQLite WAL/SHM files are released
            await stopPocketBase();
            await new Promise((r) => setTimeout(r, 2000));

            // 4. Preserve existing pb_data/backups folder across drives safely
            const existingBackupsDir = path.join(pbDataPath, 'backups');
            if (fs.existsSync(existingBackupsDir)) {
                moveSyncSafe(existingBackupsDir, tempBackupsHold);
            }

            // 5. Replace pb_data contents from extracted backup
            fs.rmSync(pbDataPath, { recursive: true, force: true });
            fs.mkdirSync(pbDataPath, { recursive: true });
            fs.cpSync(tempExtractDir, pbDataPath, { recursive: true });

            // Remove any stale -wal or -shm files copied from the archive
            for (const dbFile of ['data.db', 'auxiliary.db']) {
                for (const suffix of ['-wal', '-shm']) {
                    const staleFile = path.join(pbDataPath, `${dbFile}${suffix}`);
                    if (fs.existsSync(staleFile)) {
                        fs.rmSync(staleFile, { force: true });
                    }
                }
            }

            // 6. Restore the preserved backups folder across drives safely
            if (fs.existsSync(tempBackupsHold)) {
                fs.mkdirSync(path.dirname(existingBackupsDir), { recursive: true });
                moveSyncSafe(tempBackupsHold, existingBackupsDir);
            }

            return { success: true };
        } catch (err: any) {
            // Attempt to restart PocketBase if restore failed before completion
            if (!checkPocketbaseInstance()) startPocketBase();
            return { success: false, error: err?.message || 'Restore failed' };
        } finally {
            // Clean up temporary files
            fs.rmSync(tempDir, { recursive: true, force: true });
        }
    });
}