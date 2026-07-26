export interface MinecraftVersion {
  id: string
  type: 'release' | 'snapshot' | 'beta' | 'alpha'
  releaseDate: string
}

export interface Installation {
  id: string
  name: string
  versionId: string
  javaPath: string
  minRam: number
  maxRam: number
  resolution: Resolution
  modLoader?: 'forge' | 'fabric' | 'neoforge' | null
  modLoaderVersion?: string
  iconPath?: string
  lastPlayed?: string
  totalPlayTime?: number
}

export interface Resolution {
  width: number
  height: number
}

export interface Account {
  id: string
  username: string
  type: 'microsoft' | 'offline'
  uuid?: string
  accessToken?: string
  skinPath?: string
}

export interface NewsItem {
  id: string
  title: string
  summary: string
  imageUrl: string
  date: string
  url: string
}

export interface ServerStatus {
  name: string
  status: 'online' | 'degraded' | 'offline'
  latency?: number
  description: string
}

export interface Mod {
  id: string
  name: string
  version: string
  modLoader: 'forge' | 'fabric' | 'neoforge'
  downloadUrl: string
  fileName: string
  size: number
  enabled: boolean
}

export interface DownloadItem {
  id: string
  name: string
  type: 'version' | 'asset' | 'library' | 'mod' | 'java'
  progress: number
  size: number
  downloaded: number
  speed: number
  status: 'queued' | 'downloading' | 'paused' | 'completed' | 'error'
}

export interface LogEntry {
  timestamp: string
  level: 'info' | 'warn' | 'error' | 'debug'
  message: string
  source: string
}

export interface ThemeSettings {
  darkMode: boolean
  accentColor: string
  blurIntensity: number
  animationsEnabled: boolean
  glassOpacity: number
}

export interface LauncherSettings {
  theme: ThemeSettings
  javaPath: string
  maxRam: number
  minRam: number
  minecraftDir: string
  launcherDir: string
  autoUpdate: boolean
  downloadSpeedLimit: number
  discordRPC: boolean
  language: string
  closeBehavior: 'minimize' | 'quit'
  consoleMaxLines: number
  proxyEnabled: boolean
  proxyHost: string
  proxyPort: number
}
