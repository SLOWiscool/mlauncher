import * as fs from 'fs/promises'
import * as crypto from 'crypto'
import { EventEmitter } from 'events'
import type { ProfilesData, MinecraftProfile } from '../types'
import { LauncherError, ErrorCodes } from '../errors/LauncherError'

const DEFAULT_PROFILES: ProfilesData = {
  profiles: {},
  selectedProfile: '',
  clientToken: crypto.randomUUID(),
  launcherVersion: {
    name: 'mlauncher',
    format: 1,
    profilesFormat: 2
  },
  settings: {}
}

export class ProfileManager extends EventEmitter {
  private data: ProfilesData
  private filePath: string

  constructor(filePath: string) {
    super()
    this.filePath = filePath
    this.data = this.clone(DEFAULT_PROFILES)
  }

  async load(): Promise<ProfilesData> {
    try {
      const raw = await fs.readFile(this.filePath, 'utf-8')
      const parsed = JSON.parse(raw) as ProfilesData
      this.data = {
        ...DEFAULT_PROFILES,
        ...parsed,
        profiles: { ...parsed.profiles },
        launcherVersion: { ...DEFAULT_PROFILES.launcherVersion, ...parsed.launcherVersion }
      }
      this.emit('profiles:loaded', this.get())
    } catch (error: any) {
      if (error.code === 'ENOENT') {
        await this.save()
        this.emit('profiles:created')
      } else {
        throw new LauncherError(
          ErrorCodes.SETTINGS_READ_FAILED,
          `Failed to load profiles: ${error.message}`,
          { path: this.filePath }
        )
      }
    }
    return this.get()
  }

  async save(): Promise<void> {
    try {
      await fs.writeFile(this.filePath, JSON.stringify(this.data, null, 2), 'utf-8')
      this.emit('profiles:saved')
    } catch (error: any) {
      throw new LauncherError(
        ErrorCodes.SETTINGS_WRITE_FAILED,
        `Failed to save profiles: ${error.message}`,
        { path: this.filePath }
      )
    }
  }

  get(): ProfilesData {
    return this.clone(this.data)
  }

  getProfile(id: string): MinecraftProfile | undefined {
    return this.data.profiles[id] ? this.clone(this.data.profiles[id]) : undefined
  }

  getSelectedProfile(): MinecraftProfile | undefined {
    const id = this.data.selectedProfile
    return id ? this.getProfile(id) : undefined
  }

  createProfile(id: string, profile: MinecraftProfile): void {
    if (this.data.profiles[id]) {
      throw new LauncherError(
        ErrorCodes.ALREADY_EXISTS,
        `Profile '${id}' already exists`,
        { profileId: id }
      )
    }
    this.data.profiles[id] = this.clone(profile)
    this.emit('profiles:created', id, profile)
  }

  updateProfile(id: string, updates: Partial<MinecraftProfile>): void {
    if (!this.data.profiles[id]) {
      throw new LauncherError(
        ErrorCodes.PROFILE_NOT_FOUND,
        `Profile '${id}' not found`,
        { profileId: id }
      )
    }
    this.data.profiles[id] = { ...this.data.profiles[id], ...updates }
    this.data.profiles[id].lastUsed = new Date().toISOString()
    this.emit('profiles:updated', id, this.data.profiles[id])
  }

  deleteProfile(id: string): void {
    if (!this.data.profiles[id]) {
      throw new LauncherError(
        ErrorCodes.PROFILE_NOT_FOUND,
        `Profile '${id}' not found`,
        { profileId: id }
      )
    }
    delete this.data.profiles[id]
    if (this.data.selectedProfile === id) {
      const remaining = Object.keys(this.data.profiles)
      this.data.selectedProfile = remaining.length > 0 ? remaining[0] : ''
    }
    this.emit('profiles:deleted', id)
  }

  selectProfile(id: string): void {
    if (!this.data.profiles[id]) {
      throw new LauncherError(
        ErrorCodes.PROFILE_NOT_FOUND,
        `Profile '${id}' not found`,
        { profileId: id }
      )
    }
    this.data.selectedProfile = id
    this.data.profiles[id].lastUsed = new Date().toISOString()
    this.emit('profiles:selected', id)
  }

  getAllProfiles(): MinecraftProfile[] {
    return Object.entries(this.data.profiles).map(([id, profile]) => ({
      id,
      ...this.clone(profile)
    }))
  }

  getProfileCount(): number {
    return Object.keys(this.data.profiles).length
  }

  private clone<T>(obj: T): T {
    return JSON.parse(JSON.stringify(obj))
  }
}
