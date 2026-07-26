import { app, Menu, BrowserWindow, MenuItemConstructorOptions, nativeImage, Tray, Notification, shell } from 'electron'
import * as path from 'path'
import { platform } from './PlatformInfo'

let tray: Tray | null = null

export class NativeIntegration {
  private mainWindow: BrowserWindow | null = null

  setMainWindow(window: BrowserWindow): void {
    this.mainWindow = window
  }

  createMenu(): void {
    if (!platform.detect().isMacOS) return

    const template: MenuItemConstructorOptions[] = [
      {
        label: app.name,
        submenu: [
          { label: 'About MLauncher', role: 'about' },
          { type: 'separator' },
          { label: 'Settings', accelerator: 'Cmd+,', click: () => this.sendToRenderer('navigate', '/settings') },
          { type: 'separator' },
          { label: 'Check for Updates...', click: () => this.sendToRenderer('updater:check') },
          { type: 'separator' },
          { label: 'Hide MLauncher', role: 'hide' },
          { role: 'hideOthers' },
          { role: 'unhide' },
          { type: 'separator' },
          { label: 'Quit MLauncher', role: 'quit' }
        ]
      },
      {
        label: 'File',
        submenu: [
          { label: 'New Installation', accelerator: 'Cmd+N', click: () => this.sendToRenderer('navigate', '/installations') },
          { label: 'Add Account', accelerator: 'Cmd+Shift+A', click: () => this.sendToRenderer('navigate', '/accounts') },
          { type: 'separator' },
          { label: 'Import Modpack...', accelerator: 'Cmd+O', click: () => this.sendToRenderer('dialog:importModpack') },
          { label: 'Export Modpack...', accelerator: 'Cmd+Shift+E', click: () => this.sendToRenderer('dialog:exportModpack') },
          { type: 'separator' },
          { label: 'Close Window', role: 'close' }
        ]
      },
      {
        label: 'Edit',
        submenu: [
          { role: 'undo' },
          { role: 'redo' },
          { type: 'separator' },
          { role: 'cut' },
          { role: 'copy' },
          { role: 'paste' },
          { role: 'delete' },
          { type: 'separator' },
          { role: 'selectAll' }
        ]
      },
      {
        label: 'View',
        submenu: [
          { label: 'Home', accelerator: 'Cmd+1', click: () => this.sendToRenderer('navigate', '/') },
          { label: 'Play', accelerator: 'Cmd+2', click: () => this.sendToRenderer('navigate', '/play') },
          { label: 'Mods', accelerator: 'Cmd+3', click: () => this.sendToRenderer('navigate', '/mods') },
          { label: 'Settings', accelerator: 'Cmd+,', click: () => this.sendToRenderer('navigate', '/settings') },
          { type: 'separator' },
          { label: 'Toggle Sidebar', accelerator: 'Cmd+\\', click: () => this.sendToRenderer('sidebar:toggle') },
          { type: 'separator' },
          { label: 'Toggle Developer Tools', role: 'toggleDevTools' },
          { label: 'Reload', role: 'reload' },
          { label: 'Actual Size', role: 'resetZoom' },
          { label: 'Zoom In', role: 'zoomIn' },
          { label: 'Zoom Out', role: 'zoomOut' },
          { type: 'separator' },
          { label: 'Toggle Full Screen', role: 'togglefullscreen' }
        ]
      },
      {
        label: 'Window',
        submenu: [
          { role: 'minimize' },
          { role: 'zoom' },
          { type: 'separator' },
          { role: 'front' },
          { type: 'separator' },
          { role: 'window' }
        ]
      },
      {
        label: 'Help',
        submenu: [
          { label: 'About MLauncher', click: () => this.sendToRenderer('navigate', '/about') },
          { label: 'View Logs', accelerator: 'Cmd+L', click: () => this.sendToRenderer('navigate', '/logs') },
          { type: 'separator' },
          { label: 'Report Issue', click: () => shell.openExternal('https://github.com/anomalyco/opencode/issues') }
        ]
      }
    ]

    const menu = Menu.buildFromTemplate(template)
    Menu.setApplicationMenu(menu)
  }

