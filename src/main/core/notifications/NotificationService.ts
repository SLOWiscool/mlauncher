import { EventEmitter } from 'events'
import type { Notification, NotificationCallback } from '../types'

export class NotificationService extends EventEmitter {
  private notifications: Notification[] = []
  private maxNotifications: number = 50
  private idCounter: number = 0

  info(title: string, message: string, timeout: number = 5000, action?: Notification['action']): string {
    return this.emitNotification('info', title, message, timeout, action)
  }

  success(title: string, message: string, timeout: number = 5000, action?: Notification['action']): string {
    return this.emitNotification('success', title, message, timeout, action)
  }

  warning(title: string, message: string, timeout: number = 8000, action?: Notification['action']): string {
    return this.emitNotification('warning', title, message, timeout, action)
  }

  error(title: string, message: string, timeout: number = 10000, action?: Notification['action']): string {
    return this.emitNotification('error', title, message, timeout, action)
  }

  dismiss(id: string): void {
    this.notifications = this.notifications.filter(n => n.id !== id)
    this.emit('notification:dismissed', id)
  }

  dismissAll(): void {
    this.notifications = []
    this.emit('notification:dismissed-all')
  }

  getAll(): Notification[] {
    return [...this.notifications]
  }

  getActive(): Notification[] {
    return this.notifications.filter(n => {
      return Date.now() - new Date(n.timestamp).getTime() < n.timeout
    })
  }

  onNotification(callback: NotificationCallback): () => void {
    this.on('notification', callback)
    return () => this.off('notification', callback)
  }

  private emitNotification(
    type: Notification['type'],
    title: string,
    message: string,
    timeout: number,
    action?: Notification['action']
  ): string {
    const id = `notif_${++this.idCounter}`
    const notification: Notification = {
      id,
      type,
      title,
      message,
      timestamp: new Date().toISOString(),
      timeout,
      ...(action ? { action } : {})
    }

    this.notifications.push(notification)

    if (this.notifications.length > this.maxNotifications) {
      this.notifications = this.notifications.slice(-this.maxNotifications)
    }

    this.emit('notification', notification)

    if (timeout > 0) {
      setTimeout(() => {
        this.dismiss(id)
      }, timeout)
    }

    return id
  }
}
