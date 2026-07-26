import type { LauncherSettings, ServerStatus, NewsItem, MinecraftVersion, Installation } from './types'

export const DEFAULT_SETTINGS: LauncherSettings = {
  theme: {
    darkMode: true,
    accentColor: '#00b4d8',
    blurIntensity: 12,
    animationsEnabled: true,
    glassOpacity: 0.7
  },
  javaPath: '',
  maxRam: 4096,
  minRam: 1024,
  minecraftDir: '',
  launcherDir: '',
  autoUpdate: true,
  downloadSpeedLimit: 0,
  discordRPC: true,
  language: 'en',
  closeBehavior: 'minimize',
  consoleMaxLines: 1000,
  proxyEnabled: false,
  proxyHost: '',
  proxyPort: 8080
}

export const LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'fr', name: 'Français' },
  { code: 'de', name: 'Deutsch' },
  { code: 'es', name: 'Español' },
  { code: 'pt', name: 'Português' },
  { code: 'ru', name: 'Русский' },
  { code: 'zh', name: '中文' },
  { code: 'ja', name: '日本語' },
  { code: 'ko', name: '한국어' }
]

export const RESOLUTIONS: { label: string; width: number; height: number }[] = [
  { label: '854×480', width: 854, height: 480 },
  { label: '1280×720', width: 1280, height: 720 },
  { label: '1366×768', width: 1366, height: 768 },
  { label: '1600×900', width: 1600, height: 900 },
  { label: '1920×1080', width: 1920, height: 1080 },
  { label: '2560×1440', width: 2560, height: 1440 },
  { label: '3840×2160', width: 3840, height: 2160 }
]

export const MOCK_VERSIONS: MinecraftVersion[] = [
  { id: '1.21.1', type: 'release', releaseDate: '2024-08-08' },
  { id: '1.21', type: 'release', releaseDate: '2024-06-13' },
  { id: '1.20.6', type: 'release', releaseDate: '2024-04-29' },
  { id: '1.20.5', type: 'release', releaseDate: '2024-04-23' },
  { id: '1.20.4', type: 'release', releaseDate: '2023-12-07' },
  { id: '1.20.3', type: 'release', releaseDate: '2023-11-21' },
  { id: '1.20.2', type: 'release', releaseDate: '2023-09-21' },
  { id: '1.20.1', type: 'release', releaseDate: '2023-06-12' },
  { id: '1.20', type: 'release', releaseDate: '2023-06-07' },
  { id: '24w33a', type: 'snapshot', releaseDate: '2024-08-14' },
  { id: '24w32a', type: 'snapshot', releaseDate: '2024-08-07' },
  { id: '1.19.4', type: 'release', releaseDate: '2023-03-14' },
  { id: '1.19.3', type: 'release', releaseDate: '2022-12-07' },
  { id: '1.19.2', type: 'release', releaseDate: '2022-08-05' },
  { id: '1.19', type: 'release', releaseDate: '2022-06-07' },
  { id: '1.18.2', type: 'release', releaseDate: '2022-02-28' },
  { id: '1.18.1', type: 'release', releaseDate: '2021-12-10' },
  { id: '1.18', type: 'release', releaseDate: '2021-11-30' },
  { id: '1.17.1', type: 'release', releaseDate: '2021-07-06' },
  { id: '1.17', type: 'release', releaseDate: '2021-06-08' },
  { id: '1.16.5', type: 'release', releaseDate: '2021-01-15' },
  { id: '1.16.4', type: 'release', releaseDate: '2020-11-02' },
  { id: '1.16.3', type: 'release', releaseDate: '2020-09-10' },
  { id: '1.16.2', type: 'release', releaseDate: '2020-08-11' },
  { id: '1.16.1', type: 'release', releaseDate: '2020-06-24' },
  { id: '1.16', type: 'release', releaseDate: '2020-06-23' }
]

