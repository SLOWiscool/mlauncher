import * as fs from 'fs/promises'
import { EventEmitter } from 'events'
import type { LogEntry, LogCallback } from '../types'

export class Logger extends EventEmitter {
  private logFile: string
  private maxLines: number
  private buffer: LogEntry[] = []
  private flushedIndex: number = 0
  private writeInterval: ReturnType<typeof setInterval> | null = null
  private entryCounter: number = 0

  constructor(logFile: string, maxLines: number = 10000) {
    super()
    this.logFile = logFile
    this.maxLines = maxLines
  }

  start(): void {
    this.writeInterval = setInterval(() => this.flush(), 5000)
    this.info('Logger', 'Logging service started')
  }

  async stop(): Promise<void> {
    if (this.writeInterval) {
      clearInterval(this.writeInterval)
      this.writeInterval = null
    }
    await this.flush()
  }

  debug(source: string, message: string, data?: Record<string, unknown>): void {
    this.emitEntry('debug', source, message, data)
  }

  info(source: string, message: string, data?: Record<string, unknown>): void {
    this.emitEntry('info', source, message, data)
  }

  warn(source: string, message: string, data?: Record<string, unknown>): void {
    this.emitEntry('warn', source, message, data)
  }

  error(source: string, message: string, data?: Record<string, unknown>): void {
    this.emitEntry('error', source, message, data)
  }

  onLog(callback: LogCallback): () => void {
    this.on('log', callback)
    return () => this.off('log', callback)
  }

  getRecentLogs(count: number = 100): LogEntry[] {
    return this.buffer.slice(-count)
  }

  getAllLogs(): LogEntry[] {
    return [...this.buffer]
  }

  clearLogs(): void {
    this.buffer = []
    this.flushedIndex = 0
    this.emit('logs-cleared')
  }

  private emitEntry(level: LogEntry['level'], source: string, message: string, data?: Record<string, unknown>): void {
    const entry: LogEntry = {
      id: String(++this.entryCounter),
      timestamp: new Date().toISOString(),
      level,
      message,
      source,
      data
    }

    this.buffer.push(entry)

    if (this.buffer.length > this.maxLines) {
      const excess = this.buffer.length - this.maxLines
      this.buffer = this.buffer.slice(excess)
      this.flushedIndex = Math.max(0, this.flushedIndex - excess)
    }

    this.emit('log', entry)
  }

  private async flush(): Promise<void> {
    if (this.flushedIndex >= this.buffer.length) return

    const newEntries = this.buffer.slice(this.flushedIndex)

    if (newEntries.length === 0) return

    const lines = newEntries.map(e => {
      const time = new Date(e.timestamp).toISOString()
      const data = e.data ? ` ${JSON.stringify(e.data)}` : ''
      return `[${time}] [${e.level.toUpperCase()}] [${e.source}] ${e.message}${data}`
    })

    try {
      if (!this.logFile) return
      const path = await import('path')
      await fs.mkdir(path.dirname(this.logFile), { recursive: true })
      await fs.appendFile(this.logFile, lines.join('\n') + '\n', 'utf-8')
      this.flushedIndex = this.buffer.length
    } catch {
      console.error('Failed to write log file')
    }
  }
}
