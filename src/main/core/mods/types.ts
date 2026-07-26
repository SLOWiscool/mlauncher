import type { ModLoaderType } from '../modloaders/types'

export type ModViewMode = 'grid' | 'list'

export interface InstalledMod {
  id: string
  name: string
  filename: string
  path: string
  size: number
  modrinthId?: string
  versionId?: string
  version?: string
  gameVersions: string[]
  loader: ModLoaderType
  description?: string
  iconUrl?: string
  author?: string
  enabled: boolean
  dependencies: string[]
  conflicts: string[]
  dateInstalled: number
  lastUpdated?: number
  updateAvailable?: boolean
  latestVersion?: string
}

export interface ModConflict {
  modA: string
  modB: string
  severity: 'error' | 'warning'
  description: string
}
