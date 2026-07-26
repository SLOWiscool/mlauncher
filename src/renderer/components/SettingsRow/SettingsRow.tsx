import React from 'react'
import './SettingsRow.css'

interface SettingsRowProps {
  label: string
  description?: string
  children: React.ReactNode
}

const SettingsRow: React.FC<SettingsRowProps> = ({ label, description, children }) => {
  return (
    <div className="settings-row">
      <div className="settings-row-info">
        <span className="settings-row-label">{label}</span>
        {description && <span className="settings-row-description">{description}</span>}
      </div>
      <div className="settings-row-control">
        {children}
      </div>
    </div>
  )
}

export default SettingsRow
