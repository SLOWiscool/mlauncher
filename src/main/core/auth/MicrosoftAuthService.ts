import * as crypto from 'crypto'
import { EventEmitter } from 'events'
import type {
  MicrosoftAuthResult, MinecraftAccount, DeviceCodeResponse,
  XboxAuthResponse, MinecraftAuthResponse, MinecraftProfileResponse
} from './types'
import { AUTH_ENDPOINTS, MICROSOFT_CLIENT_ID } from './types'
import { LauncherError, ErrorCodes } from '../errors/LauncherError'
import { Logger } from '../logging/Logger'

export class MicrosoftAuthService extends EventEmitter {
  private logger: Logger
  private pollingInterval: ReturnType<typeof setInterval> | null = null
  private deviceCode: string | null = null

  constructor(logger: Logger) {
    super()
    this.logger = logger
  }

  async startDeviceCodeAuth(): Promise<MicrosoftAuthResult> {
    try {
      const deviceCode = await this.getDeviceCode()
      this.deviceCode = deviceCode.device_code

      this.logger.info('Auth', 'Device code flow started')

      const result: MicrosoftAuthResult = {
        success: false,
        userCode: deviceCode.user_code,
        verificationUri: deviceCode.verification_uri,
        deviceCode: deviceCode.device_code,
        expiresIn: deviceCode.expires_in,
        interval: deviceCode.interval
      }

      this.emit('auth:device_code', result)

      // Start polling
      this.startPolling(deviceCode)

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
      const msToken = await this.pollForToken(deviceCode)
      if (!msToken) {
        return { success: false, error: 'Authentication timed out' }
      }

      // Exchange for Xbox token
      const xboxToken = await this.authenticateXbox(msToken)

      // Get XSTS token
      const xstsData = await this.getXstsToken(xboxToken.Token)

      // Get Minecraft token
      const mcToken = await this.loginMinecraft(xstsData.Token)

      // Get Minecraft profile
      const profile = await this.getMinecraftProfile(mcToken.access_token)

      const account: MinecraftAccount = {
        id: crypto.randomUUID(),
        username: profile.name,
        uuid: profile.id,
        type: 'microsoft',
        accessToken: mcToken.access_token,
        refreshToken: msToken,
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
          client_id: MICROSOFT_CLIENT_ID,
          refresh_token: account.refreshToken,
          grant_type: 'refresh_token',
          redirect_uri: MICROSOFT_REDIRECT_URI
        })
      })

      if (!response.ok) return null

      const data: any = await response.json()
      const msToken = data.access_token

      // Re-auth with Xbox and Minecraft
      const xboxToken = await this.authenticateXbox(msToken)
      const xstsData = await this.getXstsToken(xboxToken.Token)
      const mcToken = await this.loginMinecraft(xstsData.Token)
      const profile = await this.getMinecraftProfile(mcToken.access_token)

      const updated: MinecraftAccount = {
        ...account,
        accessToken: mcToken.access_token,
        refreshToken: msToken,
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
    this.stopPolling()
    this.deviceCode = null
    this.emit('auth:cancelled')
  }

  private async getDeviceCode(): Promise<DeviceCodeResponse> {
    const response = await fetch(AUTH_ENDPOINTS.DEVICE_CODE, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: MICROSOFT_CLIENT_ID,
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

  private startPolling(deviceCode: DeviceCodeResponse): void {
    let attempts = 0
    const maxAttempts = deviceCode.expires_in / deviceCode.interval

    this.pollingInterval = setInterval(async () => {
      attempts++
      if (attempts > maxAttempts) {
        this.stopPolling()
        this.emit('auth:timeout')
        return
      }

      try {
        const response = await fetch(AUTH_ENDPOINTS.TOKEN, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            client_id: MICROSOFT_CLIENT_ID,
            device_code: deviceCode.device_code,
            grant_type: 'urn:ietf:params:oauth:grant-type:device_code'
          })
        })

        if (response.ok) {
          const data = await response.json()
          this.stopPolling()
          this.emit('auth:token_received', data.access_token)
        } else {
          const error = await response.json()
          if (error.error === 'authorization_pending') {
            // Still waiting
          } else if (error.error === 'slow_down') {
            // Increase interval
          } else if (error.error === 'expired_token') {
            this.stopPolling()
            this.emit('auth:timeout')
          }
        }
      } catch {
        // Network error, retry
      }
    }, deviceCode.interval * 1000)
  }

  private stopPolling(): void {
    if (this.pollingInterval) {
      clearInterval(this.pollingInterval)
      this.pollingInterval = null
    }
  }

  private async pollForToken(deviceCode: string, maxAttempts: number = 60): Promise<string | null> {
    for (let i = 0; i < maxAttempts; i++) {
      try {
        const response = await fetch(AUTH_ENDPOINTS.TOKEN, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            client_id: MICROSOFT_CLIENT_ID,
            device_code: deviceCode,
            grant_type: 'urn:ietf:params:oauth:grant-type:device_code'
          })
        })

        if (response.ok) {
          const data = await response.json()
          return data.access_token
        }

        const error = await response.json()
        if (error.error === 'authorization_pending' || error.error === 'slow_down') {
          await this.sleep(error.error === 'slow_down' ? 10000 : 2000)
          continue
        }

        return null
      } catch {
        await this.sleep(2000)
      }
    }
    return null
  }

  private async authenticateXbox(msToken: string): Promise<XboxAuthResponse> {
    const response = await fetch(AUTH_ENDPOINTS.XBOX_AUTH, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        Properties: { AuthMethod: 'RPS', SiteName: 'user.auth.xboxlive.com', RpsTicket: msToken },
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

  private async loginMinecraft(xstsToken: string): Promise<MinecraftAuthResponse> {
    const response = await fetch(AUTH_ENDPOINTS.MINECRAFT_AUTH, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identityToken: `XBL3.0 x=${this.extractUhs(xstsToken)};${xstsToken}` })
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

  private extractUhs(xstsToken: string): string {
    try {
      const parts = xstsToken.split('.')
      const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString())
      return payload.uhs || ''
    } catch {
      return ''
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
}
