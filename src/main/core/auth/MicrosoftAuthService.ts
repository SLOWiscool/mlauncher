import * as crypto from 'crypto'
import { EventEmitter } from 'events'
import type {
  MicrosoftAuthResult, MinecraftAccount, DeviceCodeResponse,
  XboxAuthResponse, MinecraftAuthResponse, MinecraftProfileResponse,
  MicrosoftTokenResponse
} from './types'
import { AUTH_ENDPOINTS } from './types'
import { LauncherError, ErrorCodes } from '../errors/LauncherError'
import { Logger } from '../logging/Logger'

export class MicrosoftAuthService extends EventEmitter {
  private logger: Logger
  private deviceCode: string | null = null
  private pollInterval = 5
  private cancelled = false
  private clientId: string

  constructor(logger: Logger, clientId: string = '') {
    super()
    this.logger = logger
    this.clientId = clientId
  }

  setClientId(clientId: string): void {
    this.clientId = clientId.trim()
  }

  isConfigured(): boolean {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(this.clientId) &&
      this.clientId !== '00000000-0000-0000-0000-000000000000'
  }

  async startDeviceCodeAuth(): Promise<MicrosoftAuthResult> {
    try {
      if (!this.isConfigured()) {
        return {
          success: false,
          error: 'Microsoft login needs an Azure application client ID. Add it in Settings first.'
        }
      }

      this.cancelled = false
      const deviceCode = await this.getDeviceCode()
      this.deviceCode = deviceCode.device_code
      this.pollInterval = Math.max(deviceCode.interval, 2)

      this.logger.info('Auth', 'Device code flow started')

      const result: MicrosoftAuthResult = {
        success: true,
        userCode: deviceCode.user_code,
        verificationUri: deviceCode.verification_uri,
        deviceCode: deviceCode.device_code,
        expiresIn: deviceCode.expires_in,
        interval: deviceCode.interval
      }

      this.emit('auth:device_code', result)

      return result
    } catch (error) {
      this.logger.error('Auth', `Device code error: ${(error as Error).message}`)
      return {
        success: false,
        error: `Failed to start authentication: ${(error as Error).message}`
      }
    }
  }

  async completeAuth(deviceCode: string): Promise<MicrosoftAuthResult> {
    try {
      // Poll for token
      const msToken = await this.pollForToken(deviceCode, this.pollInterval)
      if (!msToken) {
        return { success: false, error: this.cancelled ? 'Authentication cancelled' : 'Authentication timed out' }
      }

      // Exchange for Xbox token
      const xboxToken = await this.authenticateXbox(msToken.access_token)

      // Get XSTS token
      const xstsData = await this.getXstsToken(xboxToken.Token)
      const userHash = xstsData.DisplayClaims?.xui?.[0]?.uhs
      if (!userHash) throw new Error('Xbox authentication did not return a user hash')

      // Get Minecraft token
      const mcToken = await this.loginMinecraft(xstsData.Token, userHash)

      await this.assertMinecraftOwnership(mcToken.access_token)

      // Get Minecraft profile
      const profile = await this.getMinecraftProfile(mcToken.access_token)

      const account: MinecraftAccount = {
        id: crypto.randomUUID(),
        username: profile.name,
        uuid: profile.id,
        type: 'microsoft',
        accessToken: mcToken.access_token,
        refreshToken: msToken.refresh_token,
        expiresAt: Date.now() + mcToken.expires_in * 1000,
        skinUrl: profile.skins?.[0]?.url,
        lastUsed: Date.now(),
        createdAt: Date.now()
      }

      this.logger.info('Auth', `Microsoft account authenticated: ${account.username}`)
      this.emit('auth:completed', account)

      return { success: true, account }
    } catch (error) {
      this.logger.error('Auth', `Auth completion error: ${(error as Error).message}`)
      return { success: false, error: (error as Error).message }
    }
  }

