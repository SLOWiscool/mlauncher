import { app, BrowserWindow, shell, ipcMain } from 'electron'
import { join } from 'path'
import { LauncherCore } from './core'
import { registerIpcHandlers } from './ipc/handlers'
import { platform, nativeIntegration } from './platform'

let mainWindow: BrowserWindow | null = null
let core: LauncherCore | null = null

async function createWindow(): Promise<void> {
  const info = platform.detect()

  const windowOptions: Electron.BrowserWindowConstructorOptions = {
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 600,
    webPreferences: {
      preload: join(__dirname, '../preload/preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    },
    show: false,
    backgroundColor: '#0f1310'
  }

  if (info.isMacOS) {
    // macOS: use native traffic lights with titlebar
    windowOptions.frame = false
    windowOptions.titleBarStyle = 'hiddenInset'
    windowOptions.trafficLightPosition = { x: 12, y: 12 }
  } else if (info.isWindows) {
    // Windows: custom frameless with our own titlebar
    windowOptions.frame = false
    windowOptions.titleBarStyle = 'hidden'
  } else {
    // Linux: custom frameless
    windowOptions.frame = false
    windowOptions.titleBarStyle = 'hidden'
  }

  mainWindow = new BrowserWindow(windowOptions)

  // Native integration
  nativeIntegration.setMainWindow(mainWindow)
  nativeIntegration.setupWindowBehaviour()
  nativeIntegration.createDockMenu()

  if (info.isMacOS) {
    nativeIntegration.createMenu()
  }

  if (info.isWindows) {
    nativeIntegration.createJumpList()
    nativeIntegration.createTray()
  }

  mainWindow.on('ready-to-show', () => {
    mainWindow?.show()
    core?.logger.info('Window', 'Main window displayed')
  })

  mainWindow.on('maximize', () => {
    mainWindow?.webContents.send('window:maximized-changed', true)
  })

  mainWindow.on('unmaximize', () => {
    mainWindow?.webContents.send('window:maximized-changed', false)
  })

  mainWindow.on('close', async (event) => {
    const settings = core?.settings.get()
    if (settings?.general.closeBehavior === 'minimize') {
      event.preventDefault()
      mainWindow?.hide()
      return
    }
  })

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    try {
      const parsed = new URL(url)
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        void shell.openExternal(parsed.toString())
      }
    } catch {
      // Ignore malformed or unsafe URLs.
    }
    return { action: 'deny' }
  })

  if (process.env.ELECTRON_RENDERER_URL) {
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

function forwardCoreEvents(): void {
  if (!core) return
  const launcherCore = core

  const forward = (channel: string) => {
    launcherCore.on(channel, (data: any) => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send(channel, data)
      }
    })
  }

  forward('notification')

  launcherCore.logger.on('log', (entry: any) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('log', entry)
    }
  })

  const fwd = (emitter: any, event: string, channel?: string) => {
    const ch = channel || event
    emitter.on(event, (data: any) => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send(ch, data)
      }
    })
  }

  fwd(launcherCore.downloads, 'task-progress')
  fwd(launcherCore.downloads, 'task-completed')
  fwd(launcherCore.downloads, 'task-error')
  fwd(launcherCore.downloads, 'queue-progress')
  fwd(launcherCore.installer, 'install:progress')
  fwd(launcherCore.installer, 'install:complete')
  fwd(launcherCore.installer, 'install:error', 'install:error')
  fwd(launcherCore.launchEngine, 'process:output')
  fwd(launcherCore.launchEngine, 'process:exited')
  fwd(launcherCore.launchEngine, 'process:crashed')
  fwd(launcherCore.launchEngine, 'launch:started')
  fwd(launcherCore.launchEngine, 'launch:complete')
  fwd(launcherCore.launchEngine, 'launch:status')
  fwd(launcherCore.launchEngine, 'game:loaded')
  fwd(launcherCore.launchEngine, 'game:outofmemory')
  fwd(launcherCore.auth, 'account:changed')
  fwd(launcherCore.auth, 'auth:device_code')
  fwd(launcherCore.auth, 'auth:completed')
  fwd(launcherCore.auth, 'auth:cancelled')
  fwd(launcherCore.auth, 'auth:timeout')
  fwd(launcherCore.auth, 'auth:token_received')
  fwd(launcherCore.auth, 'auth:error')
  fwd(launcherCore.modLoaders, 'install:status', 'modloaders:install:status')
  fwd(launcherCore.modLoaders, 'install:progress', 'modloaders:install:progress')
  fwd(launcherCore.modLoaders, 'install:complete', 'modloaders:install:complete')
  fwd(launcherCore.modLoaders, 'install:error', 'modloaders:install:error')
  fwd(launcherCore.mods, 'mods:updated')
  fwd(launcherCore.mods, 'mod:installed')
  fwd(launcherCore.mods, 'mod:removed')
  fwd(launcherCore.mods, 'mod:toggled')
  fwd(launcherCore.mods, 'mod:error')
  fwd(launcherCore.resourcePacks, 'packs:updated', 'resourcepacks:updated')
  fwd(launcherCore.resourcePacks, 'pack:installed', 'resourcepacks:installed')
  fwd(launcherCore.resourcePacks, 'pack:toggled', 'resourcepacks:toggled')
  fwd(launcherCore.shaderPacks, 'packs:updated', 'shaderpacks:updated')
  fwd(launcherCore.shaderPacks, 'pack:installed', 'shaderpacks:installed')
  fwd(launcherCore.shaderPacks, 'pack:toggled', 'shaderpacks:toggled')
  fwd(launcherCore.worlds, 'worlds:updated')
  fwd(launcherCore.worlds, 'world:created')
  fwd(launcherCore.worlds, 'world:deleted')
  fwd(launcherCore.worlds, 'world:renamed')
  fwd(launcherCore.worlds, 'world:duplicated')
  fwd(launcherCore.worlds, 'world:exported')
  fwd(launcherCore.worlds, 'world:imported')
  fwd(launcherCore.worlds, 'world:backup_created')
  fwd(launcherCore.worlds, 'world:restored')
  fwd(launcherCore.discord, 'connected', 'discord:connected')
  fwd(launcherCore.discord, 'disconnected', 'discord:disconnected')
  fwd(launcherCore.themes, 'theme:loaded')
  fwd(launcherCore.themes, 'theme:changed')
  fwd(launcherCore.themes, 'theme:updated')
  fwd(launcherCore.themes, 'theme:installed')
  fwd(launcherCore.themes, 'theme:removed')
  fwd(launcherCore.updater, 'check:started', 'updater:check:started')
  fwd(launcherCore.updater, 'check:uptodate', 'updater:check:uptodate')
  fwd(launcherCore.updater, 'check:available', 'updater:check:available')
  fwd(launcherCore.updater, 'check:error', 'updater:check:error')
  fwd(launcherCore.updater, 'download:started', 'updater:download:started')
  fwd(launcherCore.updater, 'download:completed', 'updater:download:completed')
  fwd(launcherCore.updater, 'download:error', 'updater:download:error')
  fwd(launcherCore.updater, 'install:starting', 'updater:install:starting')
  fwd(launcherCore.updater, 'install:completed', 'updater:install:completed')
  fwd(launcherCore.updater, 'install:error', 'updater:install:error')
  fwd(launcherCore.updater, 'rollback:completed', 'updater:rollback:completed')
  fwd(launcherCore.modpacks, 'install:status', 'modpack:install:status')
  fwd(launcherCore.modpacks, 'install:progress', 'modpack:install:progress')
  fwd(launcherCore.modpacks, 'install:complete', 'modpack:install:complete')
  fwd(launcherCore.modpacks, 'install:error', 'modpack:install:error')
  fwd(launcherCore.modpacks, 'export:status', 'modpack:export:status')
  fwd(launcherCore.modpacks, 'export:complete', 'modpack:export:complete')
  fwd(launcherCore.modpacks, 'export:error', 'modpack:export:error')
}

