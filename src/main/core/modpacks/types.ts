export interface ModpackManifest {
  formatVersion: number
  game: string
  versionId: string
  name: string
  summary?: string
  files: ModpackFile[]
  dependencies: Record<string, string>
}

export interface ModpackFile {
  path: string
  hashes: {
    sha1?: string
    sha512?: string
  }
  downloads: string[]
  fileSize: number
}

export interface ModpackIndex {
  game: string
  formatVersion: number
  versionId: string
  name: string
  summary?: string
  files: Array<{
    path: string
    hashes: { sha1: string; sha512: string }
    downloads: string[]
    fileSize: number
  }>
  dependencies: Record<string, string>
}

export interface ModpackInstallOptions {
  name: string
  sourcePath: string
  gameDir: string
  launcherDir: string
}

export interface ModpackImportResult {
  name: string
  versionId: string
  dependencies: Record<string, string>
}
