import { EventEmitter } from 'events'
import { DirectoryManager } from './directories/DirectoryManager'
import { Logger } from './logging/Logger'
import { SettingsManager } from './settings/SettingsManager'
import { ProfileManager } from './profiles/ProfileManager'
import { InstallationManager } from './installations/InstallationManager'
import { JavaDetector } from './java/JavaDetector'
import { JavaRuntimeManager } from './java/JavaRuntimeManager'
import { FileVerifier } from './files/FileVerifier'
import { DownloadManager } from './downloads/DownloadManager'
import { NotificationService } from './notifications/NotificationService'
import { ManifestManager, AssetManager, LibraryManager, VersionInstaller } from './minecraft'
import { NativeExtractor, LaunchEngine } from './launch'
import { AuthManager } from './auth/AuthManager'
import { ModLoaderManager } from './modloaders/ModLoaderManager'
import { ModrinthApi } from './modrinth/ModrinthApi'
import { ModManager } from './mods/ModManager'
import { ModpackManager } from './modpacks/ModpackManager'
import { ResourcePackManager } from './resources/ResourcePackManager'
import { ShaderPackManager } from './shaders/ShaderPackManager'
import { WorldManager } from './worlds/WorldManager'
import { DiscordRPC } from './discord/DiscordRPC'
import { ThemeManager } from './themes/ThemeManager'
import { UpdateManager } from './updater/UpdateManager'

export interface CoreConfig {
  baseDir?: string
  gameDir?: string
}

export class LauncherCore extends EventEmitter {
  public readonly directories: DirectoryManager
  public readonly logger: Logger
  public readonly settings: SettingsManager
  public readonly profiles: ProfileManager
  public readonly installations: InstallationManager
  public readonly javaDetector: JavaDetector
  public readonly javaRuntimes: JavaRuntimeManager
  public readonly fileVerifier: FileVerifier
  public readonly downloads: DownloadManager
  public readonly notifications: NotificationService
  public readonly manifest: ManifestManager
  public readonly assets: AssetManager
  public readonly libraries: LibraryManager
  public readonly installer: VersionInstaller
  public readonly nativeExtractor: NativeExtractor
  public readonly launchEngine: LaunchEngine
  public readonly auth: AuthManager
  public readonly modLoaders: ModLoaderManager
  public readonly modrinth: ModrinthApi
  public readonly mods: ModManager
  public readonly modpacks: ModpackManager
  public readonly resourcePacks: ResourcePackManager
  public readonly shaderPacks: ShaderPackManager
  public readonly worlds: WorldManager
  public readonly discord: DiscordRPC
  public readonly themes: ThemeManager
  public readonly updater: UpdateManager

  private initialized: boolean = false

  constructor(config: CoreConfig = {}) {
    super()

    // Initialize in dependency order
    this.directories = new DirectoryManager(config.baseDir, config.gameDir)
    this.logger = new Logger('', 10000)
    this.settings = new SettingsManager('')
    this.profiles = new ProfileManager('')
    this.installations = new InstallationManager('')
    this.javaDetector = new JavaDetector()
    this.fileVerifier = new FileVerifier()
    this.downloads = new DownloadManager(this.fileVerifier)
    this.notifications = new NotificationService()
    this.javaRuntimes = new JavaRuntimeManager(this.javaDetector, this.directories, this.logger)
    this.manifest = new ManifestManager(this.directories, this.logger, this.fileVerifier)
    this.assets = new AssetManager(this.directories, this.logger, this.fileVerifier, this.downloads)
    this.libraries = new LibraryManager(this.directories, this.logger, this.fileVerifier)
    this.nativeExtractor = new NativeExtractor(this.directories, this.logger)
    this.launchEngine = new LaunchEngine(
      this.manifest, this.libraries, this.directories,
      this.javaRuntimes, this.logger, this.nativeExtractor
    )
    this.installer = new VersionInstaller(this.manifest, this.assets, this.libraries, this.directories, this.logger, this.fileVerifier)
    this.auth = new AuthManager(config.baseDir || this.directories.getBaseDir(), this.logger)
    this.modrinth = new ModrinthApi(this.logger)
    this.mods = new ModManager(this.logger, this.modrinth)
    this.modLoaders = new ModLoaderManager(this.logger, this.downloads, this.fileVerifier, this.directories)
    this.modpacks = new ModpackManager(this.logger, this.downloads)
    this.resourcePacks = new ResourcePackManager(this.logger)
    this.shaderPacks = new ShaderPackManager(this.logger)
    this.worlds = new WorldManager(this.logger)
    this.discord = new DiscordRPC(this.logger)
    this.themes = new ThemeManager(config.baseDir || this.directories.getBaseDir(), this.logger)
    this.updater = new UpdateManager(this.logger, this.downloads)
  }

