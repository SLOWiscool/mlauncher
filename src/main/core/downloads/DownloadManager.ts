import { EventEmitter } from 'events'
import * as path from 'path'
import * as fs from 'fs/promises'
import { DownloadTask } from './DownloadTask'
import type {
  DownloadTask as DownloadTaskType,
  DownloadQueue,
  DownloadType,
  DownloadProgressCallback,
  ProgressCallback
} from '../types'
import { DownloadError, ErrorCodes } from '../errors/LauncherError'
import { FileVerifier } from '../files/FileVerifier'

interface QueueConfig {
  maxConcurrent: number
  speedLimit: number
  retryDelay: number
}

export class DownloadManager extends EventEmitter {
  private queues: Map<string, DownloadQueueState> = new Map()
  private fileVerifier: FileVerifier
  private config: QueueConfig
  private directDownloadId = 0

  constructor(fileVerifier: FileVerifier, config?: Partial<QueueConfig>) {
    super()
    this.fileVerifier = fileVerifier
    this.config = {
      maxConcurrent: 4,
      speedLimit: 0,
      retryDelay: 2000,
      ...config
    }
  }

  createQueue(id: string): DownloadQueueState {
    if (this.queues.has(id)) {
      throw new DownloadError(
        ErrorCodes.ALREADY_EXISTS,
        `Queue '${id}' already exists`,
        '',
        { queueId: id }
      )
    }

    const queue = new DownloadQueueState(id, this.config, this.fileVerifier)
    this.queues.set(id, queue)

    queue.on('task-completed', (task) => this.emit('task-completed', task))
    queue.on('task-progress', (task) => this.emit('task-progress', task))
    queue.on('task-error', (task) => this.emit('task-error', task))
    queue.on('queue-completed', (queueId) => this.emit('queue-completed', queueId))
    queue.on('queue-progress', (progress) => this.emit('queue-progress', progress))

    return queue
  }

  getQueue(id: string): DownloadQueueState | undefined {
    return this.queues.get(id)
  }

  removeQueue(id: string): void {
    const queue = this.queues.get(id)
    if (queue) {
      queue.cancelAll()
      this.queues.delete(id)
    }
  }

  async addTask(queueId: string, taskConfig: {
    url: string
    destination: string
    type?: DownloadType
    label?: string
    sha1?: string
  }): Promise<DownloadTask> {
    const queue = this.queues.get(queueId)
    if (!queue) {
      throw new DownloadError(
        ErrorCodes.NOT_FOUND,
        `Queue '${queueId}' not found`,
        taskConfig.url
      )
    }

    return queue.addTask(taskConfig)
  }

  async addTasks(queueId: string, tasks: Array<{
    url: string
    destination: string
    type?: DownloadType
    label?: string
    sha1?: string
  }>): Promise<DownloadTask[]> {
    const queue = this.queues.get(queueId)
    if (!queue) {
      throw new DownloadError(
        ErrorCodes.NOT_FOUND,
        `Queue '${queueId}' not found`,
        ''
      )
    }

    return queue.addTasks(tasks)
  }

  startQueue(queueId: string): void {
    const queue = this.queues.get(queueId)
    if (queue) queue.start()
  }

  pauseQueue(queueId: string): void {
    const queue = this.queues.get(queueId)
    if (queue) queue.pause()
  }

  resumeQueue(queueId: string): void {
    const queue = this.queues.get(queueId)
    if (queue) queue.resume()
  }

  cancelQueue(queueId: string): void {
    const queue = this.queues.get(queueId)
    if (queue) queue.cancelAll()
  }

  getQueueStatus(queueId: string): DownloadQueue | undefined {
    const queue = this.queues.get(queueId)
    return queue?.getStatus()
  }

  getAllQueues(): Map<string, DownloadQueueState> {
    return new Map(this.queues)
  }

  /**
   * Download one file and resolve only after it has completed successfully.
   * This is the small, safe API used by installers and the updater.
   */
  async download(taskConfig: {
    url: string
    destination: string
    type?: DownloadType
    label?: string
    sha1?: string
  }): Promise<void> {
    const queueId = `direct_${Date.now()}_${++this.directDownloadId}`
    const queue = this.createQueue(queueId)
    await queue.addTask(taskConfig)

    await new Promise<void>((resolve, reject) => {
      queue.once('queue-completed', () => {
        const status = queue.getStatus()
        this.queues.delete(queueId)
        const failed = status.tasks.find(task => task.status === 'error')
        if (failed) {
          reject(new DownloadError(
            ErrorCodes.DOWNLOAD_FAILED,
            failed.error || `Failed to download ${failed.label}`,
            failed.url,
            { destination: failed.destination }
          ))
          return
        }
        resolve()
      })
      queue.start()
    })
  }

  setMaxConcurrent(count: number): void {
    this.config.maxConcurrent = Math.max(1, Math.min(16, count))
  }

  setSpeedLimit(bytesPerSecond: number): void {
    this.config.speedLimit = Math.max(0, bytesPerSecond)
  }
}

class DownloadQueueState extends EventEmitter {
  public readonly id: string
  private tasks: DownloadTask[] = []
  private config: QueueConfig
  private fileVerifier: FileVerifier
  private activeCount: number = 0
  private status: 'idle' | 'running' | 'paused' | 'completed' | 'error' = 'idle'
  private taskIdCounter: number = 0

  constructor(id: string, config: QueueConfig, fileVerifier: FileVerifier) {
    super()
    this.id = id
    this.config = config
    this.fileVerifier = fileVerifier
  }

