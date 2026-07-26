import * as fs from 'fs'
import * as path from 'path'
import { EventEmitter } from 'events'
import type { DownloadTask as DownloadTaskType, DownloadStatus, DownloadType } from '../types'

export class DownloadTask extends EventEmitter {
  public readonly id: string
  public readonly url: string
  public readonly destination: string
  public readonly type: DownloadType
  public readonly label: string
  public readonly sha1?: string
  public readonly retryMax: number

  public status: DownloadStatus = 'queued'
  public size: number = 0
  public downloaded: number = 0
  public speed: number = 0
  public error?: string
  public retryCount: number = 0
  public createdAt: number
  public completedAt?: number

  private writeStream: fs.WriteStream | null = null
  private abortController: AbortController | null = null
  private speedLimit: number = 0
  private speedInterval: ReturnType<typeof setInterval> | null = null
  private lastDownloaded: number = 0
  private startedAt: number = 0

  constructor(
    id: string,
    url: string,
    destination: string,
    type: DownloadType = 'other',
    label: string = '',
    sha1?: string,
    retryMax: number = 3
  ) {
    super()
    this.id = id
    this.url = url
    this.destination = destination
    this.type = type
    this.label = label
    this.sha1 = sha1
    this.retryMax = retryMax
    this.createdAt = Date.now()
  }

  async start(speedLimit: number = 0): Promise<void> {
    if (this.status === 'downloading') return

    this.speedLimit = speedLimit
    this.status = 'downloading'
    this.startedAt = Date.now()
    this.lastDownloaded = 0
    this.error = undefined

    this.abortController = new AbortController()

    this.startSpeedTracking()

    try {
      await this.download()
    } catch (error: any) {
      if (error.name === 'AbortError') {
        this.status = 'paused'
        this.emit('paused', this.toJSON())
      } else {
        this.error = error.message
        this.status = 'error'
        this.emit('error', this.toJSON(), error)
      }
    } finally {
      this.stopSpeedTracking()
    }
  }

  pause(): void {
    if (this.status !== 'downloading') return

    this.abortController?.abort()
    this.status = 'paused'
    this.emit('paused', this.toJSON())
  }

  resume(speedLimit?: number): void {
    if (speedLimit !== undefined) this.speedLimit = speedLimit
    this.start(this.speedLimit)
  }

  cancel(): void {
    this.abortController?.abort()
    this.status = 'cancelled'
    this.cleanup()
    this.emit('cancelled', this.toJSON())
  }

  toJSON(): DownloadTaskType {
    return {
      id: this.id,
      url: this.url,
      destination: this.destination,
      size: this.size,
      downloaded: this.downloaded,
      speed: this.speed,
      status: this.status,
      type: this.type,
      label: this.label,
      sha1: this.sha1,
      error: this.error,
      createdAt: this.createdAt,
      completedAt: this.completedAt,
      retryCount: this.retryCount
    }
  }

  private async download(): Promise<void> {
    const destDir = path.dirname(this.destination)
    await fs.promises.mkdir(destDir, { recursive: true })

    const headers: Record<string, string> = {}

    if (this.downloaded > 0) {
      headers['Range'] = `bytes=${this.downloaded}-`
    }

    const response = await fetch(this.url, {
      signal: this.abortController!.signal,
      headers
    })

    if (!response.ok && response.status !== 206) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`)
    }

    if (this.size === 0) {
      const contentLength = response.headers.get('content-length')
      if (contentLength) {
        this.size = parseInt(contentLength, 10)
      }
    }

    if (!response.body) {
      throw new Error('Response body is null')
    }

    const fileOptions: any = { flags: this.downloaded > 0 ? 'a' : 'w' }
    this.writeStream = fs.createWriteStream(this.destination, fileOptions)

    const reader = response.body.getReader()
    const startTime = Date.now()
    let bytesInWindow = 0
    let windowStart = Date.now()

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      this.downloaded += value.length
      bytesInWindow += value.length

      // Speed limiting
      if (this.speedLimit > 0) {
        const elapsed = Date.now() - windowStart
        const targetBytes = (this.speedLimit * elapsed) / 1000
        if (bytesInWindow > targetBytes) {
          const delay = (bytesInWindow / (this.speedLimit / 1000)) - elapsed
          if (delay > 0) await this.sleep(delay)
        }
      }

      this.writeStream.write(Buffer.from(value))
      this.emit('progress', this.toJSON())
    }

    this.writeStream.end()

    await new Promise<void>((resolve, reject) => {
      this.writeStream!.on('finish', resolve)
      this.writeStream!.on('error', reject)
    })

    this.status = 'completed'
    this.completedAt = Date.now()
    this.emit('completed', this.toJSON())
  }

  private startSpeedTracking(): void {
    this.speedInterval = setInterval(() => {
      const now = Date.now()
      const elapsed = now - this.startedAt
      const downloadedSinceLast = this.downloaded - this.lastDownloaded

      if (elapsed > 0) {
        this.speed = Math.round((downloadedSinceLast) / 1) // bytes per second
      }

      this.lastDownloaded = this.downloaded
      this.emit('speed-update', this.speed)
    }, 1000)
  }

  private stopSpeedTracking(): void {
    if (this.speedInterval) {
      clearInterval(this.speedInterval)
      this.speedInterval = null
    }
  }

  private cleanup(): void {
    this.stopSpeedTracking()
    if (this.writeStream) {
      this.writeStream.close()
      this.writeStream = null
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
}
