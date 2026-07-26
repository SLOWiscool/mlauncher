import React from 'react'
import './PageLayout.css'

interface PageLayoutProps {
  children: React.ReactNode
}

const PageLayout: React.FC<PageLayoutProps> = ({ children }) => {
  return (
    <div className="page-layout">
      <div className="page-layout-main">
        {children}
      </div>
      <aside className="page-layout-sidebar">
        <div className="right-sidebar-section">
          <div className="news-section-header">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
              <polyline points="10 9 9 9 8 9" />
            </svg>
            <h2 className="right-sidebar-title">News</h2>
          </div>
          <div className="news-list">
            <div className="news-row" onClick={() => window.open('https://minecraft.net')}>
              <div className="news-thumbnail gold-thumb" />
              <div className="news-info">
                <span className="news-title">New on Java Realms: Sabine's Takeover</span>
                <span className="news-date">MAY 29, 2026</span>
              </div>
            </div>
            <div className="news-row" onClick={() => window.open('https://minecraft.net')}>
              <div className="news-thumbnail pink-thumb" />
              <div className="news-info">
                <span className="news-title">New on Java Realms: Catch Me outside</span>
                <span className="news-date">APR 24, 2026</span>
              </div>
            </div>
            <div className="news-row" onClick={() => window.open('https://minecraft.net')}>
              <div className="news-thumbnail blue-thumb" />
              <div className="news-info">
                <span className="news-title">The Herdcraft Update</span>
                <span className="news-date">APR 1, 2026</span>
              </div>
            </div>
            <div className="news-row" onClick={() => window.open('https://minecraft.net')}>
              <div className="news-thumbnail red-thumb" />
              <div className="news-info">
                <span className="news-title">New on Java Realms: Realms Mapmaker</span>
                <span className="news-date">MAR 6, 2026</span>
              </div>
            </div>
          </div>
        </div>
        <div className="xyrios-promo-card" onClick={() => window.open('https://skmedix.pl')}>
          <div className="xyrios-header">
            <div className="xyrios-title-wrap">
              <span className="xyrios-sparkle">✦</span>
              <span className="xyrios-title">Xyrios</span>
            </div>
            <span className="xyrios-arrow-icon">↗</span>
          </div>
          <p className="xyrios-desc">
            Discover handy tools, a huge skin & cape gallery, server listing and the latest Minecraft news in one place.
          </p>
        </div>
      </aside>
    </div>
  )
}

export default PageLayout
