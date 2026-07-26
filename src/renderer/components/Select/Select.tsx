import React from 'react'
import './Select.css'

interface SelectOption {
  value: string
  label: string
}

interface SelectProps {
  value: string
  options: SelectOption[]
  onChange: (value: string) => void
  label?: string
  placeholder?: string
}

const Select: React.FC<SelectProps> = ({
  value,
  options,
  onChange,
  label,
  placeholder = 'Select...'
}) => {
  return (
    <div className="select-container">
      {label && <span className="select-label">{label}</span>}
      <div className="select-wrapper">
        <select
          className="select-input"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        >
          {!value && <option value="" disabled>{placeholder}</option>}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
        <svg className="select-arrow" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </div>
    </div>
  )
}

export default Select