export const MOCK_INSTALLATIONS: Installation[] = [
  {
    id: '1',
    name: 'Vanilla 1.21',
    versionId: '1.21',
    javaPath: '',
    minRam: 1024,
    maxRam: 4096,
    resolution: { width: 1920, height: 1080 },
    lastPlayed: '2024-08-15T18:30:00Z',
    totalPlayTime: 32400000
  },
  {
    id: '2',
    name: 'Fabric Modded',
    versionId: '1.20.4',
    javaPath: '',
    minRam: 2048,
    maxRam: 6144,
    resolution: { width: 1920, height: 1080 },
    modLoader: 'fabric',
    modLoaderVersion: '0.15.11',
    lastPlayed: '2024-08-14T20:00:00Z',
    totalPlayTime: 86400000
  },
  {
    id: '3',
    name: 'Forge Server Pack',
    versionId: '1.19.2',
    javaPath: '',
    minRam: 4096,
    maxRam: 8192,
    resolution: { width: 1920, height: 1080 },
    modLoader: 'forge',
    modLoaderVersion: '43.2.21',
    lastPlayed: '2024-08-10T15:45:00Z',
    totalPlayTime: 151200000
  },
  {
    id: '4',
    name: 'Latest Snapshot',
    versionId: '24w33a',
    javaPath: '',
    minRam: 1024,
    maxRam: 4096,
    resolution: { width: 1280, height: 720 },
    lastPlayed: '2024-08-16T12:00:00Z',
    totalPlayTime: 3600000
  }
]

export const MOCK_NEWS: NewsItem[] = [
  {
    id: '1',
    title: 'Minecraft 1.21.1 Released',
    summary: 'The first patch for Minecraft 1.21 is now available, bringing bug fixes and performance improvements to the Tricky Trials update.',
    imageUrl: '',
    date: '2024-08-08',
    url: '#'
  },
  {
    id: '2',
    title: 'New Snapshot 24w33a',
    summary: 'Experimental features and bug fixes arrive in the latest weekly snapshot. Test new mechanics before the next release.',
    imageUrl: '',
    date: '2024-08-14',
    url: '#'
  },
  {
    id: '3',
    title: 'Fabric 0.15.11 Update',
    summary: 'Fabric Loader 0.15.11 brings compatibility improvements for Minecraft 1.21 and several community-requested features.',
    imageUrl: '',
    date: '2024-08-01',
    url: '#'
  },
  {
    id: '4',
    title: 'Java 21 Now Recommended',
    summary: 'Microsoft now recommends Java 21 for running Minecraft 1.20.5+ for improved performance and security.',
    imageUrl: '',
    date: '2024-07-15',
    url: '#'
  }
]

export const MOCK_SERVER_STATUS: ServerStatus[] = [
  { name: 'Java Edition Session', status: 'online', latency: 45, description: 'Authentication and session management' },
  { name: 'Minecraft Services', status: 'online', latency: 32, description: 'Skin, texture, and profile services' },
  { name: 'Realms', status: 'online', latency: 78, description: 'Minecraft Realms hosting' },
  { name: 'Marketplace', status: 'degraded', latency: 120, description: 'Community marketplace (elevated latency)' },
  { name: 'API Services', status: 'online', latency: 55, description: 'Developer and launcher APIs' }
]

export const NAV_ITEMS = [
  { path: '/', label: 'Home', icon: 'home' },
  { path: '/play', label: 'Play', icon: 'play' },
  { path: '/installations', label: 'Installations', icon: 'folder' },
  { path: '/versions', label: 'Versions', icon: 'history' },
  { path: '/mods', label: 'Mods', icon: 'grid' },
  { path: '/accounts', label: 'Accounts', icon: 'user' },
  { path: '/downloads', label: 'Downloads', icon: 'download' },
  { path: '/settings', label: 'Settings', icon: 'settings' },
  { path: '/logs', label: 'Logs', icon: 'terminal' },
  { path: '/about', label: 'About', icon: 'info' }
] as const
