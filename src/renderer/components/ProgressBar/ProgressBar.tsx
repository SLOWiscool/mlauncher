import React from 'react'
import './ProgressBar.css'

interface ProgressBarProps {
  progress: number
  label?: string
  showPercentage?: boolean
  variant?: 'default' | 'accent' | 'success' | 'error'
  size?: 'sm' | 'md'
  indeterminate?: boolean
}

const ProgressBar: React.FC<ProgressBarProps> = ({
  progress,
  label,
  showPercentage = false,
  variant = 'accent',
  size = 'sm',
  indeterminate = false
}) => {
  const clampedProgress = Math.max(0, Math.min(100, progress))

  return (
    <div className="progress-container">
      {(label || showPercentage) && (
        <div className="progress-header">
          {label && <span className="progress-label">{label}</span>}
          {showPercentage && <span className="progress-value">{Math.round(clampedProgress)}%</span>}
        </div>
      )}
      <div className={`progress-track progress-${size}`}>
        <div
          className={`progress-fill progress-fill-${variant} ${indeterminate ? 'progress-indeterminate' : ''}`}
          style={{ width: indeterminate ? '40%' : `${clampedProgress}%` }}
        />
      </div>
    </div>
  )
}

export default ProgressBar
