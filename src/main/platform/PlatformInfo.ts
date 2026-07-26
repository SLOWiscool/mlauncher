import * as os from 'os'
import * as fs from 'fs'

export type OSType = 'windows' | 'macos' | 'linux'
export type ArchType = 'x64' | 'arm64' | 'ia32'

export interface PlatformInfo {
  os: OSType
  arch: ArchType
  platform: string
  release: string
  version: string
  isWindows: boolean
  isMacOS: boolean
  isLinux: boolean
  isARM64: boolean
  isIntel: boolean
  isRosetta2: boolean
  isWSL: boolean
  homedir: string
  tempdir: string
  cpuCores: number
  totalMemoryGB: number
  freeMemoryGB: number
}

class PlatformDetector {
  private info: PlatformInfo | null = null

  detect(): PlatformInfo {
    if (this.info) return this.info

    const platform = process.platform
    const arch = process.arch
    const release = os.release()

    let osType: OSType = 'linux'
    if (platform === 'win32') osType = 'windows'
    else if (platform === 'darwin') osType = 'macos'

    let archType: ArchType = 'x64'
    if (arch === 'arm64') archType = 'arm64'
    else if (arch === 'ia32') archType = 'ia32'

    const isARM64 = archType === 'arm64'
    const isIntel = archType === 'x64'
    const isMacOS = osType === 'macos'
    const isWindows = osType === 'windows'
    const isLinux = osType === 'linux'

    // Detect Rosetta 2 (ARM64 macOS running Intel process)
    let isRosetta2 = false
    if (isMacOS && isIntel) {
      try {
        const result = require('child_process').execSync(
          'sysctl -n sysctl.proc_translated 2>/dev/null',
          { encoding: 'utf-8', timeout: 2000 }
        ).toString().trim()
        isRosetta2 = result === '1'
      } catch {
        isRosetta2 = false
      }
    }

    // Detect WSL
    let isWSL = false
    if (isLinux) {
      try {
        const content = fs.readFileSync('/proc/version', 'utf-8').toLowerCase()
        isWSL = content.includes('microsoft') || content.includes('wsl')
      } catch {
        isWSL = false
      }
    }

    this.info = {
      os: osType,
      arch: archType,
      platform,
      release,
      version: os.version(),
      isWindows,
      isMacOS,
      isLinux,
      isARM64,
      isIntel,
      isRosetta2,
      isWSL,
      homedir: os.homedir(),
      tempdir: os.tmpdir(),
      cpuCores: os.cpus().length,
      totalMemoryGB: Math.round(os.totalmem() / (1024 ** 3) * 10) / 10,
      freeMemoryGB: Math.round(os.freemem() / (1024 ** 3) * 10) / 10
    }

    return this.info
  }

  getJavaArch(): string {
    const info = this.detect()
    // Java arch names differ from node arch names
    if (info.isMacOS) {
      if (info.isARM64) return 'aarch64'
      return 'x64'
    }
    if (info.isWindows) {
      if (info.isARM64) return 'aarch64'
      return 'x64'
    }
    if (info.isLinux) {
      if (info.isARM64) return 'aarch64'
      return 'x64'
    }
    return 'x64'
  }

