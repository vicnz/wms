import { app, BrowserWindow, dialog, ipcMain } from 'electron'
import electronUpdater, { type AppUpdater } from 'electron-updater'

const { autoUpdater }: { autoUpdater: AppUpdater } = electronUpdater

export function setupAutoUpdater(mainWindow: BrowserWindow) {
  if (!app.isPackaged) return

  autoUpdater.autoDownload = true
  autoUpdater.autoInstallOnAppQuit = true
  // autoUpdater.crossOriginHeaders = () => []

  autoUpdater.on('checking-for-update', () => {
    mainWindow.webContents.send('update-status', { status: 'checking' })
   
  })

  autoUpdater.on('update-available', async (info) => {
    mainWindow.webContents.send('update-status', {
      status: 'available',
      version: info.version
    })
  })

  autoUpdater.on('update-not-available', async () => {
    mainWindow.webContents.send('update-status', { status: 'up-to-date' })
    dialog.showMessageBox(mainWindow, {
      type: 'info',
      title: "No Available Updates",
      message: "You are using the latest version of the WMS",
    })
  })

  autoUpdater.on('download-progress', async (progress) => {
    mainWindow.webContents.send('update-status', {
      status: 'downloading',
      percent: Math.round(progress.percent)
    })
  })

  autoUpdater.on('update-downloaded', async (info) => {
    mainWindow.webContents.send('update-status', {
      status: 'downloaded',
      version: info.version
    })

    const result = await dialog.showMessageBox(mainWindow, {
      type: 'info',
      title: 'Update Ready',
      message: `Version ${info.version} has been downloaded.`,
      detail: 'Restart the application now to apply the update.',
      buttons: ['Restart Now', 'Later'],
      defaultId: 0,
      cancelId: 1
    })

    if (result.response === 0) {
      autoUpdater.quitAndInstall()
    }
  })

  autoUpdater.on('error', (err) => {
    mainWindow.webContents.send('update-status', {
      status: 'error',
      message: err.message
    })
  })

  // Check once after window is ready
  autoUpdater.checkForUpdates()
}

ipcMain.handle('check-for-updates', async () => {
  if (!app.isPackaged) return { status: 'dev-mode' }
  const result = await autoUpdater.checkForUpdates();
  console.log(result)
  return result
})
