import * as fs from 'fs/promises'
import { EventEmitter } from 'events'
import type { LauncherSettings } from '../types'
import { LauncherError, ErrorCodes, ValidationError } from '../errors/LauncherError'

const DEFAULT_SETTINGS: LauncherSettings = {
  theme: {
    darkMode: true,
    accentColor: '#00b4d8',
    blurIntensity: 12,
    animationsEnabled: true,
    glassOpacity: 0.7
  },
  java: {
    executablePath: '',
    bundledJreEnabled: true,
    bundledJrePath: '',
    jvmArgs: []
  },
  memory: {
    maxRam: 4096,
    minRam: 1024
  },
  auth: {
    microsoftClientId: ''
  },
  directories: {
    gameDir: '',
    launcherDir: '',
    downloadsDir: '',
    runtimesDir: ''
  },
  general: {
    language: 'en',
    autoUpdate: true,
    downloadSpeedLimit: 0,
    discordRpc: true,
    closeBehavior: 'minimize',
    consoleMaxLines: 1000,
    showConsole: true
  },
  proxy: {
    enabled: false,
    host: '',
    port: 8080
  }
}

export class SettingsManager extends EventEmitter {
  private settings: LauncherSettings
  private filePath: string
  private saveTimeout: ReturnType<typeof setTimeout> | null = null
  private dirty: boolean = false

  constructor(filePath: string) {
    super()
    this.filePath = filePath
    this.settings = this.deepClone(DEFAULT_SETTINGS)
  }

  async load(): Promise<LauncherSettings> {
    try {
      const data = await fs.readFile(this.filePath, 'utf-8')
      const parsed = JSON.parse(data)
      this.settings = this.mergeSettings(DEFAULT_SETTINGS, parsed)
      this.dirty = false
      this.emit('settings:loaded', this.settings)
    } catch (error: any) {
      if (error.code === 'ENOENT') {
        await this.save()
        this.emit('settings:created', this.settings)
      } else {
        throw new LauncherError(
          ErrorCodes.SETTINGS_READ_FAILED,
          `Failed to read settings: ${error.message}`,
          { path: this.filePath }
        )
      }
    }

    return this.get()
  }

  async save(): Promise<void> {
    try {
      await fs.writeFile(this.filePath, JSON.stringify(this.settings, null, 2), 'utf-8')
      this.dirty = false
      this.emit('settings:saved', this.settings)
    } catch (error: any) {
      throw new LauncherError(
        ErrorCodes.SETTINGS_WRITE_FAILED,
        `Failed to save settings: ${error.message}`,
        { path: this.filePath }
      )
    }
  }

  get(): LauncherSettings
  get(key: string): unknown
  get(key?: string): LauncherSettings | unknown {
    if (key) {
      return this.deepClone((this.settings as any)[key])
    }
    return this.deepClone(this.settings)
  }

  set<K extends keyof LauncherSettings>(key: K, value: LauncherSettings[K]): void
  set(settings: Partial<LauncherSettings>): void
  set<K extends keyof LauncherSettings>(keyOrSettings: K | Partial<LauncherSettings>, value?: LauncherSettings[K]): void {
    if (typeof keyOrSettings === 'string') {
      (this.settings as any)[keyOrSettings] = this.deepClone(value)
    } else {
      this.settings = this.mergeSettings(this.settings, keyOrSettings as Partial<LauncherSettings>)
    }

    this.markDirty()
    this.emit('settings:changed', this.get())
  }

  setNested<K extends keyof LauncherSettings, SK extends keyof LauncherSettings[K]>(
    section: K,
    key: SK,
    value: LauncherSettings[K][SK]
  ): void {
    if (this.settings[section]) {
      (this.settings[section] as any)[key] = this.deepClone(value)
      this.markDirty()
      this.emit('settings:changed', this.get())
    }
  }

  reset(): void {
    this.settings = this.deepClone(DEFAULT_SETTINGS)
    this.markDirty()
    this.emit('settings:reset', this.get())
  }

  async saveDebounced(delay: number = 1000): Promise<void> {
    if (this.saveTimeout) {
      clearTimeout(this.saveTimeout)
    }

    this.saveTimeout = setTimeout(() => {
      void this.save().catch((error) => this.emit('settings:error', error))
    }, delay)
  }

  validate(): string[] {
    const errors: string[] = []

    if (this.settings.memory.maxRam < 256) {
      errors.push('Maximum RAM must be at least 256 MB')
    }
    if (this.settings.memory.minRam < 256) {
      errors.push('Minimum RAM must be at least 256 MB')
    }
    if (this.settings.memory.minRam > this.settings.memory.maxRam) {
      errors.push('Minimum RAM cannot exceed Maximum RAM')
    }
    if (
      this.settings.auth.microsoftClientId &&
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        this.settings.auth.microsoftClientId
      )
    ) {
      errors.push('Microsoft client ID must be a valid UUID')
    }
    if (this.settings.general.downloadSpeedLimit < 0) {
      errors.push('Download speed limit cannot be negative')
    }
    if (this.settings.proxy.port < 1 || this.settings.proxy.port > 65535) {
      errors.push('Proxy port must be between 1 and 65535')
    }

    return errors
  }

  private markDirty(): void {
    this.dirty = true
  }

  private mergeSettings(base: LauncherSettings, override: Partial<LauncherSettings>): LauncherSettings {
    const result = this.deepClone(base)

    for (const key of Object.keys(override) as Array<keyof LauncherSettings>) {
      if (override[key] !== undefined && typeof override[key] === 'object' && !Array.isArray(override[key])) {
        result[key] = { ...result[key], ...override[key] } as any
      } else if (override[key] !== undefined) {
        (result as any)[key] = override[key]
      }
    }

    return result
  }

  private deepClone<T>(obj: T): T {
    if (obj === null || typeof obj !== 'object') return obj
    if (Array.isArray(obj)) return obj.map(item => this.deepClone(item)) as unknown as T
    const cloned: Record<string, unknown> = {}
    for (const key of Object.keys(obj as Record<string, unknown>)) {
      cloned[key] = this.deepClone((obj as Record<string, unknown>)[key])
    }
    return cloned as T
  }
}

export { DEFAULT_SETTINGS }
