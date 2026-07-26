const { app, BrowserWindow, ipcMain } = require('electron')
const path = require('path')
const fs = require('fs')

const DATA_DIR = path.join(app.getPath('appData'), 'mlauncher-lite')
const INSTANCES_FILE = path.join(DATA_DIR, 'instances.json')
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json')

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true })
}

function loadJSON(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')) }
  catch { return fallback }
}

function saveJSON(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2))
}

function getInstances() { return loadJSON(INSTANCES_FILE, []) }
function saveInstances(v) { saveJSON(INSTANCES_FILE, v) }
function getSettings() { return loadJSON(SETTINGS_FILE, { ram: 2048, javaPath: '', autoDetectJava: true }) }
function saveSettings(v) { saveJSON(SETTINGS_FILE, v) }

let mainWindow

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280, height: 800, minWidth: 960, minHeight: 600,
    title: 'MLauncher Lite',
    frame: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  })
  mainWindow.loadFile(path.join(__dirname, 'src', 'index.html'))
  mainWindow.webContents.openDevTools()
}

app.whenReady().then(() => {
  ensureDataDir()
  createWindow()
})

ipcMain.handle('get-instances', () => getInstances())
ipcMain.handle('save-instances', (_, instances) => { saveInstances(instances); return true })
ipcMain.handle('get-settings', () => getSettings())
ipcMain.handle('save-settings', (_, s) => { saveSettings(s); return true })

ipcMain.handle('detect-java', async () => {
  const { execSync } = require('child_process')
  const candidates = []
  try {
    const out = execSync('where java 2>nul || which java 2>/dev/null', { encoding: 'utf8', timeout: 3000 })
    for (const line of out.trim().split('\n').filter(Boolean)) {
      const jp = line.trim()
      if (fs.existsSync(jp)) candidates.push(jp)
    }
  } catch {}
  const dirs = [
    process.env.JAVA_HOME, process.env.JRE_HOME,
    'C:\\Program Files\\Java',
    'C:\\Program Files\\Eclipse Adoptium',
    'C:\\Program Files\\Microsoft\\jdk',
    'C:\\Program Files\\Eclipse Adoptium\\jdk-21',
    'C:\\Program Files\\Eclipse Adoptium\\jre-21',
    'C:\\Program Files\\Java\\jdk-21',
    'C:\\Program Files\\Java\\jre-21'
  ].filter(Boolean)
  for (const dir of dirs) {
    try {
      const items = fs.readdirSync(dir)
      for (const item of items) {
        const jp = path.join(dir, item, 'bin', 'java.exe')
        if (fs.existsSync(jp)) candidates.push(jp)
      }
    } catch {}
  }
  if (candidates.length === 0) return null
  const java21 = candidates.find(c => c.includes('21'))
  return java21 || candidates[0]
})

ipcMain.handle('launch-instance', async (_, instanceId) => {
  const instances = getInstances()
  const inst = instances.find(i => i.id === instanceId)
  if (!inst) return { error: 'Instance not found' }

  const settings = getSettings()
  const mcPath = path.join(DATA_DIR, 'minecraft', instanceId)
  fs.mkdirSync(mcPath, { recursive: true })

  const opts = {
    authorization: {
      access_token: '0',
      client_token: '0',
      uuid: '0',
      name: inst.offlineName || 'Player',
      user_properties: '{}',
      meta: { type: 'offline', demo: false }
    },
    root: mcPath,
    version: {
      number: inst.version,
      type: 'release',
      custom: inst.version
    },
    memory: {
      max: String(settings.ram),
      min: String(Math.min(settings.ram, 1024))
    },
    javaPath: settings.javaPath || 'java',
    overrides: {
      detached: false
    }
  }

  try {
    const { Client } = require('minecraft-launcher-core')
    const launcher = new Client()
    launcher.on('data', (e) => mainWindow?.webContents.send('launch-log', e))
    launcher.on('error', (e) => mainWindow?.webContents.send('launch-error', e.message))
    launcher.on('debug', (e) => mainWindow?.webContents.send('launch-log', '[DEBUG] ' + e))
    launcher.on('progress', (e) => mainWindow?.webContents.send('launch-progress', e))

    const result = await launcher.launch(opts)
    return { success: true }
  } catch (e) {
    return { error: e.message }
  }
})

ipcMain.handle('window-minimize', () => mainWindow?.minimize())
ipcMain.handle('window-maximize', () => {
  if (mainWindow?.isMaximized()) mainWindow.unmaximize(); else mainWindow?.maximize()
})
ipcMain.handle('window-close', () => mainWindow?.close())
