export interface LauncherSettings {
  theme: ThemeSettings
  java: JavaSettings
  memory: MemorySettings
  auth: AuthSettings
  directories: DirectorySettings
  general: GeneralSettings
  proxy: ProxySettings
}

export interface AuthSettings {
  microsoftClientId: string
}

export interface ThemeSettings {
  darkMode: boolean
  accentColor: string
  blurIntensity: number
  animationsEnabled: boolean
  glassOpacity: number
}

export interface JavaSettings {
  executablePath: string
  bundledJreEnabled: boolean
  bundledJrePath: string
  jvmArgs: string[]
}

export interface MemorySettings {
  maxRam: number
  minRam: number
}

export interface DirectorySettings {
  gameDir: string
  launcherDir: string
  downloadsDir: string
  runtimesDir: string
}

export interface GeneralSettings {
  language: string
  autoUpdate: boolean
  downloadSpeedLimit: number
  discordRpc: boolean
  closeBehavior: 'minimize' | 'quit'
  consoleMaxLines: number
  showConsole: boolean
}

export interface ProxySettings {
  enabled: boolean
  host: string
  port: number
}

export interface MinecraftProfile {
  name: string
  type: 'custom' | 'latest-release' | 'latest-snapshot'
  created: string
  lastUsed: string
  icon: string
  lastVersionId: string
  gameDir?: string
  javaDir?: string
  javaArgs?: string
  resolution?: Resolution
  allocatedMemory?: number
  minMemory?: number
}

export interface Resolution {
  width: number
  height: number
}

export interface ProfilesData {
  profiles: Record<string, MinecraftProfile>
  selectedProfile: string
  clientToken: string
  launcherVersion: LauncherVersion
  settings: Record<string, unknown>
}

export interface LauncherVersion {
  name: string
  format: number
  profilesFormat: number
}

export interface Installation {
  id: string
  name: string
  minecraftVersion: string
  versionId: string
  modLoader: ModLoaderInfo | null
  javaArgs: string[]
  minMemory: number
  maxMemory: number
  resolution: Resolution
  gameDir: string | null
  lastPlayed: string | null
  playTime: number
  iconKey: string
}

export interface ModLoaderInfo {
  type: 'forge' | 'fabric' | 'neoforge'
  version: string
}

export interface JavaRuntime {
  path: string
  version: JavaVersion
  architecture: 'x86' | 'x64' | 'arm64'
  isBundled: boolean
}

export interface JavaVersion {
  major: number
  minor: number
  patch: number
  full: string
  vendor: string
}

export interface DownloadTask {
  id: string
  url: string
  destination: string
  size: number
  downloaded: number
  speed: number
  status: DownloadStatus
  type: DownloadType
  label: string
  sha1?: string
  error?: string
  createdAt: number
  completedAt?: number
  retryCount: number
}

export type DownloadStatus = 'queued' | 'downloading' | 'paused' | 'completed' | 'error' | 'cancelled'
export type DownloadType = 'version' | 'asset' | 'library' | 'mod' | 'java' | 'other'

export interface DownloadQueue {
  id: string
  tasks: DownloadTask[]
  totalSize: number
  totalDownloaded: number
  overallProgress: number
  activeCount: number
  status: 'idle' | 'running' | 'paused' | 'completed' | 'error'
}

export interface LogEntry {
  id: string
  timestamp: string
  level: 'debug' | 'info' | 'warn' | 'error'
  message: string
  source: string
  data?: Record<string, unknown>
}

export interface Notification {
  id: string
  type: 'info' | 'success' | 'warning' | 'error'
  title: string
  message: string
  timestamp: string
  timeout: number
  action?: {
    label: string
    handler: string
  }
}

export interface FileVerificationResult {
  path: string
  expectedHash: string
  actualHash: string | null
  match: boolean
  exists: boolean
}

export interface JavaDetectionResult {
  found: boolean
  runtimes: JavaRuntime[]
  defaultPath?: string
}

export type ProgressCallback = (current: number, total: number, speed: number) => void
export type LogCallback = (entry: LogEntry) => void
export type NotificationCallback = (notification: Notification) => void
export type DownloadProgressCallback = (taskId: string, progress: DownloadTask) => void
