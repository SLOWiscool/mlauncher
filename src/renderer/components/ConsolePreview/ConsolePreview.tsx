import React, { useRef, useEffect } from 'react'
import './ConsolePreview.css'

interface ConsolePreviewProps {
  lines?: { level: string; message: string; timestamp: string }[]
  maxHeight?: number
}

const MOCK_CONSOLE = [
  { level: 'info', message: 'MLauncher v1.0.0 starting...', timestamp: '10:00:00' },
  { level: 'info', message: 'Loading configuration...', timestamp: '10:00:01' },
  { level: 'info', message: 'Initializing UI...', timestamp: '10:00:02' },
  { level: 'info', message: 'Ready to launch Minecraft', timestamp: '10:00:03' }
]

const ConsolePreview: React.FC<ConsolePreviewProps> = ({ lines, maxHeight = 160 }) => {
  const consoleLines = lines ?? MOCK_CONSOLE
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [consoleLines])

  return (
    <div className="console-preview" style={{ maxHeight }}>
      <div className="console-preview-header">
        <div className="console-preview-dots">
          <span className="console-dot console-dot-red" />
          <span className="console-dot console-dot-yellow" />
          <span className="console-dot console-dot-green" />
        </div>
        <span className="console-preview-title">Console</span>
      </div>
      <div className="console-preview-content">
        {consoleLines.map((line, i) => (
          <div key={i} className={`console-line console-line-${line.level}`}>
            <span className="console-line-time">[{line.timestamp}]</span>
            <span className="console-line-level">[{line.level.toUpperCase()}]</span>
            <span className="console-line-msg">{line.message}</span>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
    </div>
  )
}

export default ConsolePreview
