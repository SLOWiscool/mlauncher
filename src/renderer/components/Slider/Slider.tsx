import React, { useCallback } from 'react'
import './Slider.css'

interface SliderProps {
  value: number
  min: number
  max: number
  step?: number
  onChange: (value: number) => void
  label?: string
  suffix?: string
  formatValue?: (value: number) => string
}

const Slider: React.FC<SliderProps> = ({
  value,
  min,
  max,
  step = 1,
  onChange,
  label,
  suffix = '',
  formatValue
}) => {
  const percentage = ((value - min) / (max - min)) * 100

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(Number(e.target.value))
  }, [onChange])

  return (
    <div className="slider-container">
      {(label || formatValue) && (
        <div className="slider-header">
          {label && <span className="slider-label">{label}</span>}
          <span className="slider-value">
            {formatValue ? formatValue(value) : `${value}${suffix}`}
          </span>
        </div>
      )}
      <div className="slider-track">
        <div className="slider-fill" style={{ width: `${percentage}%` }} />
        <input
          type="range"
          className="slider-input"
          value={value}
          min={min}
          max={max}
          step={step}
          onChange={handleChange}
        />
        <div className="slider-thumb" style={{ left: `${percentage}%` }} />
      </div>
      <div className="slider-range">
        <span>{min}{suffix}</span>
        <span>{max}{suffix}</span>
      </div>
    </div>
  )
}

export default Slider
