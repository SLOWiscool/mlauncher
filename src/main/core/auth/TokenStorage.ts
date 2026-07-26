import * as fs from 'fs/promises'
import * as path from 'path'
import { safeStorage } from 'electron'
import type { MinecraftAccount } from './types'

export class TokenStorage {
  private filePath: string

  constructor(storageDir: string) {
    this.filePath = path.join(storageDir, 'accounts.json')
  }

  async load(): Promise<MinecraftAccount[]> {
    try {
      const data = await fs.readFile(this.filePath, 'utf-8')
      const parsed = JSON.parse(data)
      if (parsed.version === 2 && parsed.encrypted && parsed.payload) {
        return JSON.parse(safeStorage.decryptString(Buffer.from(parsed.payload, 'base64')))
      }
      if (parsed.version === 2 && Array.isArray(parsed.accounts)) {
        return parsed.accounts
      }
      // v1 used a random, non-persisted key and cannot be recovered after restart.
      return []
    } catch {
      return []
    }
  }

  async save(accounts: MinecraftAccount[]): Promise<void> {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true })
    const canEncrypt = safeStorage.isEncryptionAvailable()
    const data = canEncrypt
      ? {
          version: 2,
          encrypted: true,
          payload: safeStorage.encryptString(JSON.stringify(accounts)).toString('base64')
        }
      : {
          version: 2,
          encrypted: false,
          accounts
        }
    await fs.writeFile(this.filePath, JSON.stringify(data, null, 2), 'utf-8')
  }

  async addAccount(account: MinecraftAccount): Promise<void> {
    const accounts = await this.load()
    const existing = accounts.findIndex(a => a.uuid === account.uuid)
    if (existing >= 0) {
      accounts[existing] = account
    } else {
      accounts.push(account)
    }
    await this.save(accounts)
  }

  async removeAccount(uuid: string): Promise<void> {
    const accounts = await this.load()
    const filtered = accounts.filter(a => a.uuid !== uuid)
    await this.save(filtered)
  }

  async updateAccount(uuid: string, updates: Partial<MinecraftAccount>): Promise<void> {
    const accounts = await this.load()
    const idx = accounts.findIndex(a => a.uuid === uuid)
    if (idx >= 0) {
      accounts[idx] = { ...accounts[idx], ...updates }
      await this.save(accounts)
    }
  }

  async getAccount(uuid: string): Promise<MinecraftAccount | undefined> {
    const accounts = await this.load()
    return accounts.find(a => a.uuid === uuid)
  }

  async getAllAccounts(): Promise<MinecraftAccount[]> {
    return this.load()
  }

  async clear(): Promise<void> {
    await this.save([])
  }

}
