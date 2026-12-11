import { dialog, ipcMain, net } from 'electron'
import { createWriteStream } from 'node:fs'
import { pipeline } from 'node:stream/promises'
import { Readable } from 'node:stream'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import yauzl from 'yauzl'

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

        // PocketBase backup filenames expect [a-z0-9_-].zip
        // if (!/^[a-z0-9_-]+\.zip$/.test(fileName)) {
        //     errors.push(
        //         `File name "${fileName}" should match [a-z0-9_-].zip (lowercase letters, numbers, "_" or "-").`
        //     )
        // }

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