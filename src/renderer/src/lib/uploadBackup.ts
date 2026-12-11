import db from '@lib/db'

export async function uploadValidatedBackup(
    arrayBuffer: ArrayBuffer,
    fileName: string
): Promise<void> {
    const pbAdmin = db.getSuperuserInstance()

    if (!pbAdmin.authStore.isValid) {
        throw new Error('Superuser session is not authenticated')
    }

    const zipFile = new File([arrayBuffer], fileName, { type: 'application/zip' })

    await pbAdmin.backups.upload({
        file: zipFile,
    })
}