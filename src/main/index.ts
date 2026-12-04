import dotenv from 'dotenv'
import { app, shell, BrowserWindow, ipcMain, dialog } from 'electron'
import path, { join } from 'path'
import { electronApp, optimizer } from '@electron-toolkit/utils'
import icon from '../../resources/favicon.ico?asset'
import { registerRoute } from '../lib/electron-router-dom'
import { spawn, spawnSync, type ChildProcess } from 'node:child_process'
import { setupAutoUpdater } from './auto-updater'
import fs from 'node:fs'
import log from 'electron-log/main'

const ENV_PATH = app.isPackaged
  ? path.join(process.resourcesPath, '.env')
  : path.join(process.cwd(), '.env')
dotenv.config({ path: ENV_PATH })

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
let forceClose = false

//pocketbase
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
    {
      windowsHide: true,
      encoding: 'utf8'
    }
  )

  if (result.error || result.status !== 0) {
    log.error(
      `Failed to create the initial PocketBase superuser: ${result.error?.message ?? result.stderr}`
    )
    throw new Error(
      `Failed to create the initial PocketBase superuser: ${result.error?.message ?? result.stderr}`
    )
  }
}

async function startPocketBase(): Promise<void> {
  const isDev = !app.isPackaged

  const configuredAddress = process.env.VITE_POCKETBASE_URL

  if (!configuredAddress) {
    log.error('POCKETBASE_URL is required.')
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

  pocketbase = spawn(
    BINARY_PATH,
    [
      'serve',
      `--http=${pocketbaseAddress}`,
      `--dir=${DATA_PATH}`,
      `--migrationsDir=${MIGRATIONS_PATH}`
    ],
    {
      windowsHide: true,
      stdio: 'inherit'
    }
  )

  for (let attempt = 0; attempt < 50; attempt++) {
    try {
      const response = await fetch(`${pocketbaseUrl}/api/health`)
      if (response.ok) return
    } catch (error) {
      //Pocketbase is still starting
    }

    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  throw new Error('Pocketbase did not become ready in time')
}

function stopPocketBase(): void {
  if (pocketbase && !pocketbase.killed) {
    pocketbase.kill()
  }
}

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

  // Set app user model id for windows
  electronApp.setAppUserModelId('com.vicnz.wms')

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // IPC test
  ipcMain.on('ping', () => console.log('pong'))

  await startPocketBase()
  createWindow()

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

//end pocketbase
app.on('before-quit', stopPocketBase)

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
