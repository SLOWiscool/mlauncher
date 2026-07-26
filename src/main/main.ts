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
      sandbox: false
    },
    show: false,
    backgroundColor: '#0a0a12'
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
    shell.openExternal(url)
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

  const forward = (channel: string) => {
    core.on(channel, (data: any) => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send(channel, data)
      }
    })
  }

  forward('notification')

  core.logger.on('log', (entry: any) => {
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

  fwd(core.downloads, 'task-progress')
  fwd(core.downloads, 'task-completed')
  fwd(core.downloads, 'task-error')
  fwd(core.downloads, 'queue-progress')
  fwd(core.installer, 'install:progress')
  fwd(core.installer, 'install:complete')
  fwd(core.installer, 'install:error', 'install:error')
  fwd(core.launchEngine, 'process:output')
  fwd(core.launchEngine, 'process:exited')
  fwd(core.launchEngine, 'process:crashed')
  fwd(core.launchEngine, 'launch:started')
  fwd(core.launchEngine, 'launch:complete')
  fwd(core.launchEngine, 'launch:status')
  fwd(core.launchEngine, 'game:loaded')
  fwd(core.launchEngine, 'game:outofmemory')
  fwd(core.auth, 'account:changed')
  fwd(core.auth, 'auth:device_code')
  fwd(core.auth, 'auth:completed')
  fwd(core.auth, 'auth:cancelled')
  fwd(core.auth, 'auth:timeout')
  fwd(core.auth, 'auth:token_received')
  fwd(core.auth, 'auth:error')
  fwd(core.modLoaders, 'install:status', 'modloaders:install:status')
  fwd(core.modLoaders, 'install:progress', 'modloaders:install:progress')
  fwd(core.modLoaders, 'install:complete', 'modloaders:install:complete')
  fwd(core.modLoaders, 'install:error', 'modloaders:install:error')
  fwd(core.mods, 'mods:updated')
  fwd(core.mods, 'mod:installed')
  fwd(core.mods, 'mod:removed')
  fwd(core.mods, 'mod:toggled')
  fwd(core.mods, 'mod:error')
  fwd(core.resourcePacks, 'packs:updated', 'resourcepacks:updated')
  fwd(core.resourcePacks, 'pack:installed', 'resourcepacks:installed')
  fwd(core.resourcePacks, 'pack:toggled', 'resourcepacks:toggled')
  fwd(core.shaderPacks, 'packs:updated', 'shaderpacks:updated')
  fwd(core.shaderPacks, 'pack:installed', 'shaderpacks:installed')
  fwd(core.shaderPacks, 'pack:toggled', 'shaderpacks:toggled')
  fwd(core.worlds, 'worlds:updated')
  fwd(core.worlds, 'world:created')
  fwd(core.worlds, 'world:deleted')
  fwd(core.worlds, 'world:renamed')
  fwd(core.worlds, 'world:duplicated')
  fwd(core.worlds, 'world:exported')
  fwd(core.worlds, 'world:imported')
  fwd(core.worlds, 'world:backup_created')
  fwd(core.worlds, 'world:restored')
  fwd(core.discord, 'connected', 'discord:connected')
  fwd(core.discord, 'disconnected', 'discord:disconnected')
  fwd(core.themes, 'theme:loaded')
  fwd(core.themes, 'theme:changed')
  fwd(core.themes, 'theme:updated')
  fwd(core.themes, 'theme:installed')
  fwd(core.themes, 'theme:removed')
  fwd(core.updater, 'check:started', 'updater:check:started')
  fwd(core.updater, 'check:uptodate', 'updater:check:uptodate')
  fwd(core.updater, 'check:available', 'updater:check:available')
  fwd(core.updater, 'check:error', 'updater:check:error')
  fwd(core.updater, 'download:started', 'updater:download:started')
  fwd(core.updater, 'download:completed', 'updater:download:completed')
  fwd(core.updater, 'download:error', 'updater:download:error')
  fwd(core.updater, 'install:starting', 'updater:install:starting')
  fwd(core.updater, 'install:completed', 'updater:install:completed')
  fwd(core.updater, 'install:error', 'updater:install:error')
  fwd(core.updater, 'rollback:completed', 'updater:rollback:completed')
  fwd(core.modpacks, 'install:status', 'modpack:install:status')
  fwd(core.modpacks, 'install:progress', 'modpack:install:progress')
  fwd(core.modpacks, 'install:complete', 'modpack:install:complete')
  fwd(core.modpacks, 'install:error', 'modpack:install:error')
  fwd(core.modpacks, 'export:status', 'modpack:export:status')
  fwd(core.modpacks, 'export:complete', 'modpack:export:complete')
  fwd(core.modpacks, 'export:error', 'modpack:export:error')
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
