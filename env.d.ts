/// <reference types="vite/client" />

interface ImportMetaEnv {
    readonly VITE_POCKETBASE_URL: string,
    readonly MAIN_VITE_POCKETBASE_SUPERUSER_EMAIL: string,
    readonly MAIN_VITE_POCKETBASE_SUPERUSER_PASSWORD: string
}

interface ImportMeta {
    readonly env: ImportMetaEnv
}