  getDefaultJavaHome(): string | null {
    const info = this.detect()

    if (info.isWindows) {
      // Check JAVA_HOME first
      if (process.env.JAVA_HOME) return process.env.JAVA_HOME

      // Check registry
      try {
        const { execSync } = require('child_process')
        const result = execSync(
          'reg query "HKLM\\SOFTWARE\\JavaSoft\\Java Runtime Environment" /s /v "JavaHome" 2>nul',
          { encoding: 'utf-8', timeout: 5000, stdio: ['pipe', 'pipe', 'ignore'] }
        ).toString()
        const match = result.match(/JavaHome\s+REG_SZ\s+(.+)/)
        if (match) return match[1].trim()
      } catch { /* ignore */ }

      // Check for Adoptium/Temurin in Program Files
      const commonPaths = [
        'C:\\Program Files\\Eclipse Adoptium',
        'C:\\Program Files\\Java',
        'C:\\Program Files\\Amazon Corretto',
        `${os.homedir()}\\.jdks`
      ]
      for (const base of commonPaths) {
        if (fs.existsSync(base)) {
          try {
            const dirs = fs.readdirSync(base).sort().reverse()
            for (const dir of dirs) {
              const javap = require('path').join(base, dir, 'bin', 'java.exe')
              if (fs.existsSync(javap)) return require('path').join(base, dir)
            }
          } catch { /* ignore */ }
        }
      }
    }

    if (info.isMacOS) {
      // Check JAVA_HOME
      if (process.env.JAVA_HOME) return process.env.JAVA_HOME

      // Use /usr/libexec/java_home on macOS
      try {
        const { execSync } = require('child_process')
        const result = execSync('/usr/libexec/java_home 2>/dev/null', {
          encoding: 'utf-8', timeout: 5000, stdio: ['pipe', 'pipe', 'ignore']
        }).toString().trim()
        if (result && fs.existsSync(result)) return result
      } catch { /* ignore */ }

      // Check common paths
      const macPaths = [
        '/Library/Java/JavaVirtualMachines',
        `${os.homedir()}/Library/Java/JavaVirtualMachines`
      ]
      for (const base of macPaths) {
        if (fs.existsSync(base)) {
          try {
            const dirs = fs.readdirSync(base).sort().reverse()
            for (const dir of dirs) {
              const home = require('path').join(base, dir, 'Contents', 'Home')
              if (fs.existsSync(home)) return home
            }
          } catch { /* ignore */ }
        }
      }
    }

    if (info.isLinux) {
      // Check JAVA_HOME
      if (process.env.JAVA_HOME) return process.env.JAVA_HOME

      // Check update-alternatives
      try {
        const { execSync } = require('child_process')
        const result = execSync(
          'readlink -f $(which java) 2>/dev/null',
          { encoding: 'utf-8', timeout: 3000, stdio: ['pipe', 'pipe', 'ignore'] }
        ).toString().trim()
        if (result) {
          const javaHome = require('path').resolve(result, '..', '..')
          if (fs.existsSync(javaHome)) return javaHome
        }
      } catch { /* ignore */ }

      // Check common paths
      const linuxPaths = [
        '/usr/lib/jvm',
        '/usr/lib64/jvm',
        '/usr/local/lib/jvm',
        '/opt/java',
        `${os.homedir()}/.sdkman/candidates/java`
      ]
      for (const base of linuxPaths) {
        if (fs.existsSync(base)) {
          try {
            const dirs = fs.readdirSync(base).sort().reverse()
            for (const dir of dirs) {
              const home = require('path').join(base, dir)
              if (fs.existsSync(require('path').join(home, 'bin', 'java'))) return home
            }
          } catch { /* ignore */ }
        }
      }
    }

    return null
  }

  getJavaExecutableName(): string {
    return this.detect().isWindows ? 'java.exe' : 'java'
  }

  getMinecraftDataDir(): string {
    const info = this.detect()
    const { join } = require('path')

    if (info.isWindows) {
      const appdata = process.env.APPDATA || join(os.homedir(), 'AppData', 'Roaming')
      return join(appdata, '.minecraft')
    }
    if (info.isMacOS) {
      return join(os.homedir(), 'Library', 'Application Support', 'minecraft')
    }
    // Linux / BSD
    const xdg = process.env.XDG_DATA_HOME || join(os.homedir(), '.local', 'share')
    return join(xdg, 'minecraft')
  }

  getLauncherDataDir(appName: string): string {
    const info = this.detect()
    const { join } = require('path')

    if (info.isWindows) {
      const appdata = process.env.APPDATA || join(os.homedir(), 'AppData', 'Roaming')
      return join(appdata, appName)
    }
    if (info.isMacOS) {
      return join(os.homedir(), 'Library', 'Application Support', appName)
    }
    const xdg = process.env.XDG_DATA_HOME || join(os.homedir(), '.local', 'share')
    return join(xdg, appName)
  }

  getPlatformPath(pathStr: string): string {
    // Normalize path separators for the current platform
    const { join, normalize, sep } = require('path')
    if (pathStr.includes('/') && process.platform === 'win32') {
      return normalize(pathStr.replace(/\//g, '\\'))
    }
    if (pathStr.includes('\\') && process.platform !== 'win32') {
      return normalize(pathStr.replace(/\\/g, '/'))
    }
    return normalize(pathStr)
  }
}

export const platform = new PlatformDetector()
