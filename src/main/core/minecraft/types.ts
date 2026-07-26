export interface VersionManifest {
  latest: { release: string; snapshot: string }
  versions: VersionManifestEntry[]
}

export interface VersionManifestEntry {
  id: string
  type: 'release' | 'snapshot' | 'old_beta' | 'old_alpha'
  url: string
  time: string
  releaseTime: string
  sha1?: string
  complianceLevel?: number
}

export interface VersionJson {
  id: string
  type: string
  time: string
  releaseTime: string
  mainClass: string
  inheritsFrom?: string
  jar?: string
  minecraftArguments?: string
  arguments?: VersionArguments
  assetIndex: AssetIndexRef
  assetIndexId?: string
  downloads: VersionDownloads
  libraries: Library[]
  logging?: Record<string, LoggingConfig>
  complianceLevel?: number
  minimumLauncherVersion?: number
  releaseType?: string
}

export interface VersionArguments {
  game: (string | ArgumentRule)[]
  jvm: (string | ArgumentRule)[]
}

export interface ArgumentRule {
  rules: Rule[]
  value: string | string[]
}

export interface Rule {
  action: 'allow' | 'disallow'
  os?: {
    name?: 'windows' | 'osx' | 'linux'
    version?: string
    arch?: string
  }
  features?: Record<string, boolean>
}

export interface AssetIndexRef {
  id: string
  sha1: string
  size: number
  totalSize: number
  url: string
}

export interface VersionDownloads {
  client: DownloadArtifact
  client_mappings?: DownloadArtifact
  server?: DownloadArtifact
  server_mappings?: DownloadArtifact
  windows_server?: DownloadArtifact
}

export interface DownloadArtifact {
  sha1: string
  size: number
  url: string
  path?: string
}

export interface Library {
  name: string
  downloads: {
    artifact?: DownloadArtifact
    classifiers?: Record<string, DownloadArtifact>
  }
  rules?: Rule[]
  extract?: {
    exclude: string[]
  }
  natives?: Record<string, string>
  checksums?: string[]
}

export interface LoggingConfig {
  argument: string
  file: DownloadArtifact & { id: string }
  type: string
}

export interface AssetIndex {
  objects: Record<string, AssetObject>
  virtual?: boolean
  map_to_resources?: boolean
}

export interface AssetObject {
  hash: string
  size: number
}

export interface LibraryDownloadInfo {
  name: string
  path: string
  url: string
  sha1?: string
  size?: number
  isNative: boolean
}

export interface MinecraftInstallOptions {
  versionId: string
  gameDir: string
  launcherDir: string
  installAssets: boolean
  installLibraries: boolean
  verify: boolean
  concurrency: number
}

export const DEFAULT_INSTALL_OPTIONS: MinecraftInstallOptions = {
  versionId: '',
  gameDir: '',
  launcherDir: '',
  installAssets: true,
  installLibraries: true,
  verify: true,
  concurrency: 4
}

export const MANIFEST_URL = 'https://piston-meta.mojang.com/mc/game/version_manifest_v2.json'
export const RESOURCES_URL = 'https://resources.download.minecraft.net'
export const LIBRARIES_URL = 'https://libraries.minecraft.net'
export const MOJANG_MAVEN_URL = 'https://launcher.mojang.com/maven'