async function initCore(): Promise<void> {
  core = new LauncherCore()

  registerIpcHandlers(core)
  forwardCoreEvents()

  try {
    await core.init()
    core.logger.info('Main', 'Core initialized successfully')
    core.logger.info('Platform', `OS: ${platform.detect().os}, Arch: ${platform.detect().arch}, ${platform.detect().isRosetta2 ? 'Rosetta 2' : 'Native'}`)
  } catch (error: any) {
    console.error('Failed to initialize core:', error)
  }
}

ipcMain.on('window:minimize', () => {
  mainWindow?.minimize()
})

ipcMain.on('window:maximize', () => {
  if (mainWindow?.isMaximized()) {
    mainWindow.unmaximize()
  } else {
    mainWindow?.maximize()
  }
})

ipcMain.on('window:close', () => {
  mainWindow?.close()
})

ipcMain.handle('window:isMaximized', () => {
  return mainWindow?.isMaximized() ?? false
})

// Platform info IPC
ipcMain.handle('platform:info', () => platform.detect())
ipcMain.handle('platform:getMinecraftDir', () => platform.getMinecraftDataDir())
ipcMain.handle('platform:getLauncherDir', () => platform.getLauncherDataDir('mlauncher'))
ipcMain.handle('platform:getDefaultJavaHome', () => platform.getDefaultJavaHome())
ipcMain.handle('platform:getJavaArch', () => platform.getJavaArch())
ipcMain.handle('platform:formatFileSize', (_event, bytes: number) => {
  const { paths } = require('./platform/Paths')
  return paths.formatFileSize(bytes)
})

const gotLock = app.requestSingleInstanceLock()
if (!gotLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.focus()
    }
  })
}

app.whenReady().then(async () => {
  await initCore()
  await createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    } else {
      mainWindow?.show()
    }
  })

  // macOS: re-create dock menu after app is active
  if (platform.detect().isMacOS) {
    nativeIntegration.createDockMenu()
  }
})

app.on('window-all-closed', async () => {
  if (core) {
    await core.shutdown()
  }
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('before-quit', async () => {
  if (core) {
    await core.shutdown()
  }
})
