import { app, BrowserWindow, dialog, ipcMain } from 'electron'
import electronUpdater, { type AppUpdater } from 'electron-updater'
import log from 'electron-log/main'

const { autoUpdater }: { autoUpdater: AppUpdater } = electronUpdater

export function setupAutoUpdater(mainWindow: BrowserWindow) {
  if (!app.isPackaged) return

  autoUpdater.autoDownload = false
  autoUpdater.autoInstallOnAppQuit = true

  autoUpdater.on('update-available', async (info) => {
    const { response } = await dialog.showMessageBox(mainWindow, {
      type: 'question',
      title: 'Update Available',
      message: `Version ${info.version} is available.`,
      detail: 'Would you like to download it now?',
      buttons: ['Download', 'Later'],
      defaultId: 0,
      cancelId: 1
    })

    if (response === 0) {
      void autoUpdater.downloadUpdate().catch((error) => {
        log.error('Failed to download update:', error)
      })
    }
  })

  autoUpdater.on('update-not-available', async () => {
    mainWindow.setProgressBar(-1)

    await dialog.showMessageBox(mainWindow, {
      type: 'info',
      title: 'No Available Updates',
      message: 'You are using the latest version of the WMS'
    })
  })

  autoUpdater.on('download-progress', (progress) => {
    mainWindow.setProgressBar(progress.percent / 100)
  })

  autoUpdater.on('update-downloaded', async (info) => {
    mainWindow.setProgressBar(-1)

    const { response } = await dialog.showMessageBox(mainWindow, {
      type: 'info',
      title: 'Update Ready',
      message: `Version ${info.version} has been downloaded.`,
      detail: 'Restart the application now to apply the update.',
      buttons: ['Restart Now', 'Later'],
      defaultId: 0,
      cancelId: 1
    })

    if (response === 0) {
      autoUpdater.quitAndInstall()
    }
  })

  autoUpdater.on('error', async (error) => {
    mainWindow.setProgressBar(-1)

    await dialog.showMessageBox(mainWindow, {
      type: 'error',
      title: 'Update Error',
      message: 'The application update failed.',
      detail: error.message,
      buttons: ['OK']
    })
  })
}

ipcMain.handle('check-for-updates', async () => {
  if (!app.isPackaged) return { status: 'dev-mode' }
  return autoUpdater.checkForUpdates()
})
