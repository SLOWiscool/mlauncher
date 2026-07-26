import { EventEmitter } from 'events'
import * as fs from 'fs/promises'
import * as path from 'path'
import { Logger } from '../logging/Logger'
import { ModrinthApi } from '../modrinth/ModrinthApi'
import type { InstalledMod, ModConflict } from './types'
import type { ModLoaderType } from '../modloaders/types'

export class ModManager extends EventEmitter {
  private logger: Logger
  private modrinth: ModrinthApi
  private mods: InstalledMod[] = []
  private modsDir: string = ''
  private initialized = false

  constructor(logger: Logger, modrinth: ModrinthApi) {
    super()
    this.logger = logger
    this.modrinth = modrinth
  }

  async initialize(gameDir: string): Promise<void> {
    this.modsDir = path.join(gameDir, 'mods')
    try {
      await fs.mkdir(this.modsDir, { recursive: true })
      await this.scanMods()
      this.initialized = true
      this.logger.info('Mods', `Loaded ${this.mods.length} mods`)
    } catch (error) {
      this.logger.error('Mods', `Initialization failed: ${(error as Error).message}`)
    }
  }

  async scanMods(): Promise<InstalledMod[]> {
    this.mods = []
    try {
      const files = await fs.readdir(this.modsDir)
      const jarFiles = files.filter(f => f.endsWith('.jar'))

      for (const file of jarFiles) {
        try {
          const filePath = path.join(this.modsDir, file)
          const stat = await fs.stat(filePath)
          const mod = await this.parseModFile(file, filePath, stat.size)
          this.mods.push(mod)
        } catch (error) {
          this.logger.warn('Mods', `Failed to parse mod file: ${file}: ${(error as Error).message}`)
        }
      }
    } catch (error) {
      this.logger.error('Mods', `Scan failed: ${(error as Error).message}`)
    }

    this.emit('mods:updated', [...this.mods])
    return [...this.mods]
  }

  async installMod(
    downloadUrl: string,
    filename: string,
    modrinthId?: string,
    versionId?: string
  ): Promise<InstalledMod | null> {
    try {
      const destPath = path.join(this.modsDir, filename)

      // Download
      this.logger.info('Mods', `Downloading mod: ${filename}`)
      const response = await fetch(downloadUrl)
      if (!response.ok) throw new Error(`Download failed: HTTP ${response.status}`)

      const buffer = Buffer.from(await response.arrayBuffer())
      await fs.writeFile(destPath, buffer)

      // Parse and add
      const stat = await fs.stat(destPath)
      const mod = await this.parseModFile(filename, destPath, stat.size)
      mod.modrinthId = modrinthId
      mod.versionId = versionId
      mod.dateInstalled = Date.now()

      const existing = this.mods.findIndex(m => m.filename === filename)
      if (existing >= 0) {
        this.mods[existing] = mod
      } else {
        this.mods.push(mod)
      }

      this.emit('mod:installed', mod)
      this.emit('mods:updated', [...this.mods])
      return mod
    } catch (error) {
      this.logger.error('Mods', `Install failed: ${filename}: ${(error as Error).message}`)
      this.emit('mod:error', { filename, error: (error as Error).message })
      return null
    }
  }

  async removeMod(modId: string): Promise<boolean> {
    const idx = this.mods.findIndex(m => m.id === modId)
    if (idx < 0) return false

    const mod = this.mods[idx]
    try {
      await fs.unlink(mod.path)
      this.mods.splice(idx, 1)
      this.emit('mod:removed', mod)
      this.emit('mods:updated', [...this.mods])
      return true
    } catch (error) {
      this.logger.error('Mods', `Remove failed: ${mod.filename}: ${(error as Error).message}`)
      return false
    }
  }

  async removeMods(modIds: string[]): Promise<boolean> {
    let success = true
    for (const id of modIds) {
      if (!(await this.removeMod(id))) success = false
    }
    return success
  }

