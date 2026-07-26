import { execFile, execFileSync, execSync } from 'child_process'
import * as path from 'path'
import * as fs from 'fs/promises'
import * as os from 'os'
import { EventEmitter } from 'events'
import type { JavaRuntime, JavaVersion, JavaDetectionResult } from '../types'
import { JavaError, ErrorCodes } from '../errors/LauncherError'

export class JavaDetector extends EventEmitter {
  private cachedRuntimes: JavaRuntime[] | null = null

  async detect(): Promise<JavaDetectionResult> {
    const runtimes: JavaRuntime[] = []
    const searchPaths = this.getSearchPaths()

    for (const searchPath of searchPaths) {
      try {
        const found = await this.searchPath(searchPath)
        runtimes.push(...found)
      } catch {
        // Skip inaccessible paths
      }
    }

    if (process.platform === 'win32') {
      const registryPaths = await this.detectWindowsRegistry()
      for (const rp of registryPaths) {
        try {
          const rt = await this.validateJava(rp)
          if (rt && !runtimes.some(r => r.path === rt.path)) {
            runtimes.push(rt)
          }
        } catch {
          // Skip invalid registry entries
        }
      }
    }

    this.cachedRuntimes = runtimes

    const sorted = this.sortRuntimes(runtimes)

    this.emit('java:detected', sorted)

    return {
      found: sorted.length > 0,
      runtimes: sorted,
      defaultPath: sorted.length > 0 ? sorted[0].path : undefined
    }
  }

  async validateJava(javaPath: string): Promise<JavaRuntime | null> {
    try {
      const versionInfo = await this.getJavaVersion(javaPath)
      if (!versionInfo) return null

      const arch = await this.getJavaArch(javaPath)

      return {
        path: javaPath,
        version: versionInfo,
        architecture: arch,
        isBundled: false
      }
    } catch {
      return null
    }
  }

  async getJavaVersion(javaPath: string): Promise<JavaVersion | null> {
    try {
      const output = await this.execJava(javaPath, ['-version'])
      return this.parseJavaVersion(output)
    } catch {
      return null
    }
  }

  detectSync(): JavaDetectionResult {
    const searchPaths = this.getSearchPaths()
    const runtimes: JavaRuntime[] = []

    for (const searchPath of searchPaths) {
      try {
        const files = this.listDirSync(searchPath)
        for (const file of files) {
          if (this.isJavaExecutable(file)) {
            const rt = this.validateJavaSync(file)
            if (rt) runtimes.push(rt)
          }
        }
      } catch {
        // Skip
      }
    }

    const sorted = this.sortRuntimes(runtimes)

    return {
      found: sorted.length > 0,
      runtimes: sorted,
      defaultPath: sorted.length > 0 ? sorted[0].path : undefined
    }
  }

  getCached(): JavaRuntime[] | null {
    return this.cachedRuntimes
  }

  clearCache(): void {
    this.cachedRuntimes = null
  }

  private getSearchPaths(): string[] {
    const platform = process.platform
    const paths: string[] = []

    if (platform === 'win32') {
      paths.push(
        path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Java'),
        path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Java'),
        path.join(os.homedir(), '.mlauncher', 'runtimes', 'java'),
        process.env.JAVA_HOME || ''
      )
      // Common Java install paths
      for (const drive of ['C:', 'D:']) {
        paths.push(path.join(drive, 'Program Files', 'Java'))
        paths.push(path.join(drive, 'Program Files (x86)', 'Java'))
        paths.push(path.join(drive, 'Program Files', 'Eclipse Adoptium'))
        paths.push(path.join(drive, 'Program Files', 'Eclipse Foundation'))
        paths.push(path.join(drive, 'Program Files', 'BellSoft'))
        paths.push(path.join(drive, 'Program Files', 'Microsoft'))
      }
    } else if (platform === 'darwin') {
      paths.push(
        '/Library/Java/JavaVirtualMachines',
        '/System/Library/Java/JavaVirtualMachines',
        path.join(os.homedir(), 'Library', 'Java', 'JavaVirtualMachines'),
        '/usr/local/opt/openjdk',
        '/opt/homebrew/opt/openjdk',
        '/usr/local/Cellar/openjdk',
        path.join(os.homedir(), '.mlauncher', 'runtimes', 'java')
      )
    } else {
      paths.push(
        '/usr/lib/jvm',
        '/usr/lib32/jvm',
        '/usr/lib64/jvm',
        '/usr/java',
        '/opt/java',
        '/opt/jdk',
        path.join(os.homedir(), '.sdkman', 'candidates', 'java'),
        path.join(os.homedir(), '.mlauncher', 'runtimes', 'java'),
        '/usr/local/lib/jvm',
        '/usr/local/java'
      )
    }

    // Add PATH
    const envPath = process.env.PATH || ''
    const pathDirs = envPath.split(path.delimiter)
    for (const dir of pathDirs) {
      const trimmed = dir.trim()
      if (trimmed && !paths.includes(trimmed)) {
        paths.push(trimmed)
      }
    }

    return paths.filter(p => p.length > 0)
  }

