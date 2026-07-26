export type ModLoaderType = 'forge' | 'fabric' | 'neoforge'

export interface ModLoaderVersion {
  loader: ModLoaderType
  version: string
  minecraftVersion: string
  stable: boolean
  url: string
  mavenUrl?: string
  rawVersion?: string
  buildNumber?: number
  branch?: string
}

export interface ModLoaderInstallResult {
  success: boolean
  loader: ModLoaderType
  version: string
  minecraftVersion: string
  launchVersionId?: string
  error?: string
  installDir?: string
}

export interface FabricMetaResponse {
  loader: FabricLoaderEntry[]
  installer: FabricInstallerEntry[]
}

export interface FabricLoaderEntry {
  separator: string
  build: number
  maven: string
  version: string
  stable: boolean
}

export interface FabricInstallerEntry {
  url: string
  maven: string
  version: string
  stable: boolean
}

export interface ForgeVersionResponse {
  id: string
  mcversion: string
  version: string
  build: number
  branch: string
  modified: boolean
  downloads: Array<{
    artifact: string
    md5: string
    md5_path: string
    sha1: string
    sha1_path: string
  }>
}

export interface ForgePromosResponse {
  promos: Record<string, string>
}

export interface NeoForgeVersionResponse {
  id: string
  name: string
  version: string
  mcversion: string
  homepage: string
  downloads: Array<{
    artifact: string
    md5: string
    sha1: string
    sha256: string
  }>
}

export const FABRIC_META_URL = 'https://meta.fabricmc.net/v2'
export const FORGE_MAVEN_URL = 'https://maven.minecraftforge.net'
export const FORGE_PROMOS_URL = 'https://files.minecraftforge.net/net/minecraftforge/forge/promotions_slim.json'
export const NEOFORGE_MAVEN_URL = 'https://maven.neoforged.net/releases'
export const NEOFORGE_API_URL = 'https://api.neoforged.net/v2'
