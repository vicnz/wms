import { contextBridge, ipcRenderer, shell } from 'electron';
import { electronAPI } from '@electron-toolkit/preload';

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

// Custom APIs for renderer
const api = {
  checkForUpdate: () => {
    return ipcRenderer.invoke('check-for-updates')
  },
  externalLink: (url: string) => shell.openExternal(url),
  getEnv: (keys: string[]) => ipcRenderer.invoke('env:get', keys) as Promise<Record<string, string | undefined>>,
  downloadToFile: (payload: { url: string; fileName: string }) =>
    ipcRenderer.invoke('backups:downloadToFile', payload) as Promise<{
      saved: boolean
      filePath?: string
    }>,
  pickAndInspectZip: (): Promise<BackupZipCheckResult> =>
    ipcRenderer.invoke('backups:pickAndInspectZip'),
  readZipBuffer: (filePath: string): Promise<ArrayBuffer> =>
    ipcRenderer.invoke('backups:readZipBuffer', filePath),
  restorePocketBase: (zipBuffer: ArrayBuffer) =>
    ipcRenderer.invoke('pb:restore', zipBuffer),
  relaunchApp: () => ipcRenderer.invoke('app:relaunch'),
  exitApp: () => ipcRenderer.invoke('app:exit')
}

export type ApiType = typeof api

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}
