import { EventEmitter } from 'events'
import * as path from 'path'
import type { LaunchOptions, LaunchResult, LaunchProfile, AuthData, VersionType } from './types'
import { isLegacyVersion, getVersionType } from './types'
import { JvmArguments } from './JvmArguments'
import { GameArguments } from './GameArguments'
import { NativeExtractor } from './NativeExtractor'
import { ProcessManager, EXIT_CODES } from './ProcessManager'
import { ManifestManager } from '../minecraft/ManifestManager'
import { LibraryManager } from '../minecraft/LibraryManager'
import { DirectoryManager } from '../directories/DirectoryManager'
import { JavaRuntimeManager } from '../java/JavaRuntimeManager'
import { Logger } from '../logging/Logger'
import { LauncherError, ErrorCodes } from '../errors/LauncherError'

export class LaunchEngine extends EventEmitter {
  private jvmArgsGenerator: JvmArguments
  private gameArgsGenerator: GameArguments
  private nativeExtractor: NativeExtractor
  private processManager: ProcessManager
  private manifestManager: ManifestManager
  private libraryManager: LibraryManager
  private dirManager: DirectoryManager
  private javaRuntimes: JavaRuntimeManager
  private logger: Logger

  constructor(
    manifestManager: ManifestManager,
    libraryManager: LibraryManager,
    dirManager: DirectoryManager,
    javaRuntimes: JavaRuntimeManager,
    logger: Logger,
    nativeExtractor: NativeExtractor
  ) {
    super()
    this.manifestManager = manifestManager
    this.libraryManager = libraryManager
    this.dirManager = dirManager
    this.javaRuntimes = javaRuntimes
    this.logger = logger
    this.nativeExtractor = nativeExtractor
    this.jvmArgsGenerator = new JvmArguments()
    this.gameArgsGenerator = new GameArguments()
    this.processManager = new ProcessManager(logger)

    // Forward process events
    this.processManager.on('process:output', (event) => this.emit('process:output', event))
    this.processManager.on('process:exited', (data) => this.emit('process:exited', data))
    this.processManager.on('process:crashed', (report) => this.emit('process:crashed', report))
    this.processManager.on('launch:started', (data) => this.emit('launch:started', data))
    this.processManager.on('game:loaded', (data) => this.emit('game:loaded', data))
    this.processManager.on('game:outofmemory', () => this.emit('game:outofmemory'))
  }

  async launch(profile: LaunchProfile, auth: AuthData, options?: Partial<{
    demo: boolean
    customJvmArgs: string[]
    customGameArgs: string[]
    server: { host: string; port: number }
  }>): Promise<LaunchResult> {
    const versionId = profile.versionId
    const versionType = getVersionType(versionId)

    this.logger.info('Launch', `Preparing launch for ${versionId} (${versionType})`)

    this.emit('launch:status', { step: 'resolving', message: 'Resolving version data' })

    // 1. Fetch version JSON
    const versionJson = await this.manifestManager.fetchVersionJson(versionId)

    // 2. Resolve Java
    this.emit('launch:status', { step: 'java', message: 'Resolving Java runtime' })
    const javaPath = await this.javaRuntimes.getJavaExecutablePath(
      profile.modLoader ? this.getMinecraftVersion(profile) : versionId,
      ''
    )
    const javaRuntime = await this.javaRuntimes.validateJava(javaPath)
    const javaVersion = javaRuntime?.version || { major: 17, minor: 0, patch: 0, full: '17.0.0', vendor: 'Unknown' }

    // 3. Extract natives
    this.emit('launch:status', { step: 'natives', message: 'Extracting native libraries' })
    const nativesDir = await this.nativeExtractor.extract(versionJson.libraries || [], versionId)

    // 4. Resolve libraries for classpath
    this.emit('launch:status', { step: 'classpath', message: 'Building classpath' })
    const libraryInfos = this.libraryManager.resolveLibraries(versionJson.libraries || [], versionId)
    const classpath = this.buildClasspath(libraryInfos, versionId)

    // 5. Build JVM arguments
    this.emit('launch:status', { step: 'jvm_args', message: 'Generating JVM arguments' })
    const launchOpts: LaunchOptions = {
      profile,
      javaPath,
      javaVersion,
      launcherDir: this.dirManager.getBaseDir(),
      minecraftDir: this.dirManager.getGameDir(),
      gameDir: profile.gameDir || this.dirManager.getGameDir(),
      versionJson,
      auth,
      demo: options?.demo || false,
      customJvmArgs: options?.customJvmArgs || [],
      customGameArgs: options?.customGameArgs || [],
      server: options?.server
    }

    const jvmArgs = this.jvmArgsGenerator.generate(launchOpts, classpath, nativesDir)

    // 6. Build game arguments
    this.emit('launch:status', { step: 'game_args', message: 'Generating game arguments' })
    const gameArgs = this.gameArgsGenerator.generate(launchOpts)

    // 7. Launch the process
    this.emit('launch:status', { step: 'launching', message: 'Starting Minecraft' })
    const result = await this.processManager.launch(launchOpts, jvmArgs, gameArgs, nativesDir)

    this.logger.info('Launch', `Minecraft ${versionId} launched (PID: ${result.processId})`)
    this.emit('launch:complete', result)

    return result
  }

  async launchWithDefaults(
    versionId: string,
    auth: AuthData,
    memory: { max: number; min: number },
    resolution: { width: number; height: number }
  ): Promise<LaunchResult> {
    const profile: LaunchProfile = {
      id: 'default',
      name: versionId,
      versionId,
      javaArgs: [],
      minMemory: memory.min,
      maxMemory: memory.max,
      resolution,
      gameDir: null,
      modLoader: null
    }

    return this.launch(profile, auth)
  }

  stop(): Promise<void> {
    return this.processManager.stop()
  }

  isRunning(): boolean {
    return this.processManager.isRunning()
  }

  getRecentOutput(lines?: number): string[] {
    return this.processManager.getRecentOutput(lines)
  }

  getFullOutput(): string[] {
    return this.processManager.getFullOutput()
  }

  getUptime(): number {
    return this.processManager.getUptime()
  }

  private buildClasspath(
    libraryInfos: Array<{ path: string; isNative: boolean }>,
    versionId: string
  ): string[] {
    const cp: string[] = []

    // Add non-native libraries
    for (const info of libraryInfos) {
      if (!info.isNative) {
        cp.push(path.join(this.dirManager.getLibrariesDir(), info.path))
      }
    }

    // Add client jar
    cp.push(this.dirManager.getVersionJarPath(versionId))

    return cp
  }

  private getMinecraftVersion(profile: LaunchProfile): string {
    const direct = profile.versionId.match(/(?:^|loader-)(1\.\d+(?:\.\d+)?)/)
      || profile.versionId.match(/^(1\.\d+(?:\.\d+)?)-(?:forge|neoforge)-/)
    return direct?.[1] || profile.versionId
  }

}
