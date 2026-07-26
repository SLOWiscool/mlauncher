import { EventEmitter } from 'events'
import * as fs from 'fs/promises'
import * as path from 'path'
import { Logger } from '../logging/Logger'

export interface ShaderPack {
  id: string
  name: string
  path: string
  size: number
  enabled: boolean
  supportedVersions?: string[]
  lastUpdated?: number
}

export class ShaderPackManager extends EventEmitter {
  private logger: Logger
  private packs: ShaderPack[] = []
  private shadersDir: string = ''

  constructor(logger: Logger) {
    super()
    this.logger = logger
  }

  async initialize(gameDir: string): Promise<void> {
    this.shadersDir = path.join(gameDir, 'shaderpacks')
    await fs.mkdir(this.shadersDir, { recursive: true })
    await this.scanPacks()
    this.logger.info('ShaderPacks', `Loaded ${this.packs.length} packs`)
  }

  async scanPacks(): Promise<ShaderPack[]> {
    this.packs = []
    try {
      const entries = await fs.readdir(this.shadersDir)

      for (const entry of entries) {
        if (!entry.endsWith('.zip') && !entry.endsWith('.disabled')) continue

        const fullPath = path.join(this.shadersDir, entry)
        const stat = await fs.stat(fullPath)

        this.packs.push({
          id: `sp_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
          name: entry.replace(/\.(zip|disabled)$/, ''),
          path: fullPath,
          size: stat.size,
          enabled: !entry.endsWith('.disabled'),
          lastUpdated: stat.mtimeMs ? Date.now() : undefined
        })
      }
    } catch (error) {
      this.logger.error('ShaderPacks', `Scan failed: ${(error as Error).message}`)
    }

    this.emit('packs:updated', [...this.packs])
    return [...this.packs]
  }

  async installPack(sourcePath: string): Promise<ShaderPack | null> {
    try {
      const filename = path.basename(sourcePath)
      const destPath = path.join(this.shadersDir, filename)

      await fs.copyFile(sourcePath, destPath)
      await this.scanPacks()

      const pack = this.packs.find(p => p.path === destPath)
      if (pack) this.emit('pack:installed', pack)
      return pack || null
    } catch (error) {
      this.logger.error('ShaderPacks', `Install failed: ${(error as Error).message}`)
      return null
    }
  }

  async togglePack(packId: string, enabled: boolean): Promise<boolean> {
    const pack = this.packs.find(p => p.id === packId)
    if (!pack) return false

    try {
      const disabledPath = pack.path + '.disabled'
      const enabledPath = pack.path.replace('.disabled', '')

      if (!enabled) {
        await fs.rename(pack.path, disabledPath)
        pack.path = disabledPath
      } else {
        if (pack.path.endsWith('.disabled')) {
          await fs.rename(pack.path, enabledPath)
          pack.path = enabledPath
        }
      }
      pack.enabled = enabled

      this.emit('pack:toggled', pack)
      this.emit('packs:updated', [...this.packs])
      return true
    } catch (error) {
      this.logger.error('ShaderPacks', `Toggle failed: ${(error as Error).message}`)
      return false
    }
  }

  getPacks(): ShaderPack[] {
    return [...this.packs]
  }
}
