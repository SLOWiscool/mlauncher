import * as path from 'path'
import * as os from 'os'
import { useLegacyArgs, isLegacyVersion } from './types'
import type { LaunchOptions, AuthData } from './types'

export class GameArguments {
  generate(options: LaunchOptions): string[] {
    if (useLegacyArgs(options.versionJson)) {
      return this.generateLegacy(options)
    }

    return this.generateModern(options)
  }

  private generateModern(options: LaunchOptions): string[] {
    const args: string[] = []
    const { auth, profile, versionJson, demo } = options
    const versionId = profile.versionId

    const push = (key: string, value: string) => {
      args.push(key, value)
    }

    push('--username', auth.username)
    push('--version', versionId)
    push('--gameDir', options.gameDir)
    push('--assetsDir', path.join(options.minecraftDir, 'assets'))
    push('--assetIndex', versionJson.assetIndex?.id || versionId)
    push('--uuid', auth.uuid)
    push('--accessToken', auth.accessToken)
    push('--clientId', auth.clientId || 'mlauncher')
    push('--xuid', auth.xuid || '')
    push('--userType', auth.userType === 'msa' ? 'msa' : 'mojang')
    push('--versionType', versionJson.type || 'release')

    if (profile.resolution?.width && profile.resolution?.height) {
      push('--width', String(profile.resolution.width))
      push('--height', String(profile.resolution.height))
    }

    if (options.server) {
      push('--server', options.server.host)
      push('--port', String(options.server.port))
    }

    // Quick play / demo
    if (demo) {
      push('--demo', 'true')
    }

    args.push(...options.customGameArgs)

    return args
  }

  private generateLegacy(options: LaunchOptions): string[] {
    const template = options.versionJson.minecraftArguments || ''
    const args = this.replacePlaceholders(template, options)
    return this.splitArgs(args)
  }

  private replacePlaceholders(template: string, options: LaunchOptions): string {
    const { auth, profile, versionJson, gameDir, demo } = options
    const versionId = profile.versionId
    const assetDir = path.join(options.minecraftDir, 'assets')

    let result = template
      .replace('${auth_player_name}', auth.username)
      .replace('${auth_session}', `token:${auth.accessToken}:${auth.uuid}`)
      .replace('${auth_access_token}', auth.accessToken)
      .replace('${auth_uuid}', auth.uuid)
      .replace('${version_name}', versionId)
      .replace('${game_directory}', gameDir)
      .replace('${game_assets}', assetDir)
      .replace('${assets_root}', assetDir)
      .replace('${assets_index_name}', versionJson.assetIndex?.id || versionId)
      .replace('${user_properties}', '{}')
      .replace('${user_type}', auth.userType === 'msa' ? 'msa' : 'legacy')
      .replace('${natives_directory}', this.getNativesDir(options))
      .replace('${launcher_name}', 'mlauncher')
      .replace('${launcher_version}', '1.0.0')
      .replace('${classpath}', '')
      .replace('${library_directory}', path.join(options.minecraftDir, 'libraries'))
      .replace('${auth_session}', `token:${auth.accessToken}:${auth.uuid}`)

    if (demo) {
      result += ' --demo'
    }

    if (options.server) {
      result += ` --server ${options.server.host} --port ${options.server.port}`
    }

    if (profile.resolution) {
      result += ` --width ${profile.resolution.width} --height ${profile.resolution.height}`
    }

    return result
  }

  private getNativesDir(options: LaunchOptions): string {
    return path.join(options.launcherDir, 'versions', options.profile.versionId, `${options.profile.versionId}-natives`)
  }

  private splitArgs(args: string): string[] {
    const result: string[] = []
    let current = ''
    let inQuote = false

    for (let i = 0; i < args.length; i++) {
      const char = args[i]

      if (char === '"' || char === "'") {
        inQuote = !inQuote
        continue
      }

      if (char === ' ' && !inQuote) {
        if (current.length > 0) {
          result.push(current)
          current = ''
        }
        continue
      }

      current += char
    }

    if (current.length > 0) {
      result.push(current)
    }

    return result.map(arg => arg.replace(/\\n/g, '\n'))
  }
}
