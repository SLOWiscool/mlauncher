interface SettingsAPI {
  get: () => Promise<any>
  set: (key: string, value: any) => Promise<any>
  setNested: (section: string, key: string, value: any) => Promise<any>
  reset: () => Promise<any>
  validate: () => Promise<string[]>
  getDefault: () => Promise<any>
}

interface ProfilesAPI {
  getAll: () => Promise<any[]>
  get: (id: string) => Promise<any>
  getSelected: () => Promise<any>
  create: (id: string, profile: any) => Promise<any>
  update: (id: string, updates: any) => Promise<any>
  delete: (id: string) => Promise<any>
  select: (id: string) => Promise<any>
}

interface InstallationsAPI {
  getAll: () => Promise<any[]>
  get: (id: string) => Promise<any>
  getSelected: () => Promise<any>
  create: (installation: any) => Promise<any>
  update: (id: string, updates: any) => Promise<any>
  delete: (id: string) => Promise<any>
  select: (id: string) => Promise<any>
  duplicate: (id: string, newName: string) => Promise<any>
  recent: (count?: number) => Promise<any[]>
  launch: (id: string) => Promise<any>
}

interface JavaAPI {
  detect: () => Promise<any>
  validate: (javaPath: string) => Promise<any>
  getVersion: (javaPath: string) => Promise<any>
  getBestRuntime: (requiredMajor?: number) => Promise<any>
  getAvailableRuntimes: () => Promise<any[]>
  getDownloadedRuntimes: () => Promise<any[]>
  isRuntimeDownloaded: (id: string) => Promise<boolean>
  removeRuntime: (id: string) => Promise<any>
}

interface DownloadsAPI {
  createQueue: (id: string) => Promise<any>
  addTask: (queueId: string, task: any) => Promise<any>
  addTasks: (queueId: string, tasks: any[]) => Promise<any>
  start: (queueId: string) => Promise<any>
  pause: (queueId: string) => Promise<any>
  resume: (queueId: string) => Promise<any>
  cancel: (queueId: string) => Promise<any>
  status: (queueId: string) => Promise<any>
}

interface NotificationsAPI {
  getAll: () => Promise<any[]>
  dismiss: (id: string) => Promise<any>
  dismissAll: () => Promise<any>
  info: (title: string, message: string, timeout?: number, action?: any) => Promise<string>
  success: (title: string, message: string, timeout?: number, action?: any) => Promise<string>
  warning: (title: string, message: string, timeout?: number, action?: any) => Promise<string>
  error: (title: string, message: string, timeout?: number, action?: any) => Promise<string>
}

interface LogsAPI {
  getRecent: (count?: number) => Promise<any[]>
  getAll: () => Promise<any[]>
  clear: () => Promise<any>
}

interface DirectoriesAPI {
  getBaseDir: () => Promise<string>
  getGameDir: () => Promise<string>
  getVersionsDir: () => Promise<string>
  getLogsDir: () => Promise<string>
  getRuntimesDir: () => Promise<string>
  getDownloadsDir: () => Promise<string>
  pathExists: (dirPath: string) => Promise<boolean>
  ensureDir: (dirPath: string) => Promise<any>
}

interface FilesAPI {
  verify: (filePath: string, sha1: string) => Promise<any>
  computeSha1: (filePath: string) => Promise<string>
  verifyIntegrity: (filePath: string, expectedSize: number, expectedSha1?: string) => Promise<any>
}

interface MinecraftAPI {
  fetchManifest: (force?: boolean) => Promise<any>
  getManifest: () => Promise<any>
  getVersions: (type?: string) => Promise<any[]>
  getLatestRelease: () => Promise<string | null>
  getLatestSnapshot: () => Promise<string | null>
  searchVersions: (query: string, limit?: number) => Promise<any[]>
  getVersionSummary: () => Promise<any>
  fetchVersionJson: (versionId: string, force?: boolean) => Promise<any>
  downloadClientJar: (versionId: string) => Promise<string>
  installVersion: (versionId: string, options?: any) => Promise<any>
  verifyInstallation: (versionId: string) => Promise<boolean>
  repairInstallation: (versionId: string, options?: any) => Promise<any>
  cancelInstall: () => Promise<void>
  downloadAssetIndex: (assetRef: any) => Promise<any>
  downloadAssets: (assetIndex: any, concurrency?: number) => Promise<any>
  verifyAssets: (assetIndex: any) => Promise<any>
  resolveLibraries: (libraries: any[], versionId: string) => Promise<any[]>
  downloadLibraries: (libraries: any[], versionId: string, concurrency?: number) => Promise<any>
}