  async addTask(taskConfig: {
    url: string
    destination: string
    type?: DownloadType
    label?: string
    sha1?: string
  }): Promise<DownloadTask> {
    const id = `${this.id}_${++this.taskIdCounter}`

    const task = new DownloadTask(
      id,
      taskConfig.url,
      taskConfig.destination,
      taskConfig.type || 'other',
      taskConfig.label || path.basename(taskConfig.destination),
      taskConfig.sha1
    )

    // Check if file already exists and is valid
    if (taskConfig.sha1) {
      const result = await this.fileVerifier.verifyFile(taskConfig.destination, taskConfig.sha1)
      if (result.match) {
        task.status = 'completed'
        task.size = await this.getFileSize(taskConfig.destination)
        task.downloaded = task.size
      }
    }

    this.tasks.push(task)
    this.emit('task-added', task.toJSON())

    if (this.status === 'running' && task.status === 'queued') {
      this.processNext()
    }

    return task
  }

  async addTasks(taskConfigs: Array<{
    url: string
    destination: string
    type?: DownloadType
    label?: string
    sha1?: string
  }>): Promise<DownloadTask[]> {
    const tasks: DownloadTask[] = []
    for (const config of taskConfigs) {
      const task = await this.addTask(config)
      tasks.push(task)
    }
    return tasks
  }

  start(): void {
    if (this.status === 'running') return
    this.status = 'running'
    this.processNext()
  }

  pause(): void {
    this.status = 'paused'
    for (const task of this.tasks) {
      if (task.status === 'downloading') {
        task.pause()
      }
    }
  }

  resume(): void {
    if (this.status !== 'paused') return
    this.status = 'running'

    for (const task of this.tasks) {
      if (task.status === 'paused') {
        task.resume(this.config.speedLimit)
      }
    }

    this.processNext()
  }

  cancelAll(): void {
    this.status = 'idle'
    for (const task of this.tasks) {
      if (task.status === 'downloading' || task.status === 'queued' || task.status === 'paused') {
        task.cancel()
      }
    }
  }

  getStatus(): DownloadQueue {
    const totalSize = this.tasks.reduce((sum, t) => sum + t.size, 0)
    const totalDownloaded = this.tasks.reduce((sum, t) => sum + t.downloaded, 0)

    return {
      id: this.id,
      tasks: this.tasks.map(t => t.toJSON()),
      totalSize,
      totalDownloaded,
      overallProgress: totalSize > 0 ? Math.round((totalDownloaded / totalSize) * 100) : 0,
      activeCount: this.activeCount,
      status: this.status
    }
  }

  getTasks(): DownloadTask[] {
    return [...this.tasks]
  }

  getTaskCount(): number {
    return this.tasks.length
  }

  getCompletedCount(): number {
    return this.tasks.filter(t => t.status === 'completed').length
  }

  getErrorCount(): number {
    return this.tasks.filter(t => t.status === 'error').length
  }

  private async processNext(): Promise<void> {
    if (this.status !== 'running') return

    while (this.activeCount < this.config.maxConcurrent) {
      const nextTask = this.tasks.find(
        t => t.status === 'queued' || (t.status === 'error' && t.retryCount < t.retryMax)
      )

      if (!nextTask) break

      this.activeCount++
      this.setupTaskListeners(nextTask)

      if (nextTask.status === 'error') {
        await this.delay(this.config.retryDelay)
      }

      nextTask.retryCount++
      nextTask.start(this.config.speedLimit).catch(() => {})
    }

    this.checkCompletion()
  }

  private setupTaskListeners(task: DownloadTask): void {
    const onProgress = (progressTask: DownloadTaskType) => {
      this.emit('task-progress', progressTask)
    }

    const onCompleted = (completedTask: DownloadTaskType) => {
      this.activeCount--
      this.emit('task-completed', completedTask)
      this.removeTaskListeners(task)
      this.processNext()
    }

    const onError = (erroredTask: DownloadTaskType, error: Error) => {
      this.activeCount--
      this.emit('task-error', erroredTask)
      this.removeTaskListeners(task)

      if (task.retryCount < task.retryMax) {
        this.processNext()
      } else {
        this.checkCompletion()
      }
    }

    const onPaused = () => {
      this.activeCount--
      this.checkCompletion()
    }

    task.on('progress', onProgress)
    task.on('completed', onCompleted)
    task.on('error', onError)
    task.on('paused', onPaused)

    ;(task as any).__listeners = { onProgress, onCompleted, onError, onPaused }
  }

  private removeTaskListeners(task: DownloadTask): void {
    const listeners = (task as any).__listeners
    if (listeners) {
      task.off('progress', listeners.onProgress)
      task.off('completed', listeners.onCompleted)
      task.off('error', listeners.onError)
      task.off('paused', listeners.onPaused)
      delete (task as any).__listeners
    }
  }

  private checkCompletion(): void {
    const allTasks = this.tasks
    const pending = allTasks.filter(
      t => t.status === 'queued' || t.status === 'downloading' || t.status === 'paused' ||
        (t.status === 'error' && t.retryCount < t.retryMax)
    )

    if (pending.length === 0 && this.activeCount === 0) {
      const hasErrors = allTasks.some(t => t.status === 'error')
      this.status = hasErrors ? 'error' : 'completed'
      this.emit('queue-completed', this.id)
      this.emit('queue-progress', this.getStatus())
    } else {
      this.emit('queue-progress', this.getStatus())
    }
  }

  private async getFileSize(filePath: string): Promise<number> {
    try {
      const stat = await fs.stat(filePath)
      return stat.size
    } catch {
      return 0
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
}

export { DownloadQueueState }
