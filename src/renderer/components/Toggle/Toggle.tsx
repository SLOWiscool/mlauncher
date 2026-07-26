import React from 'react'
import './Toggle.css'

interface ToggleProps {
  checked: boolean
  onChange: (checked: boolean) => void
  label?: string
  description?: string
}

const Toggle: React.FC<ToggleProps> = ({ checked, onChange, label, description }) => {
  return (
    <label className="toggle-container">
      <div className="toggle-content">
        {label && <span className="toggle-label">{label}</span>}
        {description && <span className="toggle-description">{description}</span>}
      </div>
      <div className={`toggle-switch ${checked ? 'toggle-on' : ''}`}>
        <input
          type="checkbox"
          className="toggle-input"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
        />
        <div className="toggle-track">
          <div className="toggle-thumb" />
        </div>
      </div>
    </label>
  )
}

export default Toggle
