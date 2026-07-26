import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Card from '../../components/Card/Card'
import { PlayIcon, SettingsIcon, FolderIcon, ClockIcon } from '../../utils/icons'
import './Home.css'

const Home: React.FC = () => {
  const navigate = useNavigate()
  const [activeAccount, setActiveAccount] = useState<any>(null)

  const unwrap = (r: any) => (r && r.success !== undefined ? (r.success ? r.data : null) : r)

  useEffect(() => {
    const loadAccount = async () => {
      try {
        const res = await window.launcher.auth.getActiveAccount()
        const acc = unwrap(res)
        if (acc) {
          setActiveAccount(acc)
        }
      } catch (err) {
        console.error('Failed to load active account:', err)
      }
    }
    loadAccount()
  }, [])

  const username = activeAccount?.username || 'Alex'

  return (
    <div className="home-layout page-enter">
      {/* Center/Main Dashboard Panel */}
      <div className="home-main-panel">
        
        {/* Banner Header */}
        <div className="home-banner-header">
          <div className="home-banner-greeting">
            <h1 className="home-banner-title">Time to punch some trees, {username}</h1>
            <p className="home-banner-subtitle">Your next adventure is waiting.</p>
          </div>
          <button className="browse-library-btn" onClick={() => navigate('/play')}>
            <div className="browse-library-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="7" height="9" rx="1" />
                <rect x="14" y="3" width="7" height="5" rx="1" />
                <rect x="14" y="12" width="7" height="9" rx="1" />
                <rect x="3" y="16" width="7" height="5" rx="1" />
              </svg>
            </div>
            <div className="browse-library-text">
              <span className="browse-library-primary">Browse Library</span>
              <span className="browse-library-secondary">Explore your instances</span>
            </div>
          </button>
        </div>

        {/* Explore Content Hub Section */}
        <div className="dashboard-section">
          <h2 className="dashboard-section-title">Explore Content Hub</h2>
          <div className="hub-cards-grid">
            
            {/* Card 1: Fabulously Optimized */}
            <div className="hub-card fo-card" onClick={() => navigate('/mods')}>
              <div className="hub-card-banner fo-banner" />
              <div className="hub-card-body">
                <div className="hub-card-icon-wrap fo-icon">FO</div>
                <h3 className="hub-card-title">Fabulously Optimized</h3>
                <p className="hub-card-desc">Beautiful graphics, speedy performance and familiar in a simple package...</p>
                <div className="hub-card-footer">
                  <span className="hub-card-author">👤 robotkoer</span>
                  <span className="hub-card-downloads">📥 12.6M</span>
                </div>
              </div>
            </div>

            {/* Card 2: Cobblemon Official */}
            <div className="hub-card cobblemon-card" onClick={() => navigate('/mods')}>
              <div className="hub-card-banner cobblemon-banner" />
              <div className="hub-card-body">
                <div className="hub-card-icon-wrap cobblemon-icon">
                  <div className="pokeball">
                    <div className="pokeball-top" />
                    <div className="pokeball-center" />
                    <div className="pokeball-bottom" />
                  </div>
                </div>
                <h3 className="hub-card-title">Cobblemon Official Modpack [Fab...</h3>
                <p className="hub-card-desc">The official modpack of the Cobblemon mod, for Fabric!</p>
                <div className="hub-card-footer">
                  <span className="hub-card-author">👤 CobbledStudios</span>
                  <span className="hub-card-downloads">📥 7.5M</span>
                </div>
              </div>
            </div>

            {/* Card 3: Better MC */}
            <div className="hub-card bettermc-card" onClick={() => navigate('/mods')}>
              <div className="hub-card-banner bettermc-banner" />
              <div className="hub-card-body">
                <div className="hub-card-icon-wrap bettermc-icon">
                  <span className="bettermc-logo-text">BMC2</span>
                </div>
                <h3 className="hub-card-title">Better MC [FABRIC] - BMC2</h3>
                <p className="hub-card-desc">Version 1.20 | A Proper Vanilla+ Modpack Don't play Vanilla play this!</p>
                <div className="hub-card-footer">
                  <span className="hub-card-author">👤 SHXRKIE</span>
                  <span className="hub-card-downloads">📥 2.2M</span>
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* Servers & Playtime Grid */}
        <div className="dashboard-grid-two-col">
          
          {/* Left Column: Servers */}
          <div className="dashboard-section">
            <h2 className="dashboard-section-title">Servers</h2>
            <div className="servers-list">
              
              {/* Server 1 */}
              <div className="server-row" onClick={() => navigate('/play')}>
                <div className="server-icon-placeholder smp-icon" />
                <div className="server-info">
                  <div className="server-title-row">
                    <span className="server-name">SKL SMP</span>
                    <span className="server-badge survival">SURVIVAL</span>
                  </div>
                  <span className="server-players">👥 1337 players <span className="server-version">1.8.9 - 1.21.10</span></span>
                </div>
                <span className="server-rank">#1</span>
              </div>

              {/* Server 2 */}
              <div className="server-row" onClick={() => navigate('/play')}>
                <div className="server-icon-placeholder bedwars-icon" />
                <div className="server-info">
                  <div className="server-title-row">
                    <span className="server-name">SKlauncherCraft</span>
                    <span className="server-badge bedwars">BEDWARS</span>
                  </div>
                  <span className="server-players">👥 2137 players <span className="server-version">1.21.6</span></span>
                </div>
                <span className="server-rank">#2</span>
              </div>

              {/* Server 3 */}
              <div className="server-row" onClick={() => navigate('/play')}>
                <div className="server-icon-placeholder oneblock-icon" />
                <div className="server-info">
                  <div className="server-title-row">
                    <span className="server-name">SKservidad</span>
                    <span className="server-badge oneblock">ONEBLOCK</span>
                  </div>
                  <span className="server-players">👥 1010 players <span className="server-version">1.20.1</span></span>
                </div>
                <span className="server-rank">#3</span>
              </div>

              {/* Server 4 */}
              <div className="server-row" onClick={() => navigate('/play')}>
                <div className="server-icon-placeholder smp2-icon" />
                <div className="server-info">
                  <div className="server-title-row">
                    <span className="server-name">SKL SMP 2</span>
                    <span className="server-badge survival">SURVIVAL</span>
                  </div>
                  <span className="server-players">👥 200 players <span className="server-version">1.8.9 - 1.21.10</span></span>
                </div>
                <span className="server-rank">#4</span>
              </div>

              {/* Server 5 */}
              <div className="server-row" onClick={() => navigate('/play')}>
                <div className="server-icon-placeholder medix-icon" />
                <div className="server-info">
                  <div className="server-title-row">
                    <span className="server-name">Skmedix.pl</span>
                    <span className="server-badge survival">SURVIVAL</span>
                  </div>
                  <span className="server-players">👥 1337 players <span className="server-version">1.8.9</span></span>
                </div>
                <span className="server-rank">#5</span>
              </div>

            </div>
          </div>

          {/* Right Column: Playtime */}
          <div className="dashboard-section">
            <h2 className="dashboard-section-title">Your Playtime</h2>
            <Card className="playtime-card" padding="lg">
              <div className="playtime-header">
                <span className="playtime-hours">0.0hs</span>
                <span className="playtime-hours-label">HOURS PLAYED</span>
              </div>
              
              {/* Playtime Bar Chart */}
              <div className="playtime-chart">
                {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, i) => (
                  <div key={day} className="chart-column">
                    <div className="chart-bar-container">
                      <div className="chart-bar-fill" style={{ height: '8px' }} />
                    </div>
                    <span className="chart-day-label">{day}</span>
                  </div>
                ))}
              </div>
            </Card>

            {/* Sub Stats Row */}
            <div className="playtime-sub-grid">
              
              {/* Stat 1: Instances */}
              <div className="playtime-stat-card" onClick={() => navigate('/installations')}>
                <span className="stat-card-value">4</span>
                <span className="stat-card-icon">
                  <FolderIcon size={16} />
                </span>
              </div>

              {/* Stat 2: Uptime */}
              <div className="playtime-stat-card" onClick={() => navigate('/play')}>
                <span className="stat-card-value">0m</span>
                <span className="stat-card-icon">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
                  </svg>
                </span>
              </div>

            </div>
          </div>

        </div>

      </div>

      {/* Right Sidebar Panel (News & Promotions) */}
      <div className="home-right-sidebar">
        
        {/* News Column */}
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
            
            {/* News 1 */}
            <div className="news-row" onClick={() => window.open('https://minecraft.net')}>
              <div className="news-thumbnail gold-thumb" />
              <div className="news-info">
                <span className="news-title">New on Java Realms: Sabine's Takeover</span>
                <span className="news-date">MAY 29, 2026</span>
              </div>
            </div>

            {/* News 2 */}
            <div className="news-row" onClick={() => window.open('https://minecraft.net')}>
              <div className="news-thumbnail pink-thumb" />
              <div className="news-info">
                <span className="news-title">New on Java Realms: Catch Me outside</span>
                <span className="news-date">APR 24, 2026</span>
              </div>
            </div>

            {/* News 3 */}
            <div className="news-row" onClick={() => window.open('https://minecraft.net')}>
              <div className="news-thumbnail blue-thumb" />
              <div className="news-info">
                <span className="news-title">The Herdcraft Update</span>
                <span className="news-date">APR 1, 2026</span>
              </div>
            </div>

            {/* News 4 */}
            <div className="news-row" onClick={() => window.open('https://minecraft.net')}>
              <div className="news-thumbnail red-thumb" />
              <div className="news-info">
                <span className="news-title">New on Java Realms: Realms Mapmaker</span>
                <span className="news-date">MAR 6, 2026</span>
              </div>
            </div>

          </div>
        </div>

        {/* Promo Card: Xyrios */}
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

      </div>
    </div>
  )
}

export default Home
