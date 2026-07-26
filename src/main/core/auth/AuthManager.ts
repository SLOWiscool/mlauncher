import { EventEmitter } from 'events'
import type { MinecraftAccount, MicrosoftAuthResult } from './types'
import { MicrosoftAuthService } from './MicrosoftAuthService'
import { OfflineAuthService } from './OfflineAuthService'
import { TokenStorage } from './TokenStorage'
import { Logger } from '../logging/Logger'

export class AuthManager extends EventEmitter {
  private microsoftAuth: MicrosoftAuthService
  private offlineAuth: OfflineAuthService
  private tokenStorage: TokenStorage
  private logger: Logger
  private activeAccount: MinecraftAccount | null = null

  constructor(storageDir: string, logger: Logger) {
    super()
    this.tokenStorage = new TokenStorage(storageDir)
    this.microsoftAuth = new MicrosoftAuthService(logger)
    this.offlineAuth = new OfflineAuthService()
    this.logger = logger

    this.setupForwarding()
  }

  async initialize(): Promise<void> {
    const accounts = await this.tokenStorage.load()
    const active = accounts.find(a => a.lastUsed === Math.max(...accounts.map(x => x.lastUsed)))
    if (active) {
      this.activeAccount = active
    }
    this.logger.info('Auth', `Loaded ${accounts.length} accounts`)
  }

  async startMicrosoftAuth(): Promise<MicrosoftAuthResult> {
    return this.microsoftAuth.startDeviceCodeAuth()
  }

  setMicrosoftClientId(clientId: string): void {
    this.microsoftAuth.setClientId(clientId)
  }

  isMicrosoftAuthConfigured(): boolean {
    return this.microsoftAuth.isConfigured()
  }

  async completeMicrosoftAuth(deviceCode: string): Promise<MicrosoftAuthResult> {
    const result = await this.microsoftAuth.completeAuth(deviceCode)
    if (result.success && result.account) {
      await this.tokenStorage.addAccount(result.account)
      this.activeAccount = result.account
      this.emit('account:changed', result.account)
    }
    return result
  }

  cancelMicrosoftAuth(): void {
    this.microsoftAuth.cancelAuth()
  }

  async createOfflineProfile(username: string): Promise<MinecraftAccount | null> {
    const validationError = this.offlineAuth.validateUsername(username)
    if (validationError) {
      this.emit('auth:error', validationError)
      return null
    }

    const account = this.offlineAuth.createOfflineProfile(username)
    await this.tokenStorage.addAccount(account)
    this.activeAccount = account
    this.emit('account:changed', account)
    this.logger.info('Auth', `Offline account created: ${username}`)
    return account
  }

  async switchAccount(uuid: string): Promise<MinecraftAccount | null> {
    const account = await this.tokenStorage.getAccount(uuid)
    if (!account) return null

    account.lastUsed = Date.now()
    await this.tokenStorage.updateAccount(uuid, { lastUsed: Date.now() })
    this.activeAccount = account
    this.emit('account:changed', account)
    return account
  }

  async removeAccount(uuid: string): Promise<void> {
    await this.tokenStorage.removeAccount(uuid)
    if (this.activeAccount?.uuid === uuid) {
      const remaining = await this.tokenStorage.getAllAccounts()
      this.activeAccount = remaining[0] || null
    }
    this.emit('account:changed', this.activeAccount)
    this.logger.info('Auth', `Account removed: ${uuid}`)
  }

  async refreshActiveToken(): Promise<boolean> {
    if (!this.activeAccount || this.activeAccount.type !== 'microsoft') return false

    if (this.activeAccount.expiresAt && this.activeAccount.expiresAt > Date.now()) {
      return true
    }

    const refreshed = await this.microsoftAuth.refreshToken(this.activeAccount)
    if (refreshed) {
      await this.tokenStorage.updateAccount(refreshed.uuid, refreshed)
      this.activeAccount = refreshed
      this.emit('account:changed', refreshed)
      return true
    }

    return false
  }

  async getAccounts(): Promise<MinecraftAccount[]> {
    return this.tokenStorage.getAllAccounts()
  }

  getActiveAccount(): MinecraftAccount | null {
    return this.activeAccount
  }

  async logout(): Promise<void> {
    if (this.activeAccount) {
      await this.tokenStorage.removeAccount(this.activeAccount.uuid)
      this.activeAccount = null
      this.emit('account:changed', null)
    }
  }

  private setupForwarding(): void {
    this.microsoftAuth.on('auth:device_code', (data) => this.emit('auth:device_code', data))
    this.microsoftAuth.on('auth:completed', (data) => this.emit('auth:completed', data))
    this.microsoftAuth.on('auth:cancelled', () => this.emit('auth:cancelled'))
    this.microsoftAuth.on('auth:timeout', () => this.emit('auth:timeout'))
    this.microsoftAuth.on('auth:token_received', (token) => this.emit('auth:token_received', token))
  }
}
