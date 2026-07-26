import React, { useRef, useEffect, useState } from 'react'
import Button from '../../components/Button/Button'
import { TrashIcon, TerminalIcon, SearchIcon } from '../../utils/icons'
import type { LogEntry } from '../../utils/types'
import './Logs.css'
import PageLayout from '../../components/PageLayout/PageLayout'

const Logs: React.FC = () => {
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [levelFilter, setLevelFilter] = useState<'all' | 'info' | 'warn' | 'error' | 'debug'>('all')
  const [search, setSearch] = useState('')
  const [copied, setCopied] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  const unwrap = (r: any) => (r && r.success !== undefined ? (r.success ? r.data : null) : r)

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const result = await window.launcher.logs.getAll()
        const data = unwrap(result)
        if (Array.isArray(data)) setLogs(data)
      } catch (err) {
        console.error('Failed to fetch logs:', err)
      }
    }
    fetchLogs()
    const interval = setInterval(fetchLogs, 3000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    const unsubLog = window.launcher.on('log', (entry: LogEntry) => {
      if (entry) {
        setLogs(prev => [...prev, entry])
      }
    })
    const unsubOutput = window.launcher.on('process:output', (event: any) => {
      const text = typeof event === 'string' ? event : (event.line || event.text || event.data || '')
      if (text) {
        const entry: LogEntry = {
          id: String(Date.now() + Math.random()),
          timestamp: new Date().toISOString(),
          level: (typeof event === 'object' && event.type === 'stderr') ? 'warn' : 'info',
          message: text,
          source: 'Minecraft'
        }
        setLogs(prev => [...prev, entry])
      }
    })
    return () => {
      unsubLog?.()
      unsubOutput?.()
    }
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [logs])

  const filtered = logs.filter(l => {
    const matchesLevel = levelFilter === 'all' || l.level === levelFilter
    const matchesSearch = !search ||
      l.message.toLowerCase().includes(search.toLowerCase()) ||
      l.source.toLowerCase().includes(search.toLowerCase())
    return matchesLevel && matchesSearch
  })

  const levelClass = (level: string) => {
    switch (level) {
      case 'error': return 'log-error'
      case 'warn': return 'log-warn'
      case 'info': return 'log-info'
      case 'debug': return 'log-debug'
      default: return ''
    }
  }

  const handleClear = async () => {
    try {
      await window.launcher.logs.clear()
      setLogs([])
    } catch {}
  }

  const handleCopy = () => {
    const text = filtered.map(l => `[${new Date(l.timestamp).toLocaleTimeString()}] [${l.level.toUpperCase()}] [${l.source}] ${l.message}`).join('\n')
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <PageLayout>
    <div className="logs">
      <div className="logs-header">
        <div>
          <h1 className="logs-title">Logs</h1>
          <p className="logs-subtitle">Application logs and game output console</p>
        </div>
        <div className="logs-toolbar" style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <div className="logs-search" style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <input
              type="text"
              className="logs-filter-btn"
              style={{ paddingLeft: 28, width: 180, cursor: 'text' }}
              placeholder="Search logs..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            <SearchIcon size={14} style={{ position: 'absolute', left: 8, opacity: 0.6 }} />
          </div>
          <div className="logs-filter-btns">
            {(['all', 'info', 'warn', 'error', 'debug'] as const).map(l => (
              <button
                key={l}
                className={`logs-filter-btn ${levelFilter === l ? 'active' : ''}`}
                onClick={() => setLevelFilter(l)}
              >
                {l.toUpperCase()}
              </button>
            ))}
          </div>
          <Button variant="ghost" size="sm" onClick={handleCopy}>
            {copied ? 'Copied!' : 'Copy'}
          </Button>
          <Button variant="ghost" size="sm" icon={<TrashIcon size={14} />} onClick={handleClear}>
            Clear
          </Button>
        </div>
      </div>

      <div className="logs-container">
        {filtered.length === 0 ? (
          <div className="logs-empty">
            <TerminalIcon size={24} />
            <p>No logs to display</p>
          </div>
        ) : (
          filtered.map((log, i) => (
            <div key={i} className={`log-entry ${levelClass(log.level)}`}>
              <span className="log-time">
                {new Date(log.timestamp).toLocaleTimeString()}
              </span>
              <span className={`log-level log-level-${log.level}`}>
                [{log.level.toUpperCase()}]
              </span>
              <span className="log-source">[{log.source}]</span>
              <span className="log-message">{log.message}</span>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>
    </div>
    </PageLayout>
  )
}

export default Logs
