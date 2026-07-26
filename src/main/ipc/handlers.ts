import { ipcMain } from 'electron'
import { LauncherCore } from '../core'
import { DEFAULT_SETTINGS } from '../core/settings/SettingsManager'

type IpcHandler = (event: Electron.IpcMainInvokeEvent, ...args: any[]) => Promise<any>

export function registerIpcHandlers(core: LauncherCore): void {
  registerSettingsHandlers(core)
  registerProfileHandlers(core)
  registerInstallationHandlers(core)
  registerJavaHandlers(core)
  registerDownloadHandlers(core)
  registerNotificationHandlers(core)
  registerLogHandlers(core)
  registerDirectoryHandlers(core)
  registerFileVerificationHandlers(core)
  registerGeneralHandlers(core)
  registerMinecraftHandlers(core)
  registerLaunchHandlers(core)
  registerAuthHandlers(core)
  registerModLoaderHandlers(core)
  registerModrinthHandlers(core)
  registerModHandlers(core)
  registerModpackHandlers(core)
  registerResourcePackHandlers(core)
  registerShaderPackHandlers(core)
  registerWorldHandlers(core)
  registerDiscordHandlers(core)
  registerThemeHandlers(core)
  registerUpdateHandlers(core)
}

function registerSettingsHandlers(core: LauncherCore): void {
  handle('settings:get', async () => core.settings.get())
  handle('settings:set', async (_event, key, value) => {
    core.settings.set(key, value)
    await core.settings.saveDebounced()
  })
  handle('settings:setNested', async (_event, section, key, value) => {
    core.settings.setNested(section, key, value)
    await core.settings.saveDebounced()
  })
  handle('settings:reset', async () => {
    core.settings.reset()
    await core.settings.save()
  })
  handle('settings:validate', async () => core.settings.validate())
  handle('settings:getDefault', async () => DEFAULT_SETTINGS)
}

function registerProfileHandlers(core: LauncherCore): void {
  handle('profiles:getAll', async () => core.profiles.getAllProfiles())
  handle('profiles:get', async (_event, id) => core.profiles.getProfile(id))
  handle('profiles:getSelected', async () => core.profiles.getSelectedProfile())
  handle('profiles:create', async (_event, id, profile) => {
    core.profiles.createProfile(id, profile)
    await core.profiles.save()
  })
  handle('profiles:update', async (_event, id, updates) => {
    core.profiles.updateProfile(id, updates)
    await core.profiles.save()
  })
  handle('profiles:delete', async (_event, id) => {
    core.profiles.deleteProfile(id)
    await core.profiles.save()
  })
  handle('profiles:select', async (_event, id) => {
    core.profiles.selectProfile(id)
    await core.profiles.save()
  })
}

function registerInstallationHandlers(core: LauncherCore): void {
  handle('installations:getAll', async () => core.installations.getAll())
  handle('installations:get', async (_event, id) => core.installations.get(id))
  handle('installations:getSelected', async () => core.installations.getSelected())
  handle('installations:create', async (_event, installation) => {
    const created = core.installations.create(installation)
    await core.installations.save()
    return created
  })
  handle('installations:update', async (_event, id, updates) => {
    const updated = core.installations.update(id, updates)
    await core.installations.save()
    return updated
  })
  handle('installations:delete', async (_event, id) => {
    core.installations.delete(id)
    await core.installations.save()
  })
  handle('installations:select', async (_event, id) => {
    core.installations.select(id)
    await core.installations.save()
  })
  handle('installations:duplicate', async (_event, id, newName) => {
    const dup = core.installations.duplicate(id, newName)
    await core.installations.save()
    return dup
  })
  handle('installations:recent', async (_event, count) => core.installations.getRecentlyPlayed(count))
}

function registerJavaHandlers(core: LauncherCore): void {
  handle('java:detect', async () => core.javaDetector.detect())
  handle('java:validate', async (_event, javaPath) => core.javaDetector.validateJava(javaPath))
  handle('java:getVersion', async (_event, javaPath) => core.javaDetector.getJavaVersion(javaPath))
  handle('java:getBestRuntime', async (_event, requiredMajor) => core.javaRuntimes.getBestRuntime(requiredMajor))
  handle('java:getAvailableRuntimes', async () => core.javaRuntimes.getAvailableRuntimes())
  handle('java:getDownloadedRuntimes', async () => core.javaRuntimes.getDownloadedRuntimes())
  handle('java:isRuntimeDownloaded', async (_event, id) => core.javaRuntimes.isRuntimeDownloaded(id))
  handle('java:removeRuntime', async (_event, id) => core.javaRuntimes.removeRuntime(id))
}