  private async searchPath(dirPath: string): Promise<JavaRuntime[]> {
    const results: JavaRuntime[] = []

    try {
      const entries = await fs.readdir(dirPath, { withFileTypes: true })

      for (const entry of entries) {
        const fullPath = path.join(dirPath, entry.name)

        if (entry.isDirectory()) {
          const javas = await this.searchJavaInDir(fullPath)
          results.push(...javas)
        } else if (this.isJavaExecutable(entry.name)) {
          const rt = await this.validateJava(fullPath)
          if (rt) results.push(rt)
        }
      }
    } catch {
      // Directory not accessible
    }

    return results
  }

  private async searchJavaInDir(dirPath: string): Promise<JavaRuntime[]> {
    const results: JavaRuntime[] = []
    const binDir = path.join(dirPath, 'bin')

    try {
      await fs.access(binDir)
      const javaExe = this.getJavaExeName()
      const javaPath = path.join(binDir, javaExe)
      const rt = await this.validateJava(javaPath)
      if (rt) {
        results.push(rt)
        return results
      }
    } catch {
      // No bin directory, check subdirectories (macOS .jdk bundles)
      try {
        const entries = await fs.readdir(dirPath, { withFileTypes: true })
        for (const entry of entries) {
          if (entry.isDirectory() && (entry.name.endsWith('.jdk') || entry.name.endsWith('.jnilib'))) {
            const subResults = await this.searchJavaInDir(path.join(dirPath, entry.name))
            results.push(...subResults)
          }
          if (entry.isDirectory() && entry.name === 'Contents') {
            const macJdk = await this.searchJavaInDir(path.join(dirPath, 'Contents', 'Home'))
            results.push(...macJdk)
          }
        }
      } catch {
        // Skip
      }
    }

    return results
  }

  private async detectWindowsRegistry(): Promise<string[]> {
    const paths: string[] = []

    try {
      const keys = [
        'HKLM\\SOFTWARE\\JavaSoft\\Java Runtime Environment',
        'HKLM\\SOFTWARE\\JavaSoft\\Java Development Kit',
        'HKLM\\SOFTWARE\\JavaSoft\\JDK',
        'HKLM\\SOFTWARE\\JavaSoft\\JRE',
        'HKLM\\SOFTWARE\\Eclipse Foundation\\JDK',
        'HKLM\\SOFTWARE\\Microsoft\\JDK',
        'HKLM\\SOFTWARE\\Adoptium\\JDK',
        'HKLM\\SOFTWARE\\BellSoft\\LibericaJDK'
      ]

      for (const key of keys) {
        try {
          const output = execSync(
            `reg query "${key}" /s /v JavaHome 2>nul`,
            { encoding: 'utf-8', timeout: 5000 }
          )

          const lines = output.split('\n')
          for (const line of lines) {
            const match = line.match(/JavaHome\s+REG_SZ\s+(.+)/)
            if (match) {
              const javaHome = match[1].trim()
              const exeName = this.getJavaExeName()
              const javaExe = path.join(javaHome, 'bin', exeName)
              if (!paths.includes(javaExe)) {
                paths.push(javaExe)
              }
            }
          }
        } catch {
          // Registry key not found
        }
      }
    } catch {
      // reg query not available
    }

    return paths
  }

