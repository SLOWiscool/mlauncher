export interface MinecraftAccount {
  id: string
  username: string
  uuid: string
  type: 'microsoft' | 'offline'
  accessToken?: string
  refreshToken?: string
  expiresAt?: number
  skinUrl?: string
  avatarUrl?: string
  lastUsed: number
  createdAt: number
}

export interface MicrosoftAuthResult {
  success: boolean
  account?: MinecraftAccount
  error?: string
  userCode?: string
  verificationUri?: string
  deviceCode?: string
  expiresIn?: number
  interval?: number
}

export interface DeviceCodeResponse {
  device_code: string
  user_code: string
  verification_uri: string
  expires_in: number
  interval: number
}

export interface XboxAuthResponse {
  Token: string
  DisplayClaims: {
    xui: Array<{ uhs: string }>
  }
}

export interface MinecraftAuthResponse {
  access_token: string
  token_type: string
  expires_in: number
}

export interface MinecraftProfileResponse {
  id: string
  name: string
  skins?: Array<{
    id: string
    state: string
    url: string
    variant: string
  }>
  capes?: any[]
}

export const MICROSOFT_CLIENT_ID = '00000000-0000-0000-0000-000000000000'
export const MICROSOFT_REDIRECT_URI = 'https://login.microsoftonline.com/common/oauth2/nativeclient'

export const AUTH_ENDPOINTS = {
  DEVICE_CODE: 'https://login.microsoftonline.com/consumers/oauth2/v2.0/devicecode',
  TOKEN: 'https://login.microsoftonline.com/consumers/oauth2/v2.0/token',
  XBOX_AUTH: 'https://user.auth.xboxlive.com/user/authenticate',
  XBOX_XSTS: 'https://xsts.auth.xboxlive.com/xsts/authorize',
  MINECRAFT_AUTH: 'https://api.minecraftservices.com/authentication/login_with_xbox',
  MINECRAFT_PROFILE: 'https://api.minecraftservices.com/minecraft/profile',
  MINECRAFT_STORE: 'https://api.minecraftservices.com/entitlements/mcstore'
} as const