  async toggleMod(modId: string, enabled: boolean): Promise<boolean> {
    const idx = this.mods.findIndex(m => m.id === modId)
    if (idx < 0) return false

    const mod = this.mods[idx]
    const newPath = path.join(
      this.modsDir,
      enabled
        ? mod.filename
        : `${mod.filename}.disabled`
    )
    const oldPath = mod.path

    // Check if disabled path convention: just rename the file
    try {
      if (!enabled && !mod.filename.endsWith('.disabled')) {
        const disabledFilename = `${mod.filename}.disabled`
        const disabledPath = path.join(this.modsDir, disabledFilename)
        await fs.rename(oldPath, disabledPath)
        mod.filename = disabledFilename
        mod.path = disabledPath
      } else if (enabled && mod.filename.endsWith('.disabled')) {
        const originalFilename = mod.filename.replace('.disabled', '')
        const originalPath = path.join(this.modsDir, originalFilename)
        // Remove existing file if it exists
        try { await fs.unlink(originalPath) } catch { /* ok */ }
        await fs.rename(oldPath, originalPath)
        mod.filename = originalFilename
        mod.path = originalPath
      }
      mod.enabled = enabled
      this.emit('mod:toggled', mod)
      this.emit('mods:updated', [...this.mods])
      return true
    } catch (error) {
      this.logger.error('Mods', `Toggle failed: ${mod.filename}: ${(error as Error).message}`)
      return false
    }
  }

  async bulkToggle(enabled: boolean, modIds?: string[]): Promise<void> {
    const targets = modIds ? this.mods.filter(m => modIds.includes(m.id)) : this.mods
    for (const mod of targets) {
      await this.toggleMod(mod.id, enabled)
    }
  }

  async checkForUpdates(): Promise<InstalledMod[]> {
    const updatable: InstalledMod[] = []

    for (const mod of this.mods) {
      if (!mod.modrinthId) continue

      try {
        const versions = await this.modrinth.getProjectVersions(
          mod.modrinthId,
          mod.gameVersions,
          [mod.loader]
        )

        if (versions.length > 0 && versions[0].id !== mod.versionId) {
          mod.updateAvailable = true
          mod.latestVersion = versions[0].version_number
          updatable.push(mod)
        }
      } catch {
        continue
      }
    }

    return updatable
  }

  async updateMod(modId: string): Promise<InstalledMod | null> {
    const mod = this.mods.find(m => m.id === modId)
    if (!mod || !mod.modrinthId) return null

    try {
      const versions = await this.modrinth.getProjectVersions(
        mod.modrinthId,
        mod.gameVersions,
        [mod.loader]
      )

      if (versions.length === 0) return null

      const latest = versions[0]
      const primaryFile = latest.files.find(f => f.primary) || latest.files[0]
      if (!primaryFile) return null

      // Remove old mod
      await this.removeMod(modId)

      // Install latest
      return this.installMod(primaryFile.url, primaryFile.filename, mod.modrinthId, latest.id)
    } catch (error) {
      this.logger.error('Mods', `Update failed: ${mod.name}: ${(error as Error).message}`)
      return null
    }
  }

  async bulkUpdate(modIds: string[]): Promise<number> {
    let updated = 0
    for (const id of modIds) {
      const result = await this.updateMod(id)
      if (result) updated++
    }
    return updated
  }

  getMods(): InstalledMod[] {
    return [...this.mods]
  }

  getMod(modId: string): InstalledMod | undefined {
    return this.mods.find(m => m.id === modId)
  }

  async detectConflicts(): Promise<ModConflict[]> {
    const conflicts: ModConflict[] = []

    // Check for files with the same name different casing
    const nameCount = new Map<string, string[]>()
    for (const mod of this.mods) {
      const base = mod.name.toLowerCase()
      const existing = nameCount.get(base) || []
      existing.push(mod.id)
      nameCount.set(base, existing)
    }

    for (const [name, ids] of nameCount) {
      if (ids.length > 1) {
        const mods = ids.map(id => this.mods.find(m => m.id === id)!).filter(Boolean)
        for (let i = 0; i < mods.length; i++) {
          for (let j = i + 1; j < mods.length; j++) {
            conflicts.push({
              modA: mods[i].id,
              modB: mods[j].id,
              severity: 'warning',
              description: `Duplicate mod detected: ${mods[i].name} and ${mods[j].name}`
            })
          }
        }
      }
    }

    return conflicts
  }

  async reorderMods(modIds: string[]): Promise<void> {
    const reordered: InstalledMod[] = []
    for (const id of modIds) {
      const mod = this.mods.find(m => m.id === id)
      if (mod) reordered.push(mod)
    }
    // Add any remaining
    for (const mod of this.mods) {
      if (!reordered.includes(mod)) reordered.push(mod)
    }
    this.mods = reordered
    this.emit('mods:updated', [...this.mods])
  }

  private async parseModFile(
    filename: string,
    filePath: string,
    size: number
  ): Promise<InstalledMod> {
    const isDisabled = filename.endsWith('.disabled')
    const cleanName = isDisabled ? filename.replace('.disabled', '') : filename

    // Try to extract metadata from JAR
    const metadata = await this.extractJarMetadata(filePath)

    return {
      id: `mod_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
      name: metadata.name || cleanName.replace('.jar', ''),
      filename,
      path: filePath,
      size,
      modrinthId: metadata.modrinthId,
      version: metadata.version,
      gameVersions: metadata.gameVersions || [],
      loader: metadata.loader || 'forge',
      description: metadata.description,
      iconUrl: metadata.iconUrl,
      author: metadata.author,
      enabled: !isDisabled,
      dependencies: metadata.dependencies || [],
      conflicts: metadata.conflicts || [],
      dateInstalled: Date.now()
    }
  }

  private async extractJarMetadata(
    jarPath: string
  ): Promise<{
    name?: string
    version?: string
    modrinthId?: string
    gameVersions?: string[]
    loader?: ModLoaderType
    description?: string
    iconUrl?: string
    author?: string
    dependencies?: string[]
    conflicts?: string[]
  }> {
    // Basic metadata extraction from fabric.mod.json or META-INF/mods.toml
    try {
      const { execSync } = await import('child_process')
      const result = execSync(
        `& "${process.env.JAVA_HOME ? path.join(process.env.JAVA_HOME, 'bin', 'jar.exe') : 'jar'}" tf "${jarPath}"`,
        { encoding: 'utf-8', timeout: 5000 }
      )

      const entries = result.split('\n').map(l => l.trim()).filter(Boolean)

      // Check for fabric.mod.json
      if (entries.includes('fabric.mod.json')) {
        return await this.parseFabricModJson(jarPath)
      }

      // Check for META-INF/mods.toml (Forge/NeoForge)
      if (entries.includes('META-INF/mods.toml') || entries.includes('META-INF/neoforge.mods.toml')) {
        return await this.parseForgeModsToml(jarPath)
      }
    } catch {
      // jar command not available, return basic info
    }

    return {}
  }

  private async parseFabricModJson(
    jarPath: string
  ): Promise<Record<string, any>> {
    try {
      const { execSync } = await import('child_process')
      const result = execSync(
        `& "tar" -xf "${jarPath}" -O fabric.mod.json 2>$null`,
        { encoding: 'utf-8', timeout: 5000 }
      )

      if (result) {
        const data = JSON.parse(result)
        return {
          name: data.name || data.id,
          version: data.version,
          description: data.description,
          author: Array.isArray(data.authors) ? data.authors[0] : data.authors,
          loader: 'fabric' as ModLoaderType,
          dependencies: data.depends ? Object.keys(data.depends) : [],
          gameVersions: data.depends?.minecraft ? [data.depends.minecraft] : []
        }
      }
    } catch {
      // ignore
    }
    return {}
  }

  private async parseForgeModsToml(
    jarPath: string
  ): Promise<Record<string, any>> {
    try {
      const { execSync } = await import('child_process')
      // Try to extract using PowerShell to read the toml file from the jar
      const psScript = `
        & "tar" -xf "${jarPath}" -O META-INF/mods.toml 2>$null
      `
      const result = execSync(psScript, { encoding: 'utf-8', timeout: 5000 })

      if (result) {
        const modId = result.match(/modId\s*=\s*["']([^"']+)["']/)?.[1]
        const displayName = result.match(/displayName\s*=\s*["']([^"']+)["']/)?.[1]
        const version = result.match(/version\s*=\s*["']([^"']+)["']/)?.[1]
        const description = result.match(/description\s*=\s*["']([^"']+)["']/)?.[1]
        const modLoader = result.includes('neoforge.mods.toml') || result.includes('neoforge') ? 'neoforge' : 'forge'

        return {
          name: displayName || modId,
          version,
          description,
          loader: modLoader as ModLoaderType
        }
      }
    } catch {
      // ignore
    }
    return {}
  }
}