function registerDownloadHandlers(core: LauncherCore): void {
  handle('downloads:createQueue', async (_event, id) => {
    core.downloads.createQueue(id)
  })
  handle('downloads:addTask', async (_event, queueId, taskConfig) => {
    const task = await core.downloads.addTask(queueId, taskConfig)
    return task.toJSON()
  })
  handle('downloads:addTasks', async (_event, queueId, tasks) => {
    const created = await core.downloads.addTasks(queueId, tasks)
    return created.map(t => t.toJSON())
  })
  handle('downloads:start', async (_event, queueId) => {
    core.downloads.startQueue(queueId)
  })
  handle('downloads:pause', async (_event, queueId) => {
    core.downloads.pauseQueue(queueId)
  })
  handle('downloads:resume', async (_event, queueId) => {
    core.downloads.resumeQueue(queueId)
  })
  handle('downloads:cancel', async (_event, queueId) => {
    core.downloads.cancelQueue(queueId)
  })
  handle('downloads:status', async (_event, queueId) => {
    return core.downloads.getQueueStatus(queueId)
  })
}

function registerNotificationHandlers(core: LauncherCore): void {
  handle('notifications:getAll', async () => core.notifications.getAll())
  handle('notifications:dismiss', async (_event, id) => core.notifications.dismiss(id))
  handle('notifications:dismissAll', async () => core.notifications.dismissAll())
  handle('notifications:info', async (_event, title, message, timeout, action) => {
    return core.notifications.info(title, message, timeout, action)
  })
  handle('notifications:success', async (_event, title, message, timeout, action) => {
    return core.notifications.success(title, message, timeout, action)
  })
  handle('notifications:warning', async (_event, title, message, timeout, action) => {
    return core.notifications.warning(title, message, timeout, action)
  })
  handle('notifications:error', async (_event, title, message, timeout, action) => {
    return core.notifications.error(title, message, timeout, action)
  })
}

function registerLogHandlers(core: LauncherCore): void {
  handle('logs:getRecent', async (_event, count) => core.logger.getRecentLogs(count))
  handle('logs:getAll', async () => core.logger.getAllLogs())
  handle('logs:clear', async () => core.logger.clearLogs())
}

function registerDirectoryHandlers(core: LauncherCore): void {
  handle('directories:getBaseDir', async () => core.directories.getBaseDir())
  handle('directories:getGameDir', async () => core.directories.getGameDir())
  handle('directories:getVersionsDir', async () => core.directories.getVersionsDir())
  handle('directories:getLogsDir', async () => core.directories.getLogsDir())
  handle('directories:getRuntimesDir', async () => core.directories.getRuntimesDir())
  handle('directories:getDownloadsDir', async () => core.directories.getDownloadsDir())
  handle('directories:pathExists', async (_event, dirPath) => core.directories.pathExists(dirPath))
  handle('directories:ensureDir', async (_event, dirPath) => core.directories.ensureDir(dirPath))
}

function registerFileVerificationHandlers(core: LauncherCore): void {
  handle('files:verify', async (_event, filePath, sha1) => {
    return core.fileVerifier.verifyFile(filePath, sha1)
  })
  handle('files:computeSha1', async (_event, filePath) => {
    return core.fileVerifier.computeSha1(filePath)
  })
  handle('files:verifyIntegrity', async (_event, filePath, expectedSize, expectedSha1) => {
    return core.fileVerifier.verifyIntegrity(filePath, expectedSize, expectedSha1)
  })
}

function registerGeneralHandlers(core: LauncherCore): void {
  handle('core:isInitialized', async () => core.isInitialized())
  handle('core:getVersion', async () => ({
    version: '1.0.0',
    electron: process.versions.electron,
    node: process.versions.node,
    chrome: process.versions.chrome,
    platform: process.platform,
    arch: process.arch
  }))
}