interface LaunchAPI {
  launch: (profile: any, auth: any, options?: any) => Promise<any>
  launchSimple: (versionId: string, auth: any, memory: any, resolution: any) => Promise<any>
  stop: () => Promise<void>
  isRunning: () => Promise<boolean>
  getOutput: (lines?: number) => Promise<string[]>
  getFullOutput: () => Promise<string[]>
  getUptime: () => Promise<number>
  extractNatives: (libraries: any[], versionId: string) => Promise<string>
  getVersionType: (versionId: string) => Promise<string>
}

interface AuthAPI {
  getAccounts: () => Promise<any[]>
  getActiveAccount: () => Promise<any | null>
  isMicrosoftAuthConfigured: () => Promise<boolean>
  startMicrosoftAuth: () => Promise<any>
  completeMicrosoftAuth: (deviceCode: string) => Promise<any>
  cancelMicrosoftAuth: () => Promise<void>
  createOfflineProfile: (username: string) => Promise<any>
  switchAccount: (uuid: string) => Promise<any>
  removeAccount: (uuid: string) => Promise<void>
  refreshToken: () => Promise<boolean>
  logout: () => Promise<void>
}

interface ModLoadersAPI {
  getVersions: (loader: string, mcVersion: string) => Promise<string[]>
  getLatest: (loader: string, mcVersion: string) => Promise<string | null>
  install: (loader: string, mcVersion: string, loaderVersion: string, gameDir: string) => Promise<any>
  detect: (gameDir: string) => Promise<any[]>
}

interface ModrinthAPI {
  search: (options: any) => Promise<any>
  getProject: (projectId: string) => Promise<any>
  getProjects: (projectIds: string[]) => Promise<any[]>
  getProjectVersions: (projectId: string, gameVersions?: string[], loaders?: string[]) => Promise<any[]>
  getVersion: (versionId: string) => Promise<any>
  getUser: (userId: string) => Promise<any>
  getGameVersions: () => Promise<string[]>
  getCategories: () => Promise<any[]>
  getLoaders: () => Promise<any[]>
  getFeatured: () => Promise<any[]>
  getTrending: () => Promise<any[]>
  getRecentlyUpdated: () => Promise<any[]>
  downloadVersion: (version: any, dest: string) => Promise<boolean>
  clearCache: () => Promise<void>
}

interface ModsAPI {
  getAll: () => Promise<any[]>
  get: (id: string) => Promise<any>
  scan: () => Promise<any[]>
  install: (url: string, filename: string, modrinthId?: string, versionId?: string) => Promise<any>
  remove: (modId: string) => Promise<boolean>
  removeMultiple: (modIds: string[]) => Promise<boolean>
  toggle: (modId: string, enabled: boolean) => Promise<boolean>
  bulkToggle: (enabled: boolean, modIds?: string[]) => Promise<void>
  checkUpdates: () => Promise<any[]>
  update: (modId: string) => Promise<any>
  bulkUpdate: (modIds: string[]) => Promise<number>
  detectConflicts: () => Promise<any[]>
  reorder: (modIds: string[]) => Promise<void>
}

interface ModpacksAPI {
  import: (mrpackPath: string, gameDir: string) => Promise<any>
  importAsInstallation: (mrpackPath: string) => Promise<any>
  export: (gameDir: string, name: string, version: string, outputPath: string) => Promise<boolean>
}

interface ResourcePacksAPI {
  getAll: () => Promise<any[]>
  scan: () => Promise<any[]>
  install: (sourcePath: string) => Promise<any>
  toggle: (packId: string, enabled: boolean) => Promise<boolean>
  checkUpdates: () => Promise<any[]>
}

interface ShaderPacksAPI {
  getAll: () => Promise<any[]>
  scan: () => Promise<any[]>
  install: (sourcePath: string) => Promise<any>
  toggle: (packId: string, enabled: boolean) => Promise<boolean>
}

