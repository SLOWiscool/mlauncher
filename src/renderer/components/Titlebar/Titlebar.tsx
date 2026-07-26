import React, { useEffect, useState } from 'react'
import './Titlebar.css'

const Titlebar: React.FC = () => {
  const [maximized, setMaximized] = useState(false)

  useEffect(() => {
    window.launcher?.isMaximized().then(setMaximized).catch(() => undefined)
    window.launcher?.onMaximizedChange(setMaximized)
  }, [])

  return (
    <header className="titlebar drag-region">
      <div className="titlebar-context">
        <span className="status-dot" />
        <span>MLauncher</span>
        <span className="titlebar-divider">/</span>
        <strong>Java Edition</strong>
      </div>
      <div className="titlebar-release">Fast channel · v1.0.0</div>
      <div className="titlebar-controls no-drag">
        <button className="titlebar-btn" onClick={() => window.launcher?.minimize()} aria-label="Minimize">
          <svg width="11" height="11" viewBox="0 0 12 12"><path d="M2 6h8" /></svg>
        </button>
        <button className="titlebar-btn" onClick={() => window.launcher?.maximize()} aria-label={maximized ? 'Restore' : 'Maximize'}>
          {maximized
            ? <svg width="11" height="11" viewBox="0 0 12 12"><rect x="2" y="4" width="6" height="6" rx="1" /><path d="M4 4V2h6v6H8" /></svg>
            : <svg width="11" height="11" viewBox="0 0 12 12"><rect x="2" y="2" width="8" height="8" rx="1" /></svg>}
        </button>
        <button className="titlebar-btn titlebar-close" onClick={() => window.launcher?.close()} aria-label="Close">
          <svg width="11" height="11" viewBox="0 0 12 12"><path d="m2 2 8 8M10 2 2 10" /></svg>
        </button>
      </div>
    </header>
  )
}

export default Titlebar