function registerMinecraftHandlers(core: LauncherCore): void {
  handle('minecraft:fetchManifest', async () => core.manifest.fetchManifest())
  handle('minecraft:getManifest', async () => core.manifest.getManifest())
  handle('minecraft:getVersions', async (_event, type) => core.manifest.getVersions(type))
  handle('minecraft:getLatestRelease', async () => core.manifest.getLatestRelease())
  handle('minecraft:getLatestSnapshot', async () => core.manifest.getLatestSnapshot())
  handle('minecraft:searchVersions', async (_event, query, limit) => core.manifest.searchVersions(query, limit))
  handle('minecraft:getVersionSummary', async () => core.manifest.getVersionSummary())

  handle('minecraft:fetchVersionJson', async (_event, versionId, force) =>
    core.manifest.fetchVersionJson(versionId, force))

  handle('minecraft:downloadClientJar', async (_event, versionId) => {
    const vj = await core.manifest.fetchVersionJson(versionId)
    return core.manifest.downloadClientJar(versionId, vj)
  })

  handle('minecraft:installVersion', async (_event, versionId, options) =>
    core.installer.install(versionId, options))

  handle('minecraft:verifyInstallation', async (_event, versionId) =>
    core.installer.verifyInstallation(versionId))

  handle('minecraft:repairInstallation', async (_event, versionId, options) =>
    core.installer.repairInstallation(versionId, options))

  handle('minecraft:cancelInstall', async () => core.installer.cancel())

  handle('minecraft:downloadAssetIndex', async (_event, assetRef) =>
    core.assets.downloadAssetIndex(assetRef))

  handle('minecraft:downloadAssets', async (_event, assetIndex, concurrency, onProgress) =>
    core.assets.downloadAssets(assetIndex, concurrency))

  handle('minecraft:verifyAssets', async (_event, assetIndex) =>
    core.assets.verifyAssets(assetIndex))

  handle('minecraft:resolveLibraries', async (_event, libraries, versionId) =>
    core.libraries.resolveLibraries(libraries, versionId))

  handle('minecraft:downloadLibraries', async (_event, libraries, versionId, concurrency) =>
    core.libraries.downloadLibraries(libraries, versionId, concurrency))
}

function registerLaunchHandlers(core: LauncherCore): void {
  handle('launch:launch', async (_event, profile, auth, options) =>
    core.launchEngine.launch(profile, auth, options))

  handle('launch:launchSimple', async (_event, versionId, auth, memory, resolution) =>
    core.launchEngine.launchWithDefaults(versionId, auth, memory, resolution))

  handle('launch:stop', async () => core.launchEngine.stop())

  handle('launch:isRunning', async () => core.launchEngine.isRunning())

  handle('launch:getOutput', async (_event, lines) =>
    core.launchEngine.getRecentOutput(lines))

  handle('launch:getFullOutput', async () => core.launchEngine.getFullOutput())

  handle('launch:getUptime', async () => core.launchEngine.getUptime())

  handle('launch:extractNatives', async (_event, libraries, versionId) =>
    core.nativeExtractor.extract(libraries, versionId))

  handle('launch:getVersionType', async (_event, versionId) => {
    const { getVersionType } = await import('../core/launch')
    return getVersionType(versionId)
  })
}

function registerAuthHandlers(core: LauncherCore): void {
  handle('auth:getAccounts', async () => core.auth.getAccounts())
  handle('auth:getActiveAccount', async () => core.auth.getActiveAccount())
  handle('auth:startMicrosoftAuth', async () => core.auth.startMicrosoftAuth())
  handle('auth:completeMicrosoftAuth', async (_event, deviceCode) => core.auth.completeMicrosoftAuth(deviceCode))
  handle('auth:cancelMicrosoftAuth', async () => core.auth.cancelMicrosoftAuth())
  handle('auth:createOfflineProfile', async (_event, username) => core.auth.createOfflineProfile(username))
  handle('auth:switchAccount', async (_event, uuid) => core.auth.switchAccount(uuid))
  handle('auth:removeAccount', async (_event, uuid) => core.auth.removeAccount(uuid))
  handle('auth:refreshToken', async () => core.auth.refreshActiveToken())
  handle('auth:logout', async () => core.auth.logout())
}

