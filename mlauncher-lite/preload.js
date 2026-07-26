const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('mlauncher', {
  getInstances: () => ipcRenderer.invoke('get-instances'),
  saveInstances: (i) => ipcRenderer.invoke('save-instances', i),
  getSettings: () => ipcRenderer.invoke('get-settings'),
  saveSettings: (s) => ipcRenderer.invoke('save-settings', s),
  detectJava: () => ipcRenderer.invoke('detect-java'),
  launchInstance: (id) => ipcRenderer.invoke('launch-instance', id),
  windowMinimize: () => ipcRenderer.invoke('window-minimize'),
  windowMaximize: () => ipcRenderer.invoke('window-maximize'),
  windowClose: () => ipcRenderer.invoke('window-close'),
  onLaunchLog: (cb) => ipcRenderer.on('launch-log', (_, d) => cb(d)),
  onLaunchError: (cb) => ipcRenderer.on('launch-error', (_, d) => cb(d)),
  onLaunchProgress: (cb) => ipcRenderer.on('launch-progress', (_, d) => cb(d)),
})