  async init(): Promise<void> {
    if (this.initialized) return

    // 1. Initialize directories first
    await this.directories.init()

    // 2. Update paths that depend on directories
    this.logger['logFile'] = this.directories.getLogFilePath()
    this.settings['filePath'] = this.directories.getSettingsPath()
    this.profiles['filePath'] = this.directories.getProfilesPath()
    this.installations['filePath'] = this.directories.getInstallationsPath()

    // 3. Start logging
    this.logger.start()
    this.logger.info('Core', 'Launcher core initializing')

    // 4. Wire up event propagation from core services
    this.wireEvents()

    // 5. Load settings and profiles
    await this.settings.load()
    this.auth.setMicrosoftClientId(
      process.env.MLAUNCHER_MICROSOFT_CLIENT_ID ||
      this.settings.get().auth.microsoftClientId
    )
    await this.profiles.load()
    await this.installations.load()
    await this.javaRuntimes.init()

    // 6. Initialize new services
    await this.auth.initialize()
    await this.themes.initialize()
    try {
      const gameDir = this.directories.getGameDir()
      await this.mods.initialize(gameDir)
      await this.resourcePacks.initialize(gameDir)
      await this.shaderPacks.initialize(gameDir)
      await this.worlds.initialize(gameDir)
    } catch (error) {
      this.logger.warn('Core', `Some services failed to init: ${(error as Error).message}`)
    }

    // Apply settings to services
    this.applySettings()

    this.initialized = true
    this.logger.info('Core', 'Launcher core initialized successfully')
    this.emit('initialized')
  }

  async shutdown(): Promise<void> {
    this.logger.info('Core', 'Shutting down launcher core')

    await this.settings.save()
    await this.profiles.save()
    await this.installations.save()
    await this.discord.disconnect()
    await this.logger.stop()

    this.initialized = false
    this.emit('shutdown')
  }

  isInitialized(): boolean {
    return this.initialized
  }

  private wireEvents(): void {
    // Propagate notifications to the core
    this.notifications.on('notification', (notification) => {
      this.logger.info('Notification', `[${notification.type}] ${notification.title}: ${notification.message}`)
      this.emit('notification', notification)
    })

    // Log download events
    this.downloads.on('task-completed', (task) => {
      this.logger.info('Download', `Completed: ${task.label}`, { taskId: task.id, size: task.size })
    })

    this.downloads.on('task-error', (task) => {
      this.logger.warn('Download', `Error: ${task.label} - ${task.error}`, { taskId: task.id })
    })

    // Installer events
    this.installer.on('install:progress', (progress) => {
      this.emit('install:progress', progress)
    })

    this.installer.on('install:complete', (versionId) => {
      this.logger.info('Installer', `Installation completed: ${versionId}`)
    })

    this.installer.on('install:error', (versionId, error) => {
      this.logger.error('Installer', `Installation error: ${versionId} - ${error.message}`)
    })

    // Launch engine events
    this.launchEngine.on('process:output', (event: any) => {
      const line = typeof event === 'string' ? event : (event.line || event.text || event.data || JSON.stringify(event))
      const isError = typeof event === 'object' && event.type === 'stderr'
      if (isError) {
        this.logger.warn('Minecraft', line)
      } else {
        this.logger.info('Minecraft', line)
      }
      this.emit('process:output', event)
    })
    this.launchEngine.on('process:exited', (data) => this.emit('process:exited', data))
    this.launchEngine.on('process:crashed', (report) => this.emit('process:crashed', report))
    this.launchEngine.on('launch:started', (data) => this.emit('launch:started', data))
    this.launchEngine.on('launch:complete', (result) => this.emit('launch:complete', result))
    this.launchEngine.on('launch:status', (status) => this.emit('launch:status', status))
    this.launchEngine.on('game:loaded', (data) => this.emit('game:loaded', data))
    this.launchEngine.on('game:outofmemory', () => this.emit('game:outofmemory'))
  }

  private applySettings(): void {
    const settings = this.settings.get()

    // Apply directory overrides
    if (settings.directories.gameDir) {
      this.directories.setGameDir(settings.directories.gameDir)
    }
    if (settings.directories.launcherDir) {
      this.directories.setBaseDir(settings.directories.launcherDir)
    }

    // Apply download settings
    this.downloads.setMaxConcurrent(4)
    this.downloads.setSpeedLimit(settings.general.downloadSpeedLimit * 1024 * 1024)
  }
}
