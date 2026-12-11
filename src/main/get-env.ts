import { ipcMain } from 'electron'

const ALLOWED_ENV_KEYS = new Set([
    'VITE_POCKETBASE_URL',
    'MAIN_VITE_POCKETBASE_SUPERUSER_EMAIL',
    'MAIN_VITE_POCKETBASE_SUPERUSER_PASSWORD'
])

export function registerEnvIpcHandlers(): void {
    ipcMain.handle('env:get', (_event, keys: string[]) => {
        if (!Array.isArray(keys)) return {}

        const result: Record<string, string | undefined> = {}
        for (const key of keys) {
            if (ALLOWED_ENV_KEYS.has(key)) {
                result[key] = process.env[key]
            }
        }
        return result
    })
}