  private async execJava(javaPath: string, args: string[]): Promise<string> {
    return new Promise((resolve, reject) => {
      execFile(javaPath, args, { timeout: 10000 }, (error, stdout, stderr) => {
        if (error) {
          reject(error)
          return
        }
        resolve(stdout || stderr)
      })
    })
  }

  private parseJavaVersion(output: string): JavaVersion | null {
    const patterns = [
      /openjdk version "(\d+)\.(\d+)\.(\d+)[^"]*"/,
      /java version "(\d+)\.(\d+)\.(\d+)[^"]*"/,
      /openjdk version "(\d+)[^"]*"/,
      /java version "(\d+)[^"]*"/,
      /version (\d+)\.(\d+)\.(\d+)/,
      /(\d+)\.(\d+)\.(\d+)/
    ]

    const vendorPatterns = [
      /OpenJDK Runtime Environment \(([^)]+)\)/,
      /Java\(TM\) SE Runtime Environment \(([^)]+)\)/,
      /Runtime Environment \(([^)]+)\)/
    ]

    let major = 0, minor = 0, patch = 0

    for (const pattern of patterns) {
      const match = output.match(pattern)
      if (match) {
        if (match.length === 2) {
          major = parseInt(match[1], 10)
        } else {
          major = parseInt(match[1], 10)
          minor = parseInt(match[2], 10) || 0
          patch = parseInt(match[3], 10) || 0
        }
        break
      }
    }

    if (major === 0) return null

    let vendor = 'Unknown'
    for (const pattern of vendorPatterns) {
      const match = output.match(pattern)
      if (match) {
        vendor = match[1].trim()
        break
      }
    }

    const firstLine = output.split('\n')[0]?.trim() || `${major}.${minor}.${patch}`

    return { major, minor, patch, full: firstLine, vendor }
  }

  private async getJavaArch(javaPath: string): Promise<'x86' | 'x64' | 'arm64'> {
    try {
      const output = await this.execJava(javaPath, ['-XshowSettings:properties', '-version'])
      const archMatch = output.match(/os\.arch\s*=\s*(\S+)/)
      if (archMatch) {
        const arch = archMatch[1]
        if (arch.includes('aarch64') || arch.includes('arm64')) return 'arm64'
        if (arch.includes('amd64') || arch.includes('x86_64')) return 'x64'
        if (arch.includes('x86')) return 'x86'
      }
    } catch {
      // Fall back to platform detection
    }

    return process.arch === 'arm64' ? 'arm64' : process.arch.includes('64') ? 'x64' : 'x86'
  }

  private validateJavaSync(javaPath: string): JavaRuntime | null {
    try {
      const output = execFileSync(javaPath, ['-version'], {
        timeout: 10000,
        encoding: 'utf-8',
        stdio: ['ignore', 'pipe', 'pipe']
      })
      const version = this.parseJavaVersion(output)
      if (!version) return null

      return {
        path: javaPath,
        version,
        architecture: process.arch === 'arm64' ? 'arm64' : 'x64',
        isBundled: false
      }
    } catch {
      return null
    }
  }

  private isJavaExecutable(name: string): boolean {
    const lower = name.toLowerCase()
    if (process.platform === 'win32') {
      return lower === 'java.exe' || lower === 'javaw.exe'
    }
    return lower === 'java'
  }

  private getJavaExeName(): string {
    return process.platform === 'win32' ? 'java.exe' : 'java'
  }

  private sortRuntimes(runtimes: JavaRuntime[]): JavaRuntime[] {
    return runtimes.sort((a, b) => {
      // Prefer bundled Java
      if (a.isBundled && !b.isBundled) return -1
      if (!a.isBundled && b.isBundled) return 1

      // Prefer newer versions
      return b.version.major - a.version.major || b.version.minor - a.version.minor
    })
  }

  private listDirSync(dirPath: string): string[] {
    try {
      return require('fs').readdirSync(dirPath)
        .map((f: string) => path.join(dirPath, f))
    } catch {
      return []
    }
  }
}
