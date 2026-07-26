import { contextBridge, ipcRenderer } from 'electron'

const api = {
  platform: process.platform,
  versions: {
    node: process.versions.node,
    electron: process.versions.electron,
    chrome: process.versions.chrome
  },
  minimize: () => ipcRenderer.send('window:minimize'),
  maximize: () => ipcRenderer.send('window:maximize'),
  close: () => ipcRenderer.send('window:close'),
  isMaximized: () => ipcRenderer.invoke('window:isMaximized'),
  onMaximizedChange: (callback: (maximized: boolean) => void) => {
    ipcRenderer.on('window:maximized-changed', (_event, maximized) => callback(maximized))
  },
  system: {
    openExternal: (url: string) => ipcRenderer.invoke('system:openExternal', url),
    openMrpack: () => ipcRenderer.invoke('dialog:openMrpack')
  },

  // Settings
  settings: {
    get: () => ipcRenderer.invoke('settings:get'),
    set: (key: string, value: any) => ipcRenderer.invoke('settings:set', key, value),
    setNested: (section: string, key: string, value: any) =>
      ipcRenderer.invoke('settings:setNested', section, key, value),
    reset: () => ipcRenderer.invoke('settings:reset'),
    validate: () => ipcRenderer.invoke('settings:validate'),
    getDefault: () => ipcRenderer.invoke('settings:getDefault')
  },

  // Profiles
  profiles: {
    getAll: () => ipcRenderer.invoke('profiles:getAll'),
    get: (id: string) => ipcRenderer.invoke('profiles:get', id),
    getSelected: () => ipcRenderer.invoke('profiles:getSelected'),
    create: (id: string, profile: any) => ipcRenderer.invoke('profiles:create', id, profile),
    update: (id: string, updates: any) => ipcRenderer.invoke('profiles:update', id, updates),
    delete: (id: string) => ipcRenderer.invoke('profiles:delete', id),
    select: (id: string) => ipcRenderer.invoke('profiles:select', id)
  },

  // Installations
  installations: {
    getAll: () => ipcRenderer.invoke('installations:getAll'),
    get: (id: string) => ipcRenderer.invoke('installations:get', id),
    getSelected: () => ipcRenderer.invoke('installations:getSelected'),
    create: (installation: any) => ipcRenderer.invoke('installations:create', installation),
    update: (id: string, updates: any) => ipcRenderer.invoke('installations:update', id, updates),
    delete: (id: string) => ipcRenderer.invoke('installations:delete', id),
    select: (id: string) => ipcRenderer.invoke('installations:select', id),
    duplicate: (id: string, newName: string) => ipcRenderer.invoke('installations:duplicate', id, newName),
    recent: (count?: number) => ipcRenderer.invoke('installations:recent', count),
    launch: (id: string) => ipcRenderer.invoke('installations:launch', id)
  },

  // Java
  java: {
    detect: () => ipcRenderer.invoke('java:detect'),
    validate: (javaPath: string) => ipcRenderer.invoke('java:validate', javaPath),
    getVersion: (javaPath: string) => ipcRenderer.invoke('java:getVersion', javaPath),
    getBestRuntime: (requiredMajor?: number) => ipcRenderer.invoke('java:getBestRuntime', requiredMajor),
    getAvailableRuntimes: () => ipcRenderer.invoke('java:getAvailableRuntimes'),
    getDownloadedRuntimes: () => ipcRenderer.invoke('java:getDownloadedRuntimes'),
    isRuntimeDownloaded: (id: string) => ipcRenderer.invoke('java:isRuntimeDownloaded', id),
    removeRuntime: (id: string) => ipcRenderer.invoke('java:removeRuntime', id)
  },

  // Downloads
  downloads: {
    createQueue: (id: string) => ipcRenderer.invoke('downloads:createQueue', id),
    addTask: (queueId: string, task: any) => ipcRenderer.invoke('downloads:addTask', queueId, task),
    addTasks: (queueId: string, tasks: any[]) => ipcRenderer.invoke('downloads:addTasks', queueId, tasks),
    start: (queueId: string) => ipcRenderer.invoke('downloads:start', queueId),
    pause: (queueId: string) => ipcRenderer.invoke('downloads:pause', queueId),
    resume: (queueId: string) => ipcRenderer.invoke('downloads:resume', queueId),
    cancel: (queueId: string) => ipcRenderer.invoke('downloads:cancel', queueId),
    status: (queueId: string) => ipcRenderer.invoke('downloads:status', queueId)
  },

  // Notifications
  notifications: {
    getAll: () => ipcRenderer.invoke('notifications:getAll'),
    dismiss: (id: string) => ipcRenderer.invoke('notifications:dismiss', id),
    dismissAll: () => ipcRenderer.invoke('notifications:dismissAll'),
    info: (title: string, message: string, timeout?: number, action?: any) =>
      ipcRenderer.invoke('notifications:info', title, message, timeout, action),
    success: (title: string, message: string, timeout?: number, action?: any) =>
      ipcRenderer.invoke('notifications:success', title, message, timeout, action),
    warning: (title: string, message: string, timeout?: number, action?: any) =>
      ipcRenderer.invoke('notifications:warning', title, message, timeout, action),
    error: (title: string, message: string, timeout?: number, action?: any) =>
      ipcRenderer.invoke('notifications:error', title, message, timeout, action)
  },

  // Logs
  logs: {
    getRecent: (count?: number) => ipcRenderer.invoke('logs:getRecent', count),
    getAll: () => ipcRenderer.invoke('logs:getAll'),
    clear: () => ipcRenderer.invoke('logs:clear')
  },

  // Directories
  directories: {
    getBaseDir: () => ipcRenderer.invoke('directories:getBaseDir'),
    getGameDir: () => ipcRenderer.invoke('directories:getGameDir'),
    getVersionsDir: () => ipcRenderer.invoke('directories:getVersionsDir'),
    getLogsDir: () => ipcRenderer.invoke('directories:getLogsDir'),
    getRuntimesDir: () => ipcRenderer.invoke('directories:getRuntimesDir'),
    getDownloadsDir: () => ipcRenderer.invoke('directories:getDownloadsDir'),
    pathExists: (dirPath: string) => ipcRenderer.invoke('directories:pathExists', dirPath),
    ensureDir: (dirPath: string) => ipcRenderer.invoke('directories:ensureDir', dirPath)
  },

  // Files
  files: {
    verify: (filePath: string, sha1: string) => ipcRenderer.invoke('files:verify', filePath, sha1),
    computeSha1: (filePath: string) => ipcRenderer.invoke('files:computeSha1', filePath),
    verifyIntegrity: (filePath: string, expectedSize: number, expectedSha1?: string) =>
      ipcRenderer.invoke('files:verifyIntegrity', filePath, expectedSize, expectedSha1)
  },

  // Minecraft
  minecraft: {
    fetchManifest: (force?: boolean) => ipcRenderer.invoke('minecraft:fetchManifest', force),
    getManifest: () => ipcRenderer.invoke('minecraft:getManifest'),
    getVersions: (type?: string) => ipcRenderer.invoke('minecraft:getVersions', type),
    getLatestRelease: () => ipcRenderer.invoke('minecraft:getLatestRelease'),
    getLatestSnapshot: () => ipcRenderer.invoke('minecraft:getLatestSnapshot'),
    searchVersions: (query: string, limit?: number) => ipcRenderer.invoke('minecraft:searchVersions', query, limit),
    getVersionSummary: () => ipcRenderer.invoke('minecraft:getVersionSummary'),
    fetchVersionJson: (versionId: string, force?: boolean) =>
      ipcRenderer.invoke('minecraft:fetchVersionJson', versionId, force),
    downloadClientJar: (versionId: string) =>
      ipcRenderer.invoke('minecraft:downloadClientJar', versionId),
    installVersion: (versionId: string, options?: any) =>
      ipcRenderer.invoke('minecraft:installVersion', versionId, options),
    verifyInstallation: (versionId: string) =>
      ipcRenderer.invoke('minecraft:verifyInstallation', versionId),
    repairInstallation: (versionId: string, options?: any) =>
      ipcRenderer.invoke('minecraft:repairInstallation', versionId, options),
    cancelInstall: () => ipcRenderer.invoke('minecraft:cancelInstall'),
    downloadAssetIndex: (assetRef: any) =>
      ipcRenderer.invoke('minecraft:downloadAssetIndex', assetRef),
    downloadAssets: (assetIndex: any, concurrency?: number) =>
      ipcRenderer.invoke('minecraft:downloadAssets', assetIndex, concurrency),
    verifyAssets: (assetIndex: any) =>
      ipcRenderer.invoke('minecraft:verifyAssets', assetIndex),
    resolveLibraries: (libraries: any[], versionId: string) =>
      ipcRenderer.invoke('minecraft:resolveLibraries', libraries, versionId),
    downloadLibraries: (libraries: any[], versionId: string, concurrency?: number) =>
      ipcRenderer.invoke('minecraft:downloadLibraries', libraries, versionId, concurrency)
  },

  // Launch
  launch: {
    launch: (profile: any, auth: any, options?: any) =>
      ipcRenderer.invoke('launch:launch', profile, auth, options),
    launchSimple: (versionId: string, auth: any, memory: any, resolution: any) =>
      ipcRenderer.invoke('launch:launchSimple', versionId, auth, memory, resolution),
    stop: () => ipcRenderer.invoke('launch:stop'),
    isRunning: () => ipcRenderer.invoke('launch:isRunning'),
    getOutput: (lines?: number) => ipcRenderer.invoke('launch:getOutput', lines),
    getFullOutput: () => ipcRenderer.invoke('launch:getFullOutput'),
    getUptime: () => ipcRenderer.invoke('launch:getUptime'),
    extractNatives: (libraries: any[], versionId: string) =>
      ipcRenderer.invoke('launch:extractNatives', libraries, versionId),
    getVersionType: (versionId: string) => ipcRenderer.invoke('launch:getVersionType', versionId)
  },

  // Auth
  auth: {
    getAccounts: () => ipcRenderer.invoke('auth:getAccounts'),
    getActiveAccount: () => ipcRenderer.invoke('auth:getActiveAccount'),
    isMicrosoftAuthConfigured: () => ipcRenderer.invoke('auth:isMicrosoftAuthConfigured'),
    startMicrosoftAuth: () => ipcRenderer.invoke('auth:startMicrosoftAuth'),
    completeMicrosoftAuth: (deviceCode: string) => ipcRenderer.invoke('auth:completeMicrosoftAuth', deviceCode),
    cancelMicrosoftAuth: () => ipcRenderer.invoke('auth:cancelMicrosoftAuth'),
    createOfflineProfile: (username: string) => ipcRenderer.invoke('auth:createOfflineProfile', username),
    switchAccount: (uuid: string) => ipcRenderer.invoke('auth:switchAccount', uuid),
    removeAccount: (uuid: string) => ipcRenderer.invoke('auth:removeAccount', uuid),
    refreshToken: () => ipcRenderer.invoke('auth:refreshToken'),
    logout: () => ipcRenderer.invoke('auth:logout')
  },

  // Mod Loaders
  modloaders: {
    getVersions: (loader: string, mcVersion: string) =>
      ipcRenderer.invoke('modloaders:getVersions', loader, mcVersion),
    getLatest: (loader: string, mcVersion: string) =>
      ipcRenderer.invoke('modloaders:getLatest', loader, mcVersion),
    install: (loader: string, mcVersion: string, loaderVersion: string, gameDir: string) =>
      ipcRenderer.invoke('modloaders:install', loader, mcVersion, loaderVersion, gameDir),
    detect: (gameDir: string) => ipcRenderer.invoke('modloaders:detect', gameDir)
  },

  // Modrinth
  modrinth: {
    search: (options: any) => ipcRenderer.invoke('modrinth:search', options),
    getProject: (projectId: string) => ipcRenderer.invoke('modrinth:getProject', projectId),
    getProjects: (projectIds: string[]) => ipcRenderer.invoke('modrinth:getProjects', projectIds),
    getProjectVersions: (projectId: string, gameVersions?: string[], loaders?: string[]) =>
      ipcRenderer.invoke('modrinth:getProjectVersions', projectId, gameVersions, loaders),
    getVersion: (versionId: string) => ipcRenderer.invoke('modrinth:getVersion', versionId),
    getUser: (userId: string) => ipcRenderer.invoke('modrinth:getUser', userId),
    getGameVersions: () => ipcRenderer.invoke('modrinth:getGameVersions'),
    getCategories: () => ipcRenderer.invoke('modrinth:getCategories'),
    getLoaders: () => ipcRenderer.invoke('modrinth:getLoaders'),
    getFeatured: () => ipcRenderer.invoke('modrinth:getFeatured'),
    getTrending: () => ipcRenderer.invoke('modrinth:getTrending'),
    getRecentlyUpdated: () => ipcRenderer.invoke('modrinth:getRecentlyUpdated'),
    downloadVersion: (version: any, dest: string) =>
      ipcRenderer.invoke('modrinth:downloadVersion', version, dest),
    clearCache: () => ipcRenderer.invoke('modrinth:clearCache')
  },

  // Mods
  mods: {
    getAll: () => ipcRenderer.invoke('mods:getAll'),
    get: (id: string) => ipcRenderer.invoke('mods:get', id),
    scan: () => ipcRenderer.invoke('mods:scan'),
    install: (url: string, filename: string, modrinthId?: string, versionId?: string) =>
      ipcRenderer.invoke('mods:install', url, filename, modrinthId, versionId),
    remove: (modId: string) => ipcRenderer.invoke('mods:remove', modId),
    removeMultiple: (modIds: string[]) => ipcRenderer.invoke('mods:removeMultiple', modIds),
    toggle: (modId: string, enabled: boolean) => ipcRenderer.invoke('mods:toggle', modId, enabled),
    bulkToggle: (enabled: boolean, modIds?: string[]) =>
      ipcRenderer.invoke('mods:bulkToggle', enabled, modIds),
    checkUpdates: () => ipcRenderer.invoke('mods:checkUpdates'),
    update: (modId: string) => ipcRenderer.invoke('mods:update', modId),
    bulkUpdate: (modIds: string[]) => ipcRenderer.invoke('mods:bulkUpdate', modIds),
    detectConflicts: () => ipcRenderer.invoke('mods:detectConflicts'),
    reorder: (modIds: string[]) => ipcRenderer.invoke('mods:reorder', modIds)
  },

  // Modpacks
  modpacks: {
    import: (mrpackPath: string, gameDir: string) =>
      ipcRenderer.invoke('modpacks:import', mrpackPath, gameDir),
    importAsInstallation: (mrpackPath: string) =>
      ipcRenderer.invoke('modpacks:importAsInstallation', mrpackPath),
    export: (gameDir: string, name: string, version: string, outputPath: string) =>
      ipcRenderer.invoke('modpacks:export', gameDir, name, version, outputPath)
  },

  // Resource Packs
  resourcepacks: {
    getAll: () => ipcRenderer.invoke('resourcepacks:getAll'),
    scan: () => ipcRenderer.invoke('resourcepacks:scan'),
    install: (sourcePath: string) => ipcRenderer.invoke('resourcepacks:install', sourcePath),
    toggle: (packId: string, enabled: boolean) =>
      ipcRenderer.invoke('resourcepacks:toggle', packId, enabled),
    checkUpdates: () => ipcRenderer.invoke('resourcepacks:checkUpdates')
  },

  // Shader Packs
  shaderpacks: {
    getAll: () => ipcRenderer.invoke('shaderpacks:getAll'),
    scan: () => ipcRenderer.invoke('shaderpacks:scan'),
    install: (sourcePath: string) => ipcRenderer.invoke('shaderpacks:install', sourcePath),
    toggle: (packId: string, enabled: boolean) =>
      ipcRenderer.invoke('shaderpacks:toggle', packId, enabled)
  },

  // Worlds
  worlds: {
    getAll: () => ipcRenderer.invoke('worlds:getAll'),
    scan: () => ipcRenderer.invoke('worlds:scan'),
    create: (name: string, seed?: string, gameMode?: string, difficulty?: string) =>
      ipcRenderer.invoke('worlds:create', name, seed, gameMode, difficulty),
    rename: (worldId: string, newName: string) =>
      ipcRenderer.invoke('worlds:rename', worldId, newName),
    delete: (worldId: string) => ipcRenderer.invoke('worlds:delete', worldId),
    duplicate: (worldId: string, newName: string) =>
      ipcRenderer.invoke('worlds:duplicate', worldId, newName),
    backup: (worldId: string, name?: string) =>
      ipcRenderer.invoke('worlds:backup', worldId, name),
    restore: (backupId: string) => ipcRenderer.invoke('worlds:restore', backupId),
    export: (worldId: string, outputPath: string) =>
      ipcRenderer.invoke('worlds:export', worldId, outputPath),
    import: (sourcePath: string) => ipcRenderer.invoke('worlds:import', sourcePath),
    getBackups: (worldId?: string) => ipcRenderer.invoke('worlds:getBackups', worldId)
  },

  // Discord
  discord: {
    connect: () => ipcRenderer.invoke('discord:connect'),
    disconnect: () => ipcRenderer.invoke('discord:disconnect'),
    setActivity: (activity: any) => ipcRenderer.invoke('discord:setActivity', activity),
    clearActivity: () => ipcRenderer.invoke('discord:clearActivity'),
    isConnected: () => ipcRenderer.invoke('discord:isConnected'),
    setLauncherActivity: () => ipcRenderer.invoke('discord:setLauncherActivity'),
    setPlayingActivity: (mcVersion: string, installation: string, modLoader?: string) =>
      ipcRenderer.invoke('discord:setPlayingActivity', mcVersion, installation, modLoader)
  },

  // Themes
  themes: {
    getCurrent: () => ipcRenderer.invoke('themes:getCurrent'),
    set: (themeId: string) => ipcRenderer.invoke('themes:set', themeId),
    update: (overrides: any) => ipcRenderer.invoke('themes:update', overrides),
    toggleDarkMode: () => ipcRenderer.invoke('themes:toggleDarkMode'),
    getInstalled: () => ipcRenderer.invoke('themes:getInstalled'),
    install: (themePath: string) => ipcRenderer.invoke('themes:install', themePath),
    remove: (themeId: string) => ipcRenderer.invoke('themes:remove', themeId),
    export: (themeId: string, outputPath: string) =>
      ipcRenderer.invoke('themes:export', themeId, outputPath),
    reset: () => ipcRenderer.invoke('themes:reset')
  },

  // Updater
  updater: {
    check: () => ipcRenderer.invoke('updater:check'),
    download: () => ipcRenderer.invoke('updater:download'),
    install: (installerPath?: string) => ipcRenderer.invoke('updater:install', installerPath),
    rollback: () => ipcRenderer.invoke('updater:rollback'),
    getInfo: () => ipcRenderer.invoke('updater:getInfo'),
    getCurrentVersion: () => ipcRenderer.invoke('updater:getCurrentVersion'),
    hasUpdate: () => ipcRenderer.invoke('updater:hasUpdate')
  },

  // Platform info
  platformInfo: {
    info: () => ipcRenderer.invoke('platform:info'),
    getMinecraftDir: () => ipcRenderer.invoke('platform:getMinecraftDir'),
    getLauncherDir: () => ipcRenderer.invoke('platform:getLauncherDir'),
    getDefaultJavaHome: () => ipcRenderer.invoke('platform:getDefaultJavaHome'),
    getJavaArch: () => ipcRenderer.invoke('platform:getJavaArch'),
    formatFileSize: (bytes: number) => ipcRenderer.invoke('platform:formatFileSize', bytes)
  },

  // Core
  core: {
    isInitialized: () => ipcRenderer.invoke('core:isInitialized'),
    getVersion: () => ipcRenderer.invoke('core:getVersion')
  },

  // Event forwarding from main to renderer
  on: (channel: string, callback: (...args: any[]) => void) => {
    const validChannels = [
      'notification',
      'log',
      'task-progress', 'task-completed', 'task-error', 'queue-progress',
      'install:progress', 'install:complete', 'install:error',
      'process:output', 'process:exited', 'process:crashed',
      'launch:started', 'launch:complete', 'launch:status',
      'game:loaded', 'game:outofmemory',
      'auth:device_code', 'auth:completed', 'auth:cancelled', 'auth:timeout',
      'auth:token_received', 'auth:error',
      'account:changed',
      'modloaders:install:status', 'modloaders:install:progress',
      'modloaders:install:complete', 'modloaders:install:error',
      'mods:updated', 'mod:installed', 'mod:removed', 'mod:toggled',
      'resourcepacks:updated', 'resourcepacks:installed', 'resourcepacks:toggled',
      'shaderpacks:updated', 'shaderpacks:installed', 'shaderpacks:toggled',
      'worlds:updated', 'world:created', 'world:deleted', 'world:renamed',
      'world:duplicated', 'world:exported', 'world:imported',
      'world:backup_created', 'world:restored',
      'discord:connected', 'discord:disconnected',
      'theme:loaded', 'theme:changed', 'theme:updated', 'theme:installed',
      'theme:removed',
      'updater:check:started', 'updater:check:uptodate', 'updater:check:available',
      'updater:check:error', 'updater:download:started', 'updater:download:completed',
      'updater:download:error', 'updater:install:starting', 'updater:install:completed',
      'updater:install:error', 'updater:rollback:completed',
      'modpack:install:status', 'modpack:install:progress', 'modpack:install:complete',
      'modpack:install:error', 'modpack:export:status', 'modpack:export:complete',
      'modpack:export:error'
    ]
    if (validChannels.includes(channel)) {
      const handler = (_event: any, ...args: any[]) => callback(...args)
      ipcRenderer.on(channel, handler)
      return () => ipcRenderer.removeListener(channel, handler)
    }
  }
}

contextBridge.exposeInMainWorld('launcher', api)
