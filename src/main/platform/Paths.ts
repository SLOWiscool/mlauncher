import * as path from 'path'
import * as fs from 'fs'
import * as os from 'os'
import { platform } from './PlatformInfo'

export class CrossPlatformPaths {
  /**
   * Get the default Minecraft data directory for the current OS.
   */
  getMinecraftDir(): string {
    return platform.getMinecraftDataDir()
  }

  /**
   * Get the launcher data directory.
   */
  getLauncherDir(appName: string = 'mlauncher'): string {
    const info = platform.detect()
    if (info.isWindows) {
      return path.join(process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'), appName)
    }
    if (info.isMacOS) {
      return path.join(os.homedir(), 'Library', 'Application Support', appName)
    }
    // Linux
    const xdgData = process.env.XDG_DATA_HOME || path.join(os.homedir(), '.local', 'share')
    return path.join(xdgData, appName)
  }

  /**
   * Get the native library extension for the current platform.
   */
  getNativeLibExtension(): string {
    const info = platform.detect()
    if (info.isWindows) return '.dll'
    if (info.isMacOS) return '.dylib'
    return '.so'
  }

  /**
   * Get the Minecraft native library folder for a version.
   */
  getNativesDir(versionId: string): string {
    const info = platform.detect()
    const baseDir = process.env.APPDATA
      ? path.join(process.env.APPDATA, 'mlauncher')
      : path.join(os.homedir(), '.mlauncher')

    const osName = info.isWindows ? 'windows' : info.isMacOS ? 'osx' : 'linux'
    const arch = info.isARM64 ? 'arm64' : 'x64'

    return path.join(baseDir, 'natives', versionId, `${osName}-${arch}`)
  }

  /**
   * Get the Java path for the current platform.
   */
  getJavaPath(javaHome: string): string {
    const ext = platform.detect().isWindows ? '.exe' : ''
    return path.join(javaHome, 'bin', `java${ext}`)
  }

  /**
   * Set executable permission on a file (Unix only).
   */
  setExecutablePermission(filePath: string): void {
    if (platform.detect().isWindows) return
    try {
      fs.chmodSync(filePath, 0o755)
    } catch {
      // Ignore permission errors
    }
  }

  /**
   * Get the path to the bundled Java runtime for the current platform and arch.
   */
  getBundledJrePath(baseDir: string): string | null {
    const info = platform.detect()

    let jreDir: string
    if (info.isWindows) {
      jreDir = info.isARM64
        ? path.join(baseDir, 'runtime', 'windows-arm64')
        : path.join(baseDir, 'runtime', 'windows-x64')
    } else if (info.isMacOS) {
      jreDir = info.isARM64
        ? path.join(baseDir, 'runtime', 'macos-arm64', 'jdk-22.0.1.jdk', 'Contents', 'Home')
        : path.join(baseDir, 'runtime', 'macos-x64', 'jdk-22.0.1.jdk', 'Contents', 'Home')
    } else {
      jreDir = info.isARM64
        ? path.join(baseDir, 'runtime', 'linux-arm64')
        : path.join(baseDir, 'runtime', 'linux-x64')
    }

    const javaPath = this.getJavaPath(jreDir)
    return fs.existsSync(javaPath) ? jreDir : null
  }

  /**
   * Normalize a path for the current platform.
   */
  normalizePath(input: string): string {
    return path.normalize(input)
  }

  /**
   * Convert a path to be compatible with the current platform.
   */
  toPlatformPath(input: string): string {
    return platform.getPlatformPath(input)
  }

  /**
   * Get appropriate config directory for the platform.
   */
  getConfigDir(appName: string = 'mlauncher'): string {
    const info = platform.detect()
    if (info.isWindows) {
      return path.join(process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'), appName, 'config')
    }
    if (info.isMacOS) {
      return path.join(os.homedir(), 'Library', 'Preferences', appName)
    }
    const xdgConfig = process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config')
    return path.join(xdgConfig, appName)
  }

  /**
   * Get the cache directory for the platform.
   */
  getCacheDir(appName: string = 'mlauncher'): string {
    const info = platform.detect()
    if (info.isWindows) {
      return path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'), appName, 'cache')
    }
    if (info.isMacOS) {
      return path.join(os.homedir(), 'Library', 'Caches', appName)
    }
    const xdgCache = process.env.XDG_CACHE_HOME || path.join(os.homedir(), '.cache')
    return path.join(xdgCache, appName)
  }

  /**
   * Get the logs directory.
   */
  getLogsDir(appName: string = 'mlauncher'): string {
    const info = platform.detect()
    if (info.isMacOS) {
      return path.join(os.homedir(), 'Library', 'Logs', appName)
    }
    return path.join(this.getLauncherDir(appName), 'logs')
  }

  /**
   * Convert file size to human-readable format.
   */
  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 B'
    const units = ['B', 'KB', 'MB', 'GB', 'TB']
    const k = 1024
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${units[i]}`
  }
}

export const paths = new CrossPlatformPaths()
