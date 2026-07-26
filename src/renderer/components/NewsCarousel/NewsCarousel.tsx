import React, { useState, useEffect, useCallback } from 'react'
import { ChevronLeft, ChevronRight } from '../../utils/icons'
import { MOCK_NEWS } from '../../utils/constants'
import './NewsCarousel.css'

const NewsCarousel: React.FC = () => {
  const [current, setCurrent] = useState(0)
  const [direction, setDirection] = useState<'left' | 'right'>('right')

  const next = useCallback(() => {
    setDirection('right')
    setCurrent((prev) => (prev + 1) % MOCK_NEWS.length)
  }, [])

  const prev = useCallback(() => {
    setDirection('left')
    setCurrent((prev) => (prev - 1 + MOCK_NEWS.length) % MOCK_NEWS.length)
  }, [])

  useEffect(() => {
    const timer = setInterval(next, 6000)
    return () => clearInterval(timer)
  }, [next])

  const news = MOCK_NEWS[current]

  return (
    <div className="news-carousel">
      <div className="news-carousel-viewport">
        <div
          className="news-carousel-slide"
          style={{
            transform: `translateX(${direction === 'right' ? '0' : '0'})`,
            animation: `slideInFrom${direction === 'right' ? 'Right' : 'Left'} var(--transition-slow) ease`
          }}
        >
          <div className="news-image-placeholder">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <path d="M21 15l-5-5L5 21" />
            </svg>
          </div>
          <div className="news-content">
            <span className="news-date">{new Date(news.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
            <h3 className="news-title">{news.title}</h3>
            <p className="news-summary">{news.summary}</p>
            <a href={news.url} className="news-link">Read more</a>
          </div>
        </div>
      </div>
      <div className="news-controls">
        <button className="news-nav-btn" onClick={prev} aria-label="Previous">
          <ChevronLeft size={18} />
        </button>
        <div className="news-dots">
          {MOCK_NEWS.map((_, i) => (
            <button
              key={i}
              className={`news-dot ${i === current ? 'active' : ''}`}
              onClick={() => { setDirection(i > current ? 'right' : 'left'); setCurrent(i) }}
              aria-label={`Go to slide ${i + 1}`}
            />
          ))}
        </div>
        <button className="news-nav-btn" onClick={next} aria-label="Next">
          <ChevronRight size={18} />
        </button>
      </div>
    </div>
  )
}

export default NewsCarousel
