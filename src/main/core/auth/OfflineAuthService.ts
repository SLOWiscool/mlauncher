import * as crypto from 'crypto'
import type { MinecraftAccount } from './types'

export class OfflineAuthService {
  createOfflineProfile(username: string): MinecraftAccount {
    const uuid = this.generateOfflineUUID(username)

    return {
      id: crypto.randomUUID(),
      username,
      uuid,
      type: 'offline',
      lastUsed: Date.now(),
      createdAt: Date.now()
    }
  }

  validateUsername(username: string): string | null {
    if (!username || username.trim().length === 0) {
      return 'Username is required'
    }
    if (username.length < 3 || username.length > 16) {
      return 'Username must be between 3 and 16 characters'
    }
    if (!/^[a-zA-Z0-9_]+$/.test(username)) {
      return 'Username can only contain letters, numbers, and underscores'
    }
    return null
  }

  private generateOfflineUUID(username: string): string {
    const hash = crypto.createHash('md5').update(`OfflinePlayer:${username}`).digest('hex')
    return `${hash.substring(0, 8)}-${hash.substring(8, 12)}-${hash.substring(12, 16)}-${hash.substring(16, 20)}-${hash.substring(20, 32)}`
  }
}