function registerModLoaderHandlers(core: LauncherCore): void {
  handle('modloaders:getVersions', async (_event, loader, mcVersion) =>
    core.modLoaders.getAvailableVersions(loader, mcVersion))
  handle('modloaders:getLatest', async (_event, loader, mcVersion) =>
    core.modLoaders.getLatestVersion(loader, mcVersion))
  handle('modloaders:install', async (_event, loader, mcVersion, loaderVersion, gameDir) =>
    core.modLoaders.install(loader, mcVersion, loaderVersion, gameDir))
  handle('modloaders:detect', async (_event, gameDir) =>
    core.modLoaders.detectLoaders(gameDir))
}

function registerModrinthHandlers(core: LauncherCore): void {
  handle('modrinth:search', async (_event, options) => core.modrinth.search(options))
  handle('modrinth:getProject', async (_event, projectId) => core.modrinth.getProject(projectId))
  handle('modrinth:getProjects', async (_event, projectIds) => core.modrinth.getProjects(projectIds))
  handle('modrinth:getProjectVersions', async (_event, projectId, gameVersions, loaders) =>
    core.modrinth.getProjectVersions(projectId, gameVersions, loaders))
  handle('modrinth:getVersion', async (_event, versionId) => core.modrinth.getVersion(versionId))
  handle('modrinth:getUser', async (_event, userId) => core.modrinth.getUser(userId))
  handle('modrinth:getGameVersions', async () => core.modrinth.getGameVersions())
  handle('modrinth:getCategories', async () => core.modrinth.getCategories())
  handle('modrinth:getLoaders', async () => core.modrinth.getLoaders())
  handle('modrinth:getFeatured', async () => core.modrinth.getFeaturedMods())
  handle('modrinth:getTrending', async () => core.modrinth.getTrendingMods())
  handle('modrinth:getRecentlyUpdated', async () => core.modrinth.getRecentlyUpdated())
  handle('modrinth:downloadVersion', async (_event, version, dest) =>
    core.modrinth.downloadVersionFile(version, dest))
  handle('modrinth:clearCache', async () => core.modrinth.clearCache())
}

function registerModHandlers(core: LauncherCore): void {
  handle('mods:getAll', async () => core.mods.getMods())
  handle('mods:get', async (_event, id) => core.mods.getMod(id))
  handle('mods:scan', async () => core.mods.scanMods())
  handle('mods:install', async (_event, url, filename, modrinthId, versionId) =>
    core.mods.installMod(url, filename, modrinthId, versionId))
  handle('mods:remove', async (_event, modId) => core.mods.removeMod(modId))
  handle('mods:removeMultiple', async (_event, modIds) => core.mods.removeMods(modIds))
  handle('mods:toggle', async (_event, modId, enabled) => core.mods.toggleMod(modId, enabled))
  handle('mods:bulkToggle', async (_event, enabled, modIds) => core.mods.bulkToggle(enabled, modIds))
  handle('mods:checkUpdates', async () => core.mods.checkForUpdates())
  handle('mods:update', async (_event, modId) => core.mods.updateMod(modId))
  handle('mods:bulkUpdate', async (_event, modIds) => core.mods.bulkUpdate(modIds))
  handle('mods:detectConflicts', async () => core.mods.detectConflicts())
  handle('mods:reorder', async (_event, modIds) => core.mods.reorderMods(modIds))
}

function registerModpackHandlers(core: LauncherCore): void {
  handle('modpacks:import', async (_event, mrpackPath, gameDir) =>
    core.modpacks.importMrpack(mrpackPath, gameDir))
  handle('modpacks:export', async (_event, gameDir, name, version, outputPath) =>
    core.modpacks.exportModpack(gameDir, name, version, outputPath))
}

function registerResourcePackHandlers(core: LauncherCore): void {
  handle('resourcepacks:getAll', async () => core.resourcePacks.getPacks())
  handle('resourcepacks:scan', async () => core.resourcePacks.scanPacks())
  handle('resourcepacks:install', async (_event, sourcePath) =>
    core.resourcePacks.installPack(sourcePath))
  handle('resourcepacks:toggle', async (_event, packId, enabled) =>
    core.resourcePacks.togglePack(packId, enabled))
  handle('resourcepacks:checkUpdates', async () => core.resourcePacks.checkForUpdates())
}