  removeMenu(): void {
    if (platform.detect().isMacOS) return
    Menu.setApplicationMenu(null)
  }

  createDockMenu(): void {
    if (!platform.detect().isMacOS) return

    const dockMenu = Menu.buildFromTemplate([
      {
        label: 'Play Minecraft',
        click: () => this.sendToRenderer('navigate', '/play')
      },
      {
        label: 'Recent Installations',
        click: () => this.sendToRenderer('navigate', '/installations')
      },
      { type: 'separator' },
      {
        label: 'Open Settings',
        click: () => this.sendToRenderer('navigate', '/settings')
      }
    ])

    app.dock?.setMenu(dockMenu)
  }

  createTray(): void {
    if (platform.detect().isMacOS) return

    try {
      const iconPath = platform.detect().isWindows
        ? path.join(__dirname, '../../../build/icon.ico')
        : path.join(__dirname, '../../../build/icon.png')

      tray = new Tray(nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 }))

      const contextMenu = Menu.buildFromTemplate([
        {
          label: 'Show MLauncher',
          click: () => {
            this.mainWindow?.show()
            this.mainWindow?.focus()
          }
        },
        {
          label: 'Play Minecraft',
          click: () => {
            this.mainWindow?.show()
            this.mainWindow?.focus()
            this.sendToRenderer('navigate', '/play')
          }
        },
        { type: 'separator' },
        {
          label: 'Quit',
          click: () => app.quit()
        }
      ])

      tray.setToolTip('MLauncher')
      tray.setContextMenu(contextMenu)

      tray.on('double-click', () => {
        this.mainWindow?.show()
        this.mainWindow?.focus()
      })
    } catch {
      // Tray creation failed silently
    }
  }

  createJumpList(): void {
    if (!platform.detect().isWindows) return

    try {
      app.setJumpList([
        {
          type: 'tasks',
          name: 'Quick Actions',
          items: [
            { type: 'task', title: 'Play Minecraft', program: process.execPath, args: '--play', iconPath: process.execPath, iconIndex: 0 },
            { type: 'task', title: 'Manage Mods', program: process.execPath, args: '--mods', iconPath: process.execPath, iconIndex: 0 },
            { type: 'task', title: 'Settings', program: process.execPath, args: '--settings', iconPath: process.execPath, iconIndex: 0 }
          ]
        }
      ])
    } catch {
      // Jump list not supported
    }
  }

  sendNativeNotification(title: string, body: string): void {
    try {
      const notification = new Notification({ title, body, icon: path.join(__dirname, '../../../build/icon.png') })
      notification.on('click', () => {
        this.mainWindow?.show()
        this.mainWindow?.focus()
      })
      notification.show()
    } catch {
      // Notification failed silently
    }
  }

  setupWindowBehaviour(): void {
    if (!this.mainWindow) return

    const info = platform.detect()

    if (info.isMacOS) {
      // Native traffic light buttons
      this.mainWindow.setWindowButtonPosition?.({ x: 12, y: 12 })
      this.mainWindow.on('enter-full-screen', () => {
        this.sendToRenderer('window:fullscreen-changed', true)
      })
      this.mainWindow.on('leave-full-screen', () => {
        this.sendToRenderer('window:fullscreen-changed', false)
      })
    }

    if (info.isLinux) {
      // Respect system dark mode preference
      this.mainWindow.on('system-context-menu', () => {
        // Linux native context menu integration
      })
    }
  }

  private sendToRenderer(channel: string, data?: any): void {
    if (this.mainWindow && !this.mainWindow.isDestroyed()) {
      this.mainWindow.webContents.send(channel, data)
    }
  }
}

export const nativeIntegration = new NativeIntegration()
