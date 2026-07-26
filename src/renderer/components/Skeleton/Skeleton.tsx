import React from 'react'
import './Skeleton.css'

interface SkeletonProps {
  width?: string | number
  height?: string | number
  borderRadius?: string | number
  variant?: 'text' | 'rect' | 'circle'
  count?: number
}

const Skeleton: React.FC<SkeletonProps> = ({
  width = '100%',
  height = 16,
  borderRadius = 'var(--radius-sm)',
  variant = 'rect',
  count = 1
}) => {
  const elements = Array.from({ length: count }, (_, i) => (
    <div
      key={i}
      className={`skeleton skeleton-${variant}`}
      style={{
        width,
        height: variant === 'circle' ? width : height,
        borderRadius: variant === 'circle' ? '50%' : borderRadius
      }}
    />
  ))

  return <>{elements}</>
}

export default Skeleton
