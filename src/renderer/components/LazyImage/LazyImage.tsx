import React, { useState, useRef, useEffect, memo } from 'react'
import { useCleanup } from '../../hooks/useCleanup'

interface LazyImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string
  fallback?: string
  placeholder?: string
  lazy?: boolean
}

const LazyImageInner: React.FC<LazyImageProps> = ({
  src,
  fallback = '',
  placeholder = '',
  lazy = true,
  alt = '',
  className,
  style,
  ...props
}) => {
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState(false)
  const [inView, setInView] = useState(!lazy)
  const imgRef = useRef<HTMLImageElement>(null)
  const addCleanup = useCleanup()

  useEffect(() => {
    if (!lazy || !imgRef.current) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true)
          observer.unobserve(entry.target)
        }
      },
      { rootMargin: '200px' }
    )

    observer.observe(imgRef.current)
    addCleanup(() => observer.disconnect())
  }, [lazy])

  const showSrc = error && fallback ? fallback : src

  return (
    <div
      ref={imgRef}
      className={`lazy-image ${className || ''}`}
      style={{
        position: 'relative',
        overflow: 'hidden',
        background: placeholder ? undefined : 'rgba(255,255,255,0.03)',
        ...style
      }}
    >
      {!loaded && !error && (
        <div
          className="lazy-image-placeholder"
          style={{
            position: 'absolute',
            inset: 0,
            background: placeholder || 'rgba(255,255,255,0.05)'
          }}
        />
      )}
      {(inView || !lazy) && (
        <img
          {...props}
          src={showSrc}
          alt={alt}
          loading={lazy ? 'lazy' : undefined}
          onLoad={() => setLoaded(true)}
          onError={() => setError(true)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            opacity: loaded ? 1 : 0,
            transition: 'opacity 0.2s'
          }}
        />
      )}
    </div>
  )
}

export const LazyImage = memo(LazyImageInner)