function registerShaderPackHandlers(core: LauncherCore): void {
  handle('shaderpacks:getAll', async () => core.shaderPacks.getPacks())
  handle('shaderpacks:scan', async () => core.shaderPacks.scanPacks())
  handle('shaderpacks:install', async (_event, sourcePath) =>
    core.shaderPacks.installPack(sourcePath))
  handle('shaderpacks:toggle', async (_event, packId, enabled) =>
    core.shaderPacks.togglePack(packId, enabled))
}

function registerWorldHandlers(core: LauncherCore): void {
  handle('worlds:getAll', async () => core.worlds.getWorlds())
  handle('worlds:scan', async () => core.worlds.scanWorlds())
  handle('worlds:create', async (_event, name, seed, gameMode, difficulty) =>
    core.worlds.createWorld(name, seed, gameMode, difficulty))
  handle('worlds:rename', async (_event, worldId, newName) =>
    core.worlds.renameWorld(worldId, newName))
  handle('worlds:delete', async (_event, worldId) => core.worlds.deleteWorld(worldId))
  handle('worlds:duplicate', async (_event, worldId, newName) =>
    core.worlds.duplicateWorld(worldId, newName))
  handle('worlds:backup', async (_event, worldId, name) =>
    core.worlds.backupWorld(worldId, name))
  handle('worlds:restore', async (_event, backupId) => core.worlds.restoreBackup(backupId))
  handle('worlds:export', async (_event, worldId, outputPath) =>
    core.worlds.exportWorld(worldId, outputPath))
  handle('worlds:import', async (_event, sourcePath) =>
    core.worlds.importWorld(sourcePath))
  handle('worlds:getBackups', async (_event, worldId) =>
    core.worlds.getBackups(worldId))
}

function registerDiscordHandlers(core: LauncherCore): void {
  handle('discord:connect', async () => core.discord.connect())
  handle('discord:disconnect', async () => core.discord.disconnect())
  handle('discord:setActivity', async (_event, activity) =>
    core.discord.setActivity(activity))
  handle('discord:clearActivity', async () => core.discord.clearActivity())
  handle('discord:isConnected', async () => core.discord.isConnected())
  handle('discord:setLauncherActivity', async () => core.discord.setLauncherActivity())
  handle('discord:setPlayingActivity', async (_event, mcVersion, installation, modLoader) =>
    core.discord.setPlayingActivity(mcVersion, installation, modLoader))
}

function registerThemeHandlers(core: LauncherCore): void {
  handle('themes:getCurrent', async () => core.themes.getCurrentTheme())
  handle('themes:set', async (_event, themeId) => core.themes.setTheme(themeId))
  handle('themes:update', async (_event, overrides) => core.themes.updateTheme(overrides))
  handle('themes:toggleDarkMode', async () => core.themes.toggleDarkMode())
  handle('themes:getInstalled', async () => core.themes.getInstalledThemes())
  handle('themes:install', async (_event, themePath) => core.themes.installTheme(themePath))
  handle('themes:remove', async (_event, themeId) => core.themes.removeTheme(themeId))
  handle('themes:export', async (_event, themeId, outputPath) =>
    core.themes.exportTheme(themeId, outputPath))
  handle('themes:reset', async () => core.themes.resetToDefault())
}

function registerUpdateHandlers(core: LauncherCore): void {
  handle('updater:check', async () => core.updater.checkForUpdates())
  handle('updater:download', async () => core.updater.downloadUpdate())
  handle('updater:install', async (_event, installerPath) =>
    core.updater.installUpdate(installerPath))
  handle('updater:rollback', async () => core.updater.rollback())
  handle('updater:getInfo', async () => core.updater.getUpdateInfo())
  handle('updater:getCurrentVersion', async () => core.updater.getCurrentVersion())
  handle('updater:hasUpdate', async () => core.updater.hasUpdate())
}

function handle(channel: string, handler: IpcHandler): void {
  ipcMain.handle(channel, async (event, ...args) => {
    try {
      return { success: true, data: await handler(event, ...args) }
    } catch (error: any) {
      return {
        success: false,
        error: {
          code: error.code || 'UNKNOWN',
          message: error.message,
          details: error.details || {}
        }
      }
    }
  })
}
