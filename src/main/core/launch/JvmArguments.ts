import * as path from 'path'
import { isLegacyVersion, getMainClass } from './types'
import type { LaunchOptions } from './types'

export class JvmArguments {
  generate(options: LaunchOptions, classpath: string[], nativesDir: string): string[] {
    const args: string[] = []

    // Memory
    args.push(...this.memoryArgs(options))
    args.push(...this.gcArgs(options))

    // Library path for natives
    args.push(`-Djava.library.path=${nativesDir}`)

    // Legacy compatibility flags
    args.push(...this.compatFlags(options))

    // System properties for modern versions
    if (!isLegacyVersion(options.profile.versionId)) {
      args.push(...this.systemProperties(options))
    }

    // Custom user JVM args
    args.push(...options.customJvmArgs)

    // Classpath
    args.push('-cp')
    args.push(classpath.join(path.delimiter))

    // Main class
    args.push(getMainClass(options.versionJson))

    return args
  }

  private memoryArgs(options: LaunchOptions): string[] {
    const maxMem = options.profile.maxMemory > 0 ? options.profile.maxMemory : 4096
    const minMem = options.profile.minMemory > 0 ? options.profile.minMemory : Math.min(1024, maxMem)

    return [
      `-Xmx${maxMem}m`,
      `-Xms${minMem}m`
    ]
  }

  private gcArgs(options: LaunchOptions): string[] {
    const javaMajor = options.javaVersion?.major || 17

    if (isLegacyVersion(options.profile.versionId)) {
      return ['-XX:+UseG1GC', '-XX:-UseAdaptiveSizePolicy', '-XX:-OmitStackTraceInFastThrow']
    }

    if (javaMajor >= 17) {
      return [
        '-XX:+UseG1GC',
        '-XX:+ParallelRefProcEnabled',
        '-XX:MaxGCPauseMillis=200',
        '-XX:+UnlockExperimentalVMOptions',
        '-XX:+DisableExplicitGC',
        '-XX:+AlwaysPreTouch',
        '-XX:G1NewSizePercent=30',
        '-XX:G1MaxNewSizePercent=40',
        '-XX:G1HeapRegionSize=8M',
        '-XX:G1ReservePercent=20',
        '-XX:G1HeapWastePercent=5',
        '-XX:G1MixedGCCountTarget=4',
        '-XX:InitiatingHeapOccupancyPercent=15',
        '-XX:G1MixedGCLiveThresholdPercent=90',
        '-XX:G1RSetUpdatingPauseTimePercent=5',
        '-XX:SurvivorRatio=32',
        '-XX:+PerfDisableSharedMem',
        '-XX:MaxTenuringThreshold=1'
      ]
    }

    // Java 8-16
    return [
      '-XX:+UseG1GC',
      '-XX:-UseAdaptiveSizePolicy',
      '-XX:-OmitStackTraceInFastThrow',
      '-XX:+UseStringDeduplication'
    ]
  }

  private compatFlags(options: LaunchOptions): string[] {
    const javaMajor = options.javaVersion?.major || 17
    const versionId = options.profile.versionId
    const flags: string[] = []

    // Modern Java compatibility
    if (javaMajor >= 16) {
      flags.push('--add-opens', 'java.base/java.lang=ALL-UNNAMED')
      flags.push('--add-opens', 'java.base/java.util=ALL-UNNAMED')
      flags.push('--add-opens', 'java.base/java.lang.reflect=ALL-UNNAMED')
      flags.push('--add-opens', 'java.base/java.text=ALL-UNNAMED')
      flags.push('--add-opens', 'java.desktop/java.awt=ALL-UNNAMED')
      flags.push('--add-opens', 'java.desktop/java.awt.font=ALL-UNNAMED')
      flags.push('--add-opens', 'java.desktop/java.awt.color=ALL-UNNAMED')
    }

    if (javaMajor >= 17) {
      flags.push('--add-opens', 'java.base/sun.security.util=ALL-UNNAMED')
      flags.push('--add-opens', 'java.base/sun.reflect.annotation=ALL-UNNAMED')
    }

    // Old versions need additional compat
    if (isLegacyVersion(versionId)) {
      flags.push('-Djava.awt.headless=true')
      flags.push('-Dorg.lwjgl.util.NoUseES=true')
      flags.push('-Dorg.lwjgl.librarypath=')

      if (javaMajor >= 17) {
        flags.push('-Dnet.java.games.input.librarypath=')
      }
    }

    return flags
  }

  private systemProperties(options: LaunchOptions): string[] {
    const versionJson = options.versionJson
    const versionId = options.profile.versionId
    const assetIndex = versionJson?.assetIndex

    return [
      `-Dminecraft.client.jar=${path.join(options.minecraftDir, 'versions', versionId, `${versionId}.jar`)}`,
      `-Dminecraft.launcher.brand=mlauncher`,
      `-Dminecraft.launcher.version=1.0.0`,
      `-Dminecraft.version=${versionId}`,
      `-Dlog4j.configurationFile=${this.getLog4jPath(options)}`,
      `-Dlog4j2.formatMsNoStyle=true`,
      `-Dlog4j.skipJansi=true`,
      ...(assetIndex ? [`-Dminecraft.assetsDir=${path.join(options.minecraftDir, 'assets')}`] : [])
    ].filter(Boolean)
  }

  private getLog4jPath(options: LaunchOptions): string {
    const logging = options.versionJson?.logging
    if (logging?.client?.file?.id) {
      return path.join(options.minecraftDir, 'assets', 'log_configs', logging.client.file.id)
    }
    return ''
  }
}
