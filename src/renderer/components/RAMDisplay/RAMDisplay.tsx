import React from 'react'
import './RAMDisplay.css'

interface RAMDisplayProps {
  used: number
  total: number
}

const RAMDisplay: React.FC<RAMDisplayProps> = ({ used, total }) => {
  const percentage = (used / total) * 100

  const formatRam = (mb: number) => {
    if (mb >= 1024) return `${(mb / 1024).toFixed(1)} GB`
    return `${mb} MB`
  }

  return (
    <div className="ram-display">
      <div className="ram-display-header">
        <span className="ram-display-label">RAM Usage</span>
        <span className="ram-display-value">
          {formatRam(used)} / {formatRam(total)}
        </span>
      </div>
      <div className="ram-display-bar">
        <div
          className={`ram-display-fill ${percentage > 80 ? 'high' : percentage > 60 ? 'medium' : 'low'}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  )
}

export default RAMDisplay
