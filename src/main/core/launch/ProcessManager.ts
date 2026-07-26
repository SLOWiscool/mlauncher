import { spawn, ChildProcess } from 'child_process'
import { EventEmitter } from 'events'
import * as path from 'path'
import * as os from 'os'
import type { ProcessEvent, LaunchOptions, LaunchResult, CrashReport } from './types'
import { Logger } from '../logging/Logger'
import { LauncherError, ErrorCodes } from '../errors/LauncherError'

export const EXIT_CODES = {
  SUCCESS: 0,
  CRASH: -1,
  JVM_ERROR: 1,
  OUT_OF_MEMORY: 137,
  KILLED: 143,
  SIGTERM: 15,
  SIGKILL: 9,
  UNKNOWN: -1
}

export class ProcessManager extends EventEmitter {
  private logger: Logger
  private process: ChildProcess | null = null
  private outputBuffer: string[] = []
  private startTime: number = 0
  private maxBufferLines: number = 10000

  constructor(logger: Logger) {
    super()
    this.logger = logger
  }

  async launch(options: LaunchOptions, jvmArgs: string[], gameArgs: string[], nativesDir: string): Promise<LaunchResult> {
    this.outputBuffer = []
    this.startTime = Date.now()

    const classpath = this.buildClasspath(options, nativesDir)
    const javaPath = options.javaPath

    this.logger.info('Launch', `Launching Minecraft ${options.profile.versionId}`)
    this.logger.info('Launch', `Java: ${javaPath}`)
    this.logger.info('Launch', `Max memory: ${options.profile.maxMemory}MB`)
    this.logger.info('Launch', `Game dir: ${options.gameDir}`)

    const allArgs = [...jvmArgs]
    const mainClassIndex = allArgs.indexOf('net.minecraft.client.Minecraft')
    const mainClass = mainClassIndex >= 0 ? allArgs.splice(mainClassIndex, 1)[0] : 'net.minecraft.client.Minecraft'

    const launchArgs = [...allArgs, mainClass, ...gameArgs]

    // Filter out empty classpath
    const cpIndex = launchArgs.indexOf('-cp')
    if (cpIndex >= 0 && launchArgs[cpIndex + 1] === '') {
      launchArgs[cpIndex + 1] = classpath.join(path.delimiter())
    }

    this.emit('launch:command', {
      javaPath,
      args: launchArgs,
      workDir: options.gameDir,
      env: this.buildEnv(options)
    })

    return new Promise((resolve, reject) => {
      try {
        this.process = spawn(javaPath, launchArgs, {
          cwd: options.gameDir,
          env: this.buildEnv(options),
          stdio: ['ignore', 'pipe', 'pipe'],
          windowsHide: false
        })

        const processId = this.process.pid
        this.logger.info('Launch', `Process started: PID ${processId}`)
        this.emit('launch:started', { pid: processId, versionId: options.profile.versionId })

        this.handleOutput(options, processId)
        this.handleExit(options, processId, resolve, reject)

        const result: LaunchResult = {
          success: true,
          processId,
          javaPath,
          mainClass,
          jvmArgs,
          gameArgs,
          classpath,
          nativesDir,
          workDir: options.gameDir
        }

        this.emit('launch:result', result)
        resolve(result)

      } catch (error) {
        this.logger.error('Launch', `Failed to launch process: ${(error as Error).message}`)
        this.emit('launch:error', { error: (error as Error).message })

        reject(new LauncherError(
          ErrorCodes.JAVA_INVALID,
          `Failed to launch Java: ${(error as Error).message}`,
          { javaPath }
        ))
      }
    })
  }

  getProcess(): ChildProcess | null {
    return this.process
  }

  isRunning(): boolean {
    return this.process !== null && !this.process.killed
  }

  async stop(): Promise<void> {
    if (!this.process) return

    this.logger.info('Launch', 'Stopping Minecraft process')

    return new Promise((resolve) => {
      if (!this.process || this.process.killed) {
        resolve()
        return
      }

      const timeout = setTimeout(() => {
        if (this.process && !this.process.killed) {
          this.process.kill('SIGKILL')
          this.logger.warn('Launch', 'Process force killed after timeout')
        }
        resolve()
      }, 5000)

      this.process.on('exit', () => {
        clearTimeout(timeout)
        resolve()
      })

      this.process.kill('SIGTERM')
    })
  }

  getRecentOutput(lines: number = 100): string[] {
    return this.outputBuffer.slice(-lines)
  }

  getFullOutput(): string[] {
    return [...this.outputBuffer]
  }

  getUptime(): number {
    if (!this.startTime) return 0
    return Date.now() - this.startTime
  }

