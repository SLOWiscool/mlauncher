import { EventEmitter } from 'events'
import { Logger } from '../logging/Logger'

interface DiscordRPCPayload {
  cmd: string
  args?: Record<string, any>
  nonce?: string
  evt?: string
}

export class DiscordRPC extends EventEmitter {
  private logger: Logger
  private clientId: string
  private ws: WebSocket | null = null
  private connected = false
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null
  private activityTimeout: ReturnType<typeof NodeJS.Timeout> | null = null
  private currentActivity: Record<string, any> | null = null
  private pid: number

  constructor(logger: Logger, clientId: string = '1234567890123456789') {
    super()
    this.logger = logger
    this.clientId = clientId
    this.pid = process.pid
  }

  async connect(): Promise<boolean> {
    if (this.connected) return true

    try {
      const ipcPath = await this.getIPCPath()
      if (!ipcPath) {
        this.logger.info('DiscordRPC', 'Discord not detected')
        return false
      }

      // Use IPC client for Discord
      this.ws = new WebSocket(ipcPath)

      this.ws.onopen = () => {
        this.connected = true
        this.handshake()
        this.logger.info('DiscordRPC', 'Connected to Discord')
        this.emit('connected')
      }

      this.ws.onmessage = (event) => {
        this.handleMessage(event.data)
      }

      this.ws.onclose = () => {
        this.connected = false
        this.logger.info('DiscordRPC', 'Disconnected from Discord')
        this.scheduleReconnect()
        this.emit('disconnected')
      }

      this.ws.onerror = () => {
        this.connected = false
        this.logger.info('DiscordRPC', 'Discord connection failed')
      }

      return true
    } catch (error) {
      this.logger.info('DiscordRPC', `Discord unavailable: ${(error as Error).message}`)
      return false
    }
  }

  async setActivity(activity: {
    details?: string
    state?: string
    startTimestamp?: number
    endTimestamp?: number
    largeImageKey?: string
    largeImageText?: string
    smallImageKey?: string
    smallImageText?: string
    partyId?: string
    partySize?: number
    partyMax?: number
    joinSecret?: string
    spectateSecret?: string
    matchSecret?: string
    instance?: boolean
    buttons?: Array<{ label: string; url: string }>
  }): Promise<void> {
    this.currentActivity = activity

    if (!this.connected) return

    this.send({
      cmd: 'SET_ACTIVITY',
      args: {
        pid: this.pid,
        activity: {
          ...activity,
          timestamps: activity.startTimestamp
            ? { start: activity.startTimestamp, end: activity.endTimestamp }
            : undefined,
          assets: {
            large_image: activity.largeImageKey || 'minecraft',
            large_text: activity.largeImageText || 'Minecraft',
            small_image: activity.smallImageKey || 'mlauncher',
            small_text: activity.smallImageText || 'MLauncher'
          }
        }
      }
    })

    // Reset timeout
    if (this.activityTimeout) clearTimeout(this.activityTimeout)
    this.activityTimeout = setTimeout(() => {
      if (this.connected && this.currentActivity) {
        this.setActivity(this.currentActivity)
      }
    }, 15000)
  }

  async clearActivity(): Promise<void> {
    this.currentActivity = null

    if (!this.connected) return

    this.send({
      cmd: 'SET_ACTIVITY',
      args: {
        pid: this.pid,
        activity: null
      }
    })
  }

  async setLauncherActivity(): Promise<void> {
    await this.setActivity({
      details: 'Browsing launcher',
      state: 'MLauncher',
      startTimestamp: Date.now(),
      largeImageKey: 'mlauncher_logo',
      largeImageText: 'MLauncher',
      smallImageKey: 'minecraft',
      smallImageText: 'Minecraft'
    })
  }

  async setPlayingActivity(
    minecraftVersion: string,
    installationName: string,
    modLoader?: string
  ): Promise<void> {
    const state = modLoader
      ? `${minecraftVersion} - ${modLoader}`
      : minecraftVersion

    await this.setActivity({
      details: `Playing ${installationName}`,
      state,
      startTimestamp: Date.now(),
      largeImageKey: 'minecraft',
      largeImageText: `Minecraft ${minecraftVersion}`,
      smallImageKey: 'mlauncher',
      smallImageText: 'MLauncher'
    })
  }

  disconnect(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
    if (this.activityTimeout) {
      clearTimeout(this.activityTimeout)
      this.activityTimeout = null
    }
    if (this.ws) {
      this.ws.close()
      this.ws = null
    }
    this.connected = false
  }

  isConnected(): boolean {
    return this.connected
  }

  private async getIPCPath(): Promise<string | null> {
    try {
      if (process.platform === 'win32') {
        // Check if Discord is running by looking for pipe
        const { execSync } = await import('child_process')
        execSync('tasklist /FI "IMAGENAME eq Discord.exe" 2>nul | findstr /I Discord', { timeout: 2000 })
        return 'ws://localhost:6463'
      }

      // Unix - check Discord socket
      const socketPath = `${process.env.XDG_RUNTIME_DIR}/discord-ipc-0`
      const fs = await import('fs')
      if (fs.existsSync(socketPath)) {
        return `ws+unix://${socketPath}`
      }

      return null
    } catch {
      return null
    }
  }

  private handshake(): void {
    if (!this.ws) return

    // Send Opcode 0 Handshake
    const data = JSON.stringify({
      v: 1,
      client_id: this.clientId
    })

    const header = Buffer.alloc(8)
    header.writeUInt32LE(0, 0) // Opcode 0 - Handshake
    header.writeUInt32LE(data.length, 4)

    this.ws.send(Buffer.concat([header, Buffer.from(data)]))
  }

  private send(payload: DiscordRPCPayload): void {
    if (!this.ws || !this.connected) return

    payload.nonce = this.generateNonce()

    const data = JSON.stringify(payload)
    const header = Buffer.alloc(8)
    header.writeUInt32LE(1, 0) // Opcode 1 - Frame
    header.writeUInt32LE(data.length, 4)

    this.ws.send(Buffer.concat([header, Buffer.from(data)]))
  }

  private handleMessage(data: any): void {
    try {
      const header = data.slice(0, 8)
      const opcode = header.readUInt32LE(0)
      const length = header.readUInt32LE(4)
      const payload = JSON.parse(data.slice(8, 8 + length).toString())

      if (payload.cmd === 'DISPATCH' && payload.evt === 'ACTIVITY_JOIN') {
        this.emit('activity:join', payload.args)
      } else if (payload.cmd === 'DISPATCH' && payload.evt === 'ACTIVITY_SPECTATE') {
        this.emit('activity:spectate', payload.args)
      } else if (payload.cmd === 'DISPATCH' && payload.evt === 'ACTIVITY_JOIN_REQUEST') {
        this.emit('activity:join_request', payload.args)
      }
    } catch {
      // Invalid message
    }
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer) return

    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null
      this.connect()
    }, 30000) // Retry every 30 seconds
  }

  private generateNonce(): string {
    return Math.random().toString(36).substring(2, 15)
  }
}