interface WorldsAPI {
  getAll: () => Promise<any[]>
  scan: () => Promise<any[]>
  create: (name: string, seed?: string, gameMode?: string, difficulty?: string) => Promise<any>
  rename: (worldId: string, newName: string) => Promise<boolean>
  delete: (worldId: string) => Promise<boolean>
  duplicate: (worldId: string, newName: string) => Promise<any>
  backup: (worldId: string, name?: string) => Promise<any>
  restore: (backupId: string) => Promise<boolean>
  export: (worldId: string, outputPath: string) => Promise<boolean>
  import: (sourcePath: string) => Promise<any>
  getBackups: (worldId?: string) => Promise<any[]>
}

interface DiscordAPI {
  connect: () => Promise<boolean>
  disconnect: () => Promise<void>
  setActivity: (activity: any) => Promise<void>
  clearActivity: () => Promise<void>
  isConnected: () => Promise<boolean>
  setLauncherActivity: () => Promise<void>
  setPlayingActivity: (mcVersion: string, installation: string, modLoader?: string) => Promise<void>
}

interface ThemesAPI {
  getCurrent: () => Promise<any>
  set: (themeId: string) => Promise<boolean>
  update: (overrides: any) => Promise<any>
  toggleDarkMode: () => Promise<any>
  getInstalled: () => Promise<any[]>
  install: (themePath: string) => Promise<boolean>
  remove: (themeId: string) => Promise<boolean>
  export: (themeId: string, outputPath: string) => Promise<boolean>
  reset: () => Promise<any>
}

interface UpdaterAPI {
  check: () => Promise<any>
  download: () => Promise<boolean>
  install: (installerPath?: string) => Promise<boolean>
  rollback: () => Promise<boolean>
  getInfo: () => Promise<any>
  getCurrentVersion: () => Promise<string>
  hasUpdate: () => Promise<boolean>
}

interface PlatformAPI {
  info: () => Promise<{
    os: string
    arch: string
    platform: string
    release: string
    version: string
    isWindows: boolean
    isMacOS: boolean
    isLinux: boolean
    isARM64: boolean
    isIntel: boolean
    isRosetta2: boolean
    isWSL: boolean
    homedir: string
    cpuCores: number
    totalMemoryGB: number
    freeMemoryGB: number
  }>
  getMinecraftDir: () => Promise<string>
  getLauncherDir: () => Promise<string>
  getDefaultJavaHome: () => Promise<string | null>
  getJavaArch: () => Promise<string>
  formatFileSize: (bytes: number) => Promise<string>
}

interface CoreAPI {
  isInitialized: () => Promise<boolean>
  getVersion: () => Promise<{
    version: string
    electron: string
    node: string
    chrome: string
    platform: string
    arch: string
  }>
}

interface LauncherAPI {
  platform: string
  versions: {
    node: string
    electron: string
    chrome: string
  }
  minimize: () => void
  maximize: () => void
  close: () => void
  isMaximized: () => Promise<boolean>
  onMaximizedChange: (callback: (maximized: boolean) => void) => void
  system: {
    openExternal: (url: string) => Promise<void>
    openMrpack: () => Promise<string | null>
  }

  settings: SettingsAPI
  profiles: ProfilesAPI
  installations: InstallationsAPI
  java: JavaAPI
  downloads: DownloadsAPI
  notifications: NotificationsAPI
  logs: LogsAPI
  directories: DirectoriesAPI
  files: FilesAPI
  minecraft: MinecraftAPI
  launch: LaunchAPI
  auth: AuthAPI
  modloaders: ModLoadersAPI
  modrinth: ModrinthAPI
  mods: ModsAPI
  modpacks: ModpacksAPI
  resourcepacks: ResourcePacksAPI
  shaderpacks: ShaderPacksAPI
  worlds: WorldsAPI
  discord: DiscordAPI
  themes: ThemesAPI
  updater: UpdaterAPI
  platformInfo: PlatformAPI
  core: CoreAPI
  on: (channel: string, callback: (...args: any[]) => void) => (() => void) | undefined
}

declare global {
  interface Window {
    launcher: LauncherAPI
  }
}

export {}