  private handleOutput(options: LaunchOptions, processId: number | null): void {
    if (!this.process) return

    const timestamp = () => new Date().toISOString()

    this.process.stdout?.on('data', (data: Buffer) => {
      const text = data.toString('utf-8')
      const lines = text.split('\n').filter(l => l.length > 0)

      for (const line of lines) {
        this.outputBuffer.push(line)

        if (this.outputBuffer.length > this.maxBufferLines) {
          this.outputBuffer = this.outputBuffer.slice(-this.maxBufferLines)
        }

        const event: ProcessEvent = {
          type: 'stdout',
          data: line,
          timestamp: timestamp()
        }

        this.emit('process:output', event)
        this.detectOutputPatterns(line)
      }
    })

    this.process.stderr?.on('data', (data: Buffer) => {
      const text = data.toString('utf-8')
      const lines = text.split('\n').filter(l => l.length > 0)

      for (const line of lines) {
        this.outputBuffer.push(line)

        const event: ProcessEvent = {
          type: 'stderr',
          data: line,
          timestamp: timestamp()
        }

        this.emit('process:output', event)
        this.detectErrorPatterns(line)
      }
    })
  }

  private handleExit(
    options: LaunchOptions,
    processId: number | null,
    resolve: (value: LaunchResult) => void,
    reject: (reason: any) => void
  ): void {
    if (!this.process) return

    this.process.on('exit', (code, signal) => {
      const actualExitCode = code ?? (signal ? EXIT_CODES.SIGTERM : EXIT_CODES.UNKNOWN)
      const exitCode = signal === 'SIGKILL' ? EXIT_CODES.SIGKILL : actualExitCode

      this.logger.info('Launch', `Process exited: code=${exitCode}, signal=${signal}, uptime=${this.getUptime()}ms`)

      const event: ProcessEvent = {
        type: 'process_exit',
        data: `Process exited with code ${exitCode}${signal ? ` (${signal})` : ''}`,
        timestamp: new Date().toISOString(),
        exitCode
      }

      this.emit('process:output', event)
      this.emit('process:exited', { pid: processId, exitCode, uptime: this.getUptime() })

      // Detect crash
      if (exitCode !== EXIT_CODES.SUCCESS) {
        const crashReport = this.detectCrash(exitCode)
        this.emit('process:crashed', crashReport)
      }

      this.process = null
    })

    this.process.on('error', (error) => {
      this.logger.error('Launch', `Process error: ${error.message}`)

      const event: ProcessEvent = {
        type: 'error',
        data: error.message,
        timestamp: new Date().toISOString()
      }

      this.emit('process:output', event)
      this.process = null
    })
  }

  private detectOutputPatterns(line: string): void {
    const lower = line.toLowerCase()

    if (lower.includes('setting user')) {
      this.emit('game:authenticated', { username: line.split(':')[1]?.trim() })
    }

    if (lower.includes('sound engine started')) {
      this.emit('game:loaded', { time: Date.now() - this.startTime })
    }

    if (lower.includes('opened connection') || lower.includes('logged in')) {
      this.emit('game:connected')
    }
  }

  private detectErrorPatterns(line: string): void {
    const lower = line.toLowerCase()

    if (lower.includes('outofmemory') || lower.includes('out of memory')) {
      this.emit('game:outofmemory')
    }

    if (lower.includes('could not create the java virtual machine')) {
      this.emit('game:jvm_error', { message: line })
    }

    if (lower.includes('unsupported class') || lower.includes('unable to load')) {
      this.emit('game:version_mismatch', { message: line })
    }

    if (lower.includes('exception in thread') || lower.includes('at net.minecraft')) {
      this.emit('game:exception', { message: line })
    }
  }

  private detectCrash(exitCode: number): CrashReport {
    const report: CrashReport = {
      timestamp: new Date().toISOString(),
      exitCode,
      errorLog: this.outputBuffer.slice(-50),
      javaVersion: process.version,
      maxMemory: 0,
      osInfo: `${os.platform()} ${os.release()} (${os.arch()})`
    }

    const oomIndex = this.outputBuffer.findIndex(
      l => l.toLowerCase().includes('outofmemory') || l.toLowerCase().includes('out of memory')
    )

    if (oomIndex >= 0) {
      report.exitCode = EXIT_CODES.OUT_OF_MEMORY
    }

    return report
  }

  private buildClasspath(options: LaunchOptions, nativesDir: string): string[] {
    // Classpath is constructed by JvmArguments which calls the library resolver
    // This is a fallback - the actual classpath comes from JvmArguments
    return []
  }

  private buildEnv(options: LaunchOptions): NodeJS.ProcessEnv {
    return {
      ...process.env,
      APPDATA: process.env.APPDATA,
      HOME: os.homedir()
    }
  }
}


