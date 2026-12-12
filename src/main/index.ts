import { app, shell, BrowserWindow, dialog, ipcMain } from 'electron'
import path, { join } from 'path'
import dotenv from 'dotenv'
import { electronApp, optimizer } from '@electron-toolkit/utils'
import icon from '../../resources/favicon.ico?asset'
import { registerRoute } from '../lib/electron-router-dom'
import { setupAutoUpdater } from './auto-updater'
import log from 'electron-log/main'
import { startPocketBase, stopPocketBase } from './database-setup'
import { registerEnvIpcHandlers } from './get-env'
import { registerBackupDownloadIpc, registerBackupUploadIpc, registerRestoreIpc } from './backup'

const ENV_PATH = app.isPackaged
  ? path.join(app.getPath('userData'), 'data', '.env')
  : path.join(process.cwd(), '.env')

export const DOTENV = dotenv.config({ path: ENV_PATH })

const DATA_PATH = !app.isPackaged
  ? join(process.cwd(), 'database', 'pb_data')
  : join(app.getPath('userData'), 'data', 'pb_data')

let forceClose = false

log.initialize();
//error logger
log.transports.file.resolvePathFn = () => {
  if (app.isPackaged) {
    return path.join(app.getPath('userData'), 'logs', 'error.log')
  } else {
    return path.join(process.cwd(), 'logs', 'error.log')
  }
}

log.transports.file.level = 'error'
log.errorHandler.startCatching()

process.on('uncaughtException', (error) => {
  dialog.showErrorBox('Startup Error', error.stack || error.message)
  log.error('Failed during startup:', error)
})


function createWindow(): void {
  const mainWindow = new BrowserWindow({
    width: 900,
    height: 670,
    show: false,
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : { icon }),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow.maximize()

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  mainWindow.on('close', async (e) => {
    if (forceClose) return

    // Stop the window from closing immediately
    e.preventDefault()

    const { response } = await dialog.showMessageBox(mainWindow, {
      type: 'question',
      buttons: ['Cancel', 'Close Window'],
      defaultId: 0,
      cancelId: 0,
      title: 'Confirm Close',
      message: 'Are you sure you want to close this window?',
      detail: 'Any unsaved changes may be lost.'
    })

    if (response === 1) {
      forceClose = true
      mainWindow.close()
    }
  })

  mainWindow.webContents.on('before-input-event', (event, input) => {
    // Block Ctrl+R / Cmd+R (including Ctrl+Shift+R)
    if ((input.control || input.meta) && input.key.toLowerCase() === 'r') {
      event.preventDefault()
    }

    // Optional: Also block F5
    if (input.key === 'F5') {
      event.preventDefault()
    }
  })

  //initialize Electron Router
  registerRoute({
    id: 'main',
    browserWindow: mainWindow,
    devServerUrl: process.env['ELECTRON_RENDERER_URL'],
    htmlFile: path.join(__dirname, '../renderer/index.html')
  })

  if (app.isPackaged == false) {
    mainWindow.webContents.openDevTools({
      mode: 'detach',
      title: 'Development Developer Tools'
    })
  }

  setupAutoUpdater(mainWindow)
}

const hasSingleInstanceLock = app.requestSingleInstanceLock()

if (hasSingleInstanceLock) {
  app.on('second-instance', () => {
    const mainWindow = BrowserWindow.getAllWindows()[0]
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.focus()
    }
  })
} else {
  app.quit()
}

app.whenReady().then(async () => {
  if (!hasSingleInstanceLock) return

  if (DOTENV.error) {
    dialog.showErrorBox(
      'Configuration Error',
      'Could not load the configuration file, please consult with the developer. It looks like you tried to install this without consulting first with the developer\n\r	ԅ(≖‿≖ԅ)'
    )
    app.quit()
    return
  }
  // Set app user model id for windows
  electronApp.setAppUserModelId('com.vicnz.wms')

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  try {
    await startPocketBase()
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    log.error('PocketBase startup failed', error)
    dialog.showErrorBox('PocketBase Startup Error', message)
    app.quit()
    return
  }

  registerEnvIpcHandlers();
  registerBackupUploadIpc();
  registerBackupDownloadIpc();
  registerRestoreIpc(DATA_PATH);

  createWindow()

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

ipcMain.handle('app:relaunch', async () => {
  forceClose = true

  try {
    await stopPocketBase()
  } catch (error) {
    log.error('Error stopping PocketBase before restart:', error)
  }

  // Wait for Windows file handles and TCP port to release
  await new Promise((resolve) => setTimeout(resolve, 1000))

  app.releaseSingleInstanceLock()
  app.relaunch();
  app.exit(0); // Exits immediately so the relaunched instance takes over cleanly
});

ipcMain.handle('app:exit', async () => {
  forceClose = true
  try {
    await stopPocketBase()
  } catch (error) {
    log.error('Error stopping PocketBase before restart:', error)
  }
  app.exit(0);
})

//end pocketbase
app.on('before-quit', stopPocketBase)

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
