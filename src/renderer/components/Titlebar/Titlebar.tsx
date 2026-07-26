import React from 'react'
import './Titlebar.css'

const Titlebar: React.FC = () => {
  const handleMinimize = () => window.launcher?.minimize()
  const handleMaximize = () => window.launcher?.maximize()
  const handleClose = () => window.launcher?.close()

  return (
    <div className="titlebar drag-region">
      <div className="titlebar-left">
        <span className="titlebar-logo">MLauncher</span>
      </div>
      <div className="titlebar-title">MLauncher</div>
      <div className="titlebar-controls no-drag">
        <button className="titlebar-btn titlebar-minimize" onClick={handleMinimize} aria-label="Minimize">
          <svg width="12" height="12" viewBox="0 0 12 12"><line x1="2" y1="6" x2="10" y2="6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
        </button>
        <button className="titlebar-btn titlebar-maximize" onClick={handleMaximize} aria-label="Maximize">
          <svg width="12" height="12" viewBox="0 0 12 12"><rect x="2" y="2" width="8" height="8" rx="1" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
        </button>
        <button className="titlebar-btn titlebar-close" onClick={handleClose} aria-label="Close">
          <svg width="12" height="12" viewBox="0 0 12 12"><line x1="2" y1="2" x2="10" y2="10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /><line x1="10" y1="2" x2="2" y2="10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
        </button>
      </div>
    </div>
  )
}

export default Titlebar
