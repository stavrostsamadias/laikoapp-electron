import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  ping: () => ipcRenderer.invoke('ping'),
  dbExecute: (query: string, params: any[] = []) => ipcRenderer.invoke('db-execute', query, params),
  saveExcel: (filename: string, data: any[]) => ipcRenderer.invoke('save-excel', { filename, data }),
  savePDF: (filename: string, html: string) => ipcRenderer.invoke('save-pdf', { filename, html }),
  migrateExcel: () => ipcRenderer.invoke('migrate-excel'),
  onMainProcessMessage: (callback: (value: any) => void) => ipcRenderer.on('main-process-message', (_event: any, value: any) => callback(value)),
})
