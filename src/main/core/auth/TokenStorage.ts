import * as fs from 'fs/promises'
import * as path from 'path'
import * as crypto from 'crypto'
import type { MinecraftAccount } from './types'

export class TokenStorage {
  private filePath: string
  private encryptionKey: Buffer

  constructor(storageDir: string) {
    this.filePath = path.join(storageDir, 'accounts.json')
    this.encryptionKey = this.deriveKey('mlauncher-token-storage-v1')
  }

  async load(): Promise<MinecraftAccount[]> {
    try {
      const data = await fs.readFile(this.filePath, 'utf-8')
      const parsed = JSON.parse(data)
      if (parsed.encrypted) {
        return this.decrypt(parsed)
      }
      return parsed.accounts || []
    } catch {
      return []
    }
  }

  async save(accounts: MinecraftAccount[]): Promise<void> {
    const data = {
      encrypted: true,
      accounts: this.encrypt(accounts),
      version: 1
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

  private encrypt(accounts: MinecraftAccount[]): string {
    const iv = crypto.randomBytes(16)
    const cipher = crypto.createCipheriv('aes-256-gcm', this.encryptionKey, iv)
    const json = JSON.stringify(accounts)
    const encrypted = Buffer.concat([cipher.update(json, 'utf-8'), cipher.final()])
    const tag = cipher.getAuthTag()
    return Buffer.concat([iv, tag, encrypted]).toString('base64')
  }

  private decrypt(data: any): MinecraftAccount[] {
    try {
      const raw = Buffer.from(data.accounts, 'base64')
      const iv = raw.subarray(0, 16)
      const tag = raw.subarray(16, 32)
      const encrypted = raw.subarray(32)
      const decipher = crypto.createDecipheriv('aes-256-gcm', this.encryptionKey, iv)
      decipher.setAuthTag(tag)
      const decrypted = decipher.update(encrypted, undefined, 'utf-8') + decipher.final('utf-8')
      return JSON.parse(decrypted)
    } catch {
      return []
    }
  }

  private deriveKey(seed: string): Buffer {
    return crypto.scryptSync(seed, crypto.randomBytes(16).toString('hex'), 32)
      .subarray(0, 32)
  }
}
