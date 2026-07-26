export interface LaunchProfile {
  id: string
  name: string
  versionId: string
  javaArgs: string[]
  minMemory: number
  maxMemory: number
  resolution: { width: number; height: number }
  gameDir: string | null
  modLoader: { type: string; version: string } | null
}

export interface LaunchOptions {
  profile: LaunchProfile
  javaPath: string
  javaVersion: { major: number }
  launcherDir: string
  minecraftDir: string
  gameDir: string
  versionJson: any
  auth: AuthData
  demo: boolean
  customJvmArgs: string[]
  customGameArgs: string[]
  server?: { host: string; port: number }
}

export interface AuthData {
  username: string
  uuid: string
  accessToken: string
  userType: 'msa' | 'mojang' | 'legacy'
  xuid?: string
  clientId?: string
}

export interface LaunchResult {
  success: boolean
  processId: number | null
  javaPath: string
  mainClass: string
  jvmArgs: string[]
  gameArgs: string[]
  classpath: string[]
  nativesDir: string
  workDir: string
  error?: string
}

export interface ProcessEvent {
  type: 'stdout' | 'stderr' | 'process_exit' | 'crash' | 'launch' | 'error'
  data: string
  timestamp: string
  exitCode?: number
}

export interface CrashReport {
  timestamp: string
  exitCode: number
  errorLog: string[]
  javaVersion: string
  maxMemory: number
  osInfo: string
}

export type VersionType = 'release' | 'snapshot' | 'old_beta' | 'old_alpha'

export const OLD_ALPHA_VERSIONS = ['rd-132211', 'rd-132328', 'rd-20090515', 'rd-160052']
export const OLD_BETA_MINIMUM = 'b1.0'

export function getVersionType(versionId: string): VersionType {
  const id = versionId.toLowerCase()
  if (id.startsWith('rd-') || id.startsWith('c0.') || id.startsWith('a0.')) return 'old_alpha'
  if (id.startsWith('a') || id.startsWith('inf')) return 'old_alpha'
  if (id.startsWith('b') || id.startsWith('beta')) return 'old_beta'
  if (id.includes('w')) return 'snapshot'
  return 'release'
}

export function isLegacyVersion(versionId: string): boolean {
  const type = getVersionType(versionId)
  return type === 'old_alpha' || type === 'old_beta'
}

export function useLegacyArgs(versionJson: any): boolean {
  return !!versionJson.minecraftArguments
}

export function getMainClass(versionJson: any): string {
  if (versionJson.mainClass) return versionJson.mainClass

  if (versionJson.inheritsFrom) {
    // Main class should be resolved from parent, but fallback
  }

  // Fallbacks for very old versions
  return 'net.minecraft.client.Minecraft'
}

export function getAppletClass(versionJson: any): string | null {
  // Some very old versions use applet class
  return null
}