  async refreshToken(account: MinecraftAccount): Promise<MinecraftAccount | null> {
    if (!account.refreshToken) return null

    try {
      const response = await fetch(AUTH_ENDPOINTS.TOKEN, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id: this.clientId,
          refresh_token: account.refreshToken,
          grant_type: 'refresh_token',
          scope: 'XboxLive.signin offline_access'
        })
      })

      if (!response.ok) return null

      const data: MicrosoftTokenResponse = await response.json()
      const msToken = data.access_token

      // Re-auth with Xbox and Minecraft
      const xboxToken = await this.authenticateXbox(msToken)
      const xstsData = await this.getXstsToken(xboxToken.Token)
      const userHash = xstsData.DisplayClaims?.xui?.[0]?.uhs
      if (!userHash) throw new Error('Xbox authentication did not return a user hash')
      const mcToken = await this.loginMinecraft(xstsData.Token, userHash)
      await this.assertMinecraftOwnership(mcToken.access_token)
      const profile = await this.getMinecraftProfile(mcToken.access_token)

      const updated: MinecraftAccount = {
        ...account,
        accessToken: mcToken.access_token,
        refreshToken: data.refresh_token || account.refreshToken,
        expiresAt: Date.now() + mcToken.expires_in * 1000,
        lastUsed: Date.now()
      }

      this.logger.info('Auth', `Token refreshed for ${account.username}`)
      return updated
    } catch (error) {
      this.logger.error('Auth', `Token refresh failed: ${(error as Error).message}`)
      return null
    }
  }

  cancelAuth(): void {
    this.cancelled = true
    this.deviceCode = null
    this.emit('auth:cancelled')
  }

  private async getDeviceCode(): Promise<DeviceCodeResponse> {
    const response = await fetch(AUTH_ENDPOINTS.DEVICE_CODE, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: this.clientId,
        scope: 'XboxLive.signin offline_access'
      })
    })

    if (!response.ok) {
      throw new LauncherError(
        ErrorCodes.DOWNLOAD_FAILED,
        `Device code request failed: HTTP ${response.status}`
      )
    }

    return response.json()
  }

  private async pollForToken(
    deviceCode: string,
    intervalSeconds: number,
    maxAttempts: number = 180
  ): Promise<MicrosoftTokenResponse | null> {
    for (let i = 0; i < maxAttempts; i++) {
      if (this.cancelled) return null
      try {
        const response = await fetch(AUTH_ENDPOINTS.TOKEN, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            client_id: this.clientId,
            device_code: deviceCode,
            grant_type: 'urn:ietf:params:oauth:grant-type:device_code'
          })
        })

        if (response.ok) {
          const data: MicrosoftTokenResponse = await response.json()
          this.emit('auth:token_received')
          return data
        }

        const error = await response.json()
        if (error.error === 'authorization_pending' || error.error === 'slow_down') {
          if (error.error === 'slow_down') intervalSeconds += 5
          await this.sleep(intervalSeconds * 1000)
          continue
        }

        return null
      } catch {
        await this.sleep(intervalSeconds * 1000)
      }
    }
    return null
  }

  private async authenticateXbox(msToken: string): Promise<XboxAuthResponse> {
    const response = await fetch(AUTH_ENDPOINTS.XBOX_AUTH, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        Properties: { AuthMethod: 'RPS', SiteName: 'user.auth.xboxlive.com', RpsTicket: `d=${msToken}` },
        RelyingParty: 'http://auth.xboxlive.com',
        TokenType: 'JWT'
      })
    })

    if (!response.ok) throw new Error(`Xbox auth failed: HTTP ${response.status}`)
    return response.json()
  }

  private async getXstsToken(xboxToken: string): Promise<XboxAuthResponse> {
    const response = await fetch(AUTH_ENDPOINTS.XBOX_XSTS, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        Properties: { SandboxId: 'RETAIL', UserTokens: [xboxToken] },
        RelyingParty: 'rp://api.minecraftservices.com/',
        TokenType: 'JWT'
      })
    })

    if (!response.ok) {
      const err = await response.json()
      if (err.XErr === 2148916233) throw new Error('No Xbox account found')
      if (err.XErr === 2148916235) throw new Error('Xbox account is from a country where Minecraft is unavailable')
      if (err.XErr === 2148916238) throw new Error('Child account requires parental consent')
      throw new Error(`XSTS auth failed: HTTP ${response.status}`)
    }
    return response.json()
  }

  private async loginMinecraft(xstsToken: string, userHash: string): Promise<MinecraftAuthResponse> {
    const response = await fetch(AUTH_ENDPOINTS.MINECRAFT_AUTH, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identityToken: `XBL3.0 x=${userHash};${xstsToken}` })
    })

    if (!response.ok) throw new Error(`Minecraft auth failed: HTTP ${response.status}`)
    return response.json()
  }

  private async getMinecraftProfile(accessToken: string): Promise<MinecraftProfileResponse> {
    const response = await fetch(AUTH_ENDPOINTS.MINECRAFT_PROFILE, {
      headers: { 'Authorization': `Bearer ${accessToken}` }
    })

    if (!response.ok) throw new Error(`Profile fetch failed: HTTP ${response.status}`)
    return response.json()
  }

  private async assertMinecraftOwnership(accessToken: string): Promise<void> {
    const response = await fetch(AUTH_ENDPOINTS.MINECRAFT_STORE, {
      headers: { 'Authorization': `Bearer ${accessToken}` }
    })
    if (!response.ok) {
      throw new Error(`Minecraft ownership check failed: HTTP ${response.status}`)
    }
    const data: { items?: Array<{ name: string }> } = await response.json()
    if (!data.items?.length) {
      throw new Error('This Microsoft account does not own Minecraft: Java Edition')
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
}
