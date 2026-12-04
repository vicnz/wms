import { app } from 'electron'
import { join } from 'path'
import fs from 'node:fs'
import { spawn, spawnSync, type ChildProcess } from 'node:child_process'

const BINARY_PATH = !app.isPackaged
    ? join(process.cwd(), 'database', 'pocketbase.exe')
    : join(process.resourcesPath, 'data', 'pocketbase.exe')

const MIGRATIONS_PATH = !app.isPackaged
    ? join(process.cwd(), 'database', 'pb_migrations')
    : join(process.resourcesPath, 'data', 'pb_migrations')

const DATA_PATH = !app.isPackaged
    ? join(process.cwd(), 'database', 'pb_data')
    : join(app.getPath('userData'), 'data', 'pb_data')

let pocketbase: ChildProcess | undefined

function createInitialSuperuser(binaryPath: string, dataDir: string): void {
    if (fs.existsSync(join(dataDir, 'data.db'))) return

    const email = process.env.MAIN_VITE_POCKETBASE_SUPERUSER_EMAIL
    const password = process.env.MAIN_VITE_POCKETBASE_SUPERUSER_PASSWORD

    if (!email || !password) {
        throw new Error(
            'POCKETBASE_SUPERUSER_EMAIL and POCKETBASE_SUPERUSER_PASSWORD are required before initializing a new local PocketBase database.'
        )
    }

    const result = spawnSync(
        binaryPath,
        ['superuser', 'create', email, password, `--dir=${dataDir}`],
        { windowsHide: true, encoding: 'utf8' }
    )

    if (result.error || result.status !== 0) {
        throw new Error(
            `Failed to create the initial PocketBase superuser: ${result.error?.message ?? result.stderr}`
        )
    }
}

export async function startPocketBase(): Promise<void> {
    const isDev = !app.isPackaged
    const configuredAddress = process.env.VITE_POCKETBASE_URL

    if (!configuredAddress) {
        throw new Error('POCKETBASE_URL is required.')
    }

    const pocketbaseUrl = configuredAddress.startsWith('http')
        ? configuredAddress
        : `http://${configuredAddress}`
    const pocketbaseAddress = new URL(pocketbaseUrl).host

    fs.mkdirSync(DATA_PATH, { recursive: true })

    if (!isDev) {
        createInitialSuperuser(BINARY_PATH, DATA_PATH)
    }

    // pocketbase = spawn(
    //     BINARY_PATH,
    //     [
    //         'serve',
    //         `--http=${pocketbaseAddress}`,
    //         `--dir=${DATA_PATH}`,
    //         `--migrationsDir=${MIGRATIONS_PATH}`
    //     ],
    //     { windowsHide: true, stdio: 'inherit' }
    // )
    const child = spawn(
        BINARY_PATH,
        [
            'serve',
            `--http=${pocketbaseAddress}`,
            `--dir=${DATA_PATH}`,
            `--migrationsDir=${MIGRATIONS_PATH}`
        ],
        { windowsHide: true, stdio: 'inherit' }
    )

    pocketbase = child

    await new Promise<void>((resolve, reject) => {
        child.once('spawn', resolve)
        child.once('error', reject)
    })

    for (let attempt = 0; attempt < 50; attempt++) {
        try {
            const response = await fetch(`${pocketbaseUrl}/api/health`)
            if (response.ok) return
        } catch {
            // PocketBase is still starting.
        }

        await new Promise((resolve) => setTimeout(resolve, 100))
    }

    throw new Error('Pocketbase did not become ready in time')
}

export function stopPocketBase(): void {
    if (pocketbase && !pocketbase.killed) {
        pocketbase.kill()
    }
}