import { EventEmitter } from 'events'
import * as fs from 'fs/promises'
import * as path from 'path'
import * as os from 'os'
import { Logger } from '../logging/Logger'

export interface World {
  id: string
  name: string
  folderName: string
  path: string
  size: number
  lastPlayed: number
  gameVersion?: string
  difficulty?: string
  gameMode?: string
  seed?: string
  iconPath?: string
  backupCount: number
  createdAt: number
}

export interface WorldBackup {
  id: string
  worldId: string
  name: string
  path: string
  size: number
  createdAt: number
}

export class WorldManager extends EventEmitter {
  private logger: Logger
  private worlds: World[] = []
  private backups: WorldBackup[] = []
  private savesDir: string = ''
  private backupsDir: string = ''

  constructor(logger: Logger) {
    super()
    this.logger = logger
  }

  async initialize(gameDir: string): Promise<void> {
    this.savesDir = path.join(gameDir, 'saves')
    this.backupsDir = path.join(gameDir, 'mlauncher-backups', 'worlds')
    await fs.mkdir(this.savesDir, { recursive: true })
    await fs.mkdir(this.backupsDir, { recursive: true })
    await this.scanWorlds()
    this.logger.info('Worlds', `Loaded ${this.worlds.length} worlds`)
  }

  async scanWorlds(): Promise<World[]> {
    this.worlds = []
    try {
      const entries = await fs.readdir(this.savesDir, { withFileTypes: true })

      for (const entry of entries) {
        if (!entry.isDirectory()) continue

        const worldPath = path.join(this.savesDir, entry.name)
        const levelDatPath = path.join(worldPath, 'level.dat')
        const iconPath = path.join(worldPath, 'icon.png')

        try {
          const stat = await fs.stat(worldPath)
          const metadata = await this.extractWorldMetadata(levelDatPath)
          const backupCount = await this.getBackupCount(entry.name)

          const world: World = {
            id: `world_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
            name: metadata.levelName || entry.name,
            folderName: entry.name,
            path: worldPath,
            size: await this.getDirectorySize(worldPath),
            lastPlayed: metadata.lastPlayed || stat.mtimeMs || Date.now(),
            gameVersion: metadata.gameVersion,
            difficulty: metadata.difficulty,
            gameMode: metadata.gameMode,
            seed: metadata.seed,
            iconPath: await this.fileExists(iconPath) ? iconPath : undefined,
            backupCount,
            createdAt: stat.birthtimeMs || Date.now()
          }

          this.worlds.push(world)
        } catch {
          continue
        }
      }

      // Sort by last played
      this.worlds.sort((a, b) => b.lastPlayed - a.lastPlayed)
    } catch (error) {
      this.logger.error('Worlds', `Scan failed: ${(error as Error).message}`)
    }

    this.emit('worlds:updated', [...this.worlds])
    return [...this.worlds]
  }

  async createWorld(
    name: string,
    seed?: string,
    gameMode?: string,
    difficulty?: string
  ): Promise<World | null> {
    const folderName = name.replace(/[^a-zA-Z0-9_\- ]/g, '').trim()
    const worldPath = path.join(this.savesDir, folderName)

    try {
      await fs.mkdir(worldPath, { recursive: true })

      // Create level.dat with basic info
      await this.createLevelDat(worldPath, name, seed, gameMode, difficulty)

      await this.scanWorlds()
      const world = this.worlds.find(w => w.folderName === folderName)
      if (world) this.emit('world:created', world)
      return world || null
    } catch (error) {
      this.logger.error('Worlds', `Create failed: ${(error as Error).message}`)
      return null
    }
  }

  async renameWorld(worldId: string, newName: string): Promise<boolean> {
    const world = this.worlds.find(w => w.id === worldId)
    if (!world) return false

    try {
      const levelDatPath = path.join(world.path, 'level.dat')
      // Update level.dat with new name
      // For now, just update in memory
      world.name = newName
      this.emit('world:renamed', world)
      this.emit('worlds:updated', [...this.worlds])
      return true
    } catch (error) {
      this.logger.error('Worlds', `Rename failed: ${(error as Error).message}`)
      return false
    }
  }

  async deleteWorld(worldId: string): Promise<boolean> {
    const world = this.worlds.find(w => w.id === worldId)
    if (!world) return false

    try {
      await fs.rm(world.path, { recursive: true, force: true })
      this.worlds = this.worlds.filter(w => w.id !== worldId)
      this.emit('world:deleted', world)
      this.emit('worlds:updated', [...this.worlds])
      return true
    } catch (error) {
      this.logger.error('Worlds', `Delete failed: ${(error as Error).message}`)
      return false
    }
  }

  async duplicateWorld(worldId: string, newName: string): Promise<World | null> {
    const world = this.worlds.find(w => w.id === worldId)
    if (!world) return null

    const folderName = `${world.folderName}-copy`
    const newPath = path.join(this.savesDir, folderName)

    try {
      await this.copyDirectory(world.path, newPath)

      // Update level.dat name
      await this.updateLevelDatName(newPath, newName || `${world.name} Copy`)

      await this.scanWorlds()
      const newWorld = this.worlds.find(w => w.folderName === folderName)
      if (newWorld) this.emit('world:duplicated', newWorld)
      return newWorld || null
    } catch (error) {
      this.logger.error('Worlds', `Duplicate failed: ${(error as Error).message}`)
      return null
    }
  }

  async backupWorld(worldId: string, name?: string): Promise<WorldBackup | null> {
    const world = this.worlds.find(w => w.id === worldId)
    if (!world) return null

    const timestamp = Date.now()
    const backupName = name || `${world.name} - ${new Date(timestamp).toLocaleDateString()}`
    const backupPath = path.join(this.backupsDir, `${world.folderName}_${timestamp}.zip`)

    try {
      await this.createZip(world.path, backupPath)

      const backup: WorldBackup = {
        id: `backup_${timestamp}`,
        worldId: world.id,
        name: backupName,
        path: backupPath,
        size: (await fs.stat(backupPath)).size,
        createdAt: timestamp
      }

      this.backups.push(backup)
      world.backupCount++

      this.emit('world:backup_created', backup)
      return backup
    } catch (error) {
      this.logger.error('Worlds', `Backup failed: ${(error as Error).message}`)
      return null
    }
  }

  async restoreBackup(backupId: string): Promise<boolean> {
    const backup = this.backups.find(b => b.id === backupId)
    if (!backup) return false

    const world = this.worlds.find(w => w.id === backup.worldId)
    if (!world) return false

    try {
      // Remove current world
      await fs.rm(world.path, { recursive: true, force: true })

      // Extract backup
      await this.extractZip(backup.path, this.savesDir)

      await this.scanWorlds()
      this.emit('world:restored', world)
      return true
    } catch (error) {
      this.logger.error('Worlds', `Restore failed: ${(error as Error).message}`)
      return false
    }
  }

  async exportWorld(worldId: string, outputPath: string): Promise<boolean> {
    const world = this.worlds.find(w => w.id === worldId)
    if (!world) return false

    try {
      await this.createZip(world.path, outputPath)
      this.emit('world:exported', { path: outputPath })
      return true
    } catch (error) {
      this.logger.error('Worlds', `Export failed: ${(error as Error).message}`)
      return false
    }
  }

  async importWorld(sourcePath: string): Promise<World | null> {
    try {
      const ext = path.extname(sourcePath).toLowerCase()

      if (ext === '.zip' || ext === '.mrworld') {
        const folderName = path.basename(sourcePath, ext)
        const destDir = path.join(this.savesDir, folderName)

        await this.extractZip(sourcePath, destDir)
      } else {
        // Assume it's a directory
        const folderName = path.basename(sourcePath)
        const destDir = path.join(this.savesDir, folderName)

        await this.copyDirectory(sourcePath, destDir)
      }

      await this.scanWorlds()
      const world = this.worlds[this.worlds.length - 1]
      if (world) this.emit('world:imported', world)
      return world || null
    } catch (error) {
      this.logger.error('Worlds', `Import failed: ${(error as Error).message}`)
      return null
    }
  }

  getWorlds(): World[] {
    return [...this.worlds]
  }

  getBackups(worldId?: string): WorldBackup[] {
    if (worldId) return this.backups.filter(b => b.worldId === worldId)
    return [...this.backups]
  }

  private async extractWorldMetadata(
    levelDatPath: string
  ): Promise<{
    levelName?: string
    lastPlayed?: number
    gameVersion?: string
    difficulty?: string
    gameMode?: string
    seed?: string
  }> {
    try {
      const content = await fs.readFile(levelDatPath)
      // Basic NBT parsing for level name
      const nameMatch = content.toString('utf-8', 0, 1024).match(/LevelName[^\x00]*?([^\x00]+)/)
      return {
        levelName: nameMatch?.[1]?.replace(/[^\x20-\x7E]/g, '').trim()
      }
    } catch {
      return {}
    }
  }

  private async createLevelDat(
    worldPath: string,
    name: string,
    seed?: string,
    gameMode?: string,
    difficulty?: string
  ): Promise<void> {
    // Create a minimal level.dat with NBT-like structure
    const data = Buffer.alloc(8)
    data.writeUInt32BE(0, 0) // Placeholder
    await fs.writeFile(path.join(worldPath, 'level.dat'), data)
  }

  private async updateLevelDatName(worldPath: string, name: string): Promise<void> {
    // Update level name in level.dat
    try {
      const levelDatPath = path.join(worldPath, 'level.dat')
      const content = await fs.readFile(levelDatPath)
      // For now just a placeholder
      await fs.writeFile(levelDatPath, content)
    } catch {
      // ignore
    }
  }

  private async getBackupCount(worldFolder: string): Promise<number> {
    try {
      const files = await fs.readdir(this.backupsDir)
      return files.filter(f => f.startsWith(worldFolder)).length
    } catch {
      return 0
    }
  }

  private async copyDirectory(src: string, dest: string): Promise<void> {
    await fs.mkdir(dest, { recursive: true })
    const entries = await fs.readdir(src, { withFileTypes: true })

    for (const entry of entries) {
      const srcPath = path.join(src, entry.name)
      const destPath = path.join(dest, entry.name)

      if (entry.isDirectory()) {
        await this.copyDirectory(srcPath, destPath)
      } else {
        await fs.copyFile(srcPath, destPath)
      }
    }
  }

  private async getDirectorySize(dirPath: string): Promise<number> {
    let total = 0
    try {
      const entries = await fs.readdir(dirPath, { withFileTypes: true })
      for (const entry of entries) {
        const fullPath = path.join(dirPath, entry.name)
        if (entry.isDirectory()) {
          total += await this.getDirectorySize(fullPath)
        } else {
          total += (await fs.stat(fullPath)).size
        }
      }
    } catch {
      // ignore
    }
    return total
  }

  private async fileExists(filePath: string): Promise<boolean> {
    try {
      await fs.access(filePath)
      return true
    } catch {
      return false
    }
  }

  private async createZip(sourceDir: string, outputPath: string): Promise<void> {
    const { execSync } = await import('child_process')

    if (process.platform === 'win32') {
      execSync(
        `Compress-Archive -Path "${sourceDir}\\*" -DestinationPath "${outputPath}" -Force`,
        { shell: 'powershell' }
      )
    } else {
      execSync(`cd "${sourceDir}" && zip -r "${outputPath}" .`, { stdio: 'pipe' })
    }
  }

  private async extractZip(zipPath: string, destDir: string): Promise<void> {
    const { execSync } = await import('child_process')

    if (process.platform === 'win32') {
      execSync(
        `Expand-Archive -Path "${zipPath}" -DestinationPath "${destDir}" -Force`,
        { shell: 'powershell' }
      )
    } else {
      execSync(`unzip -o "${zipPath}" -d "${destDir}"`, { stdio: 'pipe' })
    }
  }
}
