import * as fs from 'fs/promises'
import { EventEmitter } from 'events'
import * as path from 'path'
import type { Installation, ModLoaderInfo, Resolution } from '../types'
import { LauncherError, ErrorCodes } from '../errors/LauncherError'

interface InstallationsData {
  installations: Record<string, Installation>
  selected: string
}

export class InstallationManager extends EventEmitter {
  private data: InstallationsData
  private filePath: string

  constructor(filePath: string) {
    super()
    this.filePath = filePath
    this.data = { installations: {}, selected: '' }
  }

  async load(): Promise<void> {
    try {
      const raw = await fs.readFile(this.filePath, 'utf-8')
      this.data = JSON.parse(raw)
      for (const installation of Object.values(this.data.installations)) {
        installation.minecraftVersion ||= this.inferMinecraftVersion(installation.versionId)
      }
      this.emit('installations:loaded')
    } catch (error: any) {
      if (error.code === 'ENOENT') {
        this.data = { installations: {}, selected: '' }
        await this.save()
      } else {
        throw new LauncherError(
          ErrorCodes.FILE_READ_ERROR,
          `Failed to load installations: ${error.message}`,
          { path: this.filePath }
        )
      }
    }
  }

  async save(): Promise<void> {
    try {
      await fs.writeFile(this.filePath, JSON.stringify(this.data, null, 2), 'utf-8')
      this.emit('installations:saved')
    } catch (error: any) {
      throw new LauncherError(
        ErrorCodes.FILE_WRITE_ERROR,
        `Failed to save installations: ${error.message}`,
        { path: this.filePath }
      )
    }
  }

  getAll(): Installation[] {
    return Object.values(this.data.installations)
      .map(i => this.clone(i))
      .sort((a, b) => {
        if (!a.lastPlayed && !b.lastPlayed) return 0
        if (!a.lastPlayed) return 1
        if (!b.lastPlayed) return -1
        return new Date(b.lastPlayed).getTime() - new Date(a.lastPlayed).getTime()
      })
  }

  get(id: string): Installation | undefined {
    const inst = this.data.installations[id]
    return inst ? this.clone(inst) : undefined
  }

  getSelected(): Installation | undefined {
    return this.data.selected ? this.get(this.data.selected) : undefined
  }

  create(installation: Omit<Installation, 'id'>): Installation {
    const id = this.generateId()
    const now = new Date().toISOString()

    const newInst: Installation = {
      ...installation,
      id,
      lastPlayed: null,
      playTime: 0
    }

    this.data.installations[id] = newInst

    if (!this.data.selected) {
      this.data.selected = id
    }

    this.emit('installation:created', newInst)
    return this.clone(newInst)
  }

  update(id: string, updates: Partial<Installation>): Installation {
    const existing = this.data.installations[id]
    if (!existing) {
      throw new LauncherError(
        ErrorCodes.INSTALLATION_NOT_FOUND,
        `Installation '${id}' not found`,
        { installationId: id }
      )
    }

    const updated: Installation = { ...existing, ...updates }
    this.data.installations[id] = updated
    this.emit('installation:updated', updated)
    return this.clone(updated)
  }

  delete(id: string): void {
    if (!this.data.installations[id]) {
      throw new LauncherError(
        ErrorCodes.INSTALLATION_NOT_FOUND,
        `Installation '${id}' not found`,
        { installationId: id }
      )
    }

    delete this.data.installations[id]

    if (this.data.selected === id) {
      const remaining = Object.keys(this.data.installations)
      this.data.selected = remaining.length > 0 ? remaining[0] : ''
    }

    this.emit('installation:deleted', id)
  }

  select(id: string): void {
    if (!this.data.installations[id]) {
      throw new LauncherError(
        ErrorCodes.INSTALLATION_NOT_FOUND,
        `Installation '${id}' not found`,
        { installationId: id }
      )
    }
    this.data.selected = id
    this.emit('installation:selected', id)
  }

  recordPlay(id: string): void {
    const inst = this.data.installations[id]
    if (!inst) {
      throw new LauncherError(
        ErrorCodes.INSTALLATION_NOT_FOUND,
        `Installation '${id}' not found`,
        { installationId: id }
      )
    }
    inst.lastPlayed = new Date().toISOString()
    this.emit('installation:played', id)
  }

  getRecentlyPlayed(count: number = 5): Installation[] {
    return this.getAll()
      .filter(i => i.lastPlayed)
      .slice(0, count)
  }

  duplicate(id: string, newName: string): Installation {
    const existing = this.data.installations[id]
    if (!existing) {
      throw new LauncherError(
        ErrorCodes.INSTALLATION_NOT_FOUND,
        `Installation '${id}' not found`,
        { installationId: id }
      )
    }

    return this.create({
      ...existing,
      name: newName,
      lastPlayed: null,
      playTime: 0
    })
  }

  private generateId(): string {
    return `inst_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`
  }

  private inferMinecraftVersion(versionId: string): string {
    const direct = versionId.match(/(?:^|loader-)(1\.\d+(?:\.\d+)?)/)
      || versionId.match(/^(1\.\d+(?:\.\d+)?)-forge-/)
      || versionId.match(/^(1\.\d+(?:\.\d+)?)-neoforge-/)
    return direct?.[1] || versionId
  }

  private clone<T>(obj: T): T {
    return JSON.parse(JSON.stringify(obj))
  }
}
