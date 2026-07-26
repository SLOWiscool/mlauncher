import React from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { getIcon } from '../../utils/icons'
import './Sidebar.css'

const isActivePath = (hash: string, path: string) => {
  if (path === '/') return hash === '#/' || hash === '' || hash === '#'
  return hash.startsWith(`#${path}`)
}

const Sidebar: React.FC = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const hash = location.hash

  const mainNavs = [
    { path: '/', icon: 'home', label: 'Home' },
    { path: '/mods', icon: 'grid', label: 'Explore Content Hub' },
    { path: '/versions', icon: 'info', label: 'Versions' }, // info icon is round like a compass/globe
    { path: '/installations', icon: 'folder', label: 'Installations' },
    { path: '/downloads', icon: 'download', label: 'Downloads Queue' },
    { path: '/logs', icon: 'terminal', label: 'Logs & Console' }
  ]

  return (
    <nav className="sidebar">
      {/* Top Profile Avatar */}
      <div className="sidebar-profile">
        <NavLink to="/accounts" className="sidebar-avatar-link">
          <div className="steve-avatar">
            <div className="steve-hair" />
            <div className="steve-eyes">
              <span className="steve-eye-left" />
              <span className="steve-eye-right" />
            </div>
            <div className="steve-mouth" />
          </div>
        </NavLink>
      </div>

      {/* Middle Navigation Icons */}
      <div className="sidebar-nav">
        {mainNavs.map((item) => {
          const active = isActivePath(hash, item.path)

          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={`sidebar-link ${active ? 'active' : ''}`}
              title={item.label}
            >
              <span className="sidebar-icon">
                {getIcon(item.icon, 20)}
              </span>
              {active && <span className="sidebar-indicator" />}
            </NavLink>
          )
        })}

        <button className="sidebar-link add-btn" title="Add Instance" onClick={() => navigate('/installations')}>
          <span className="sidebar-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          </span>
        </button>
      </div>

      {/* Bottom Stack: Decorative Library Bookshelves & Settings */}
      <div className="sidebar-footer">
        <div className="sidebar-library-decor">
          <div className="bookshelf-icon" title="Library Instance 1" onClick={() => navigate('/play')}>📚</div>
          <div className="bookshelf-icon" title="Library Instance 2" onClick={() => navigate('/play')}>📚</div>
          <div className="bookshelf-icon" title="Library Instance 3" onClick={() => navigate('/play')}>📚</div>
        </div>
        <NavLink
          to="/settings"
          className={`sidebar-link settings-link ${isActivePath(hash, '/settings') ? 'active' : ''}`}
          title="Settings"
        >
          <span className="sidebar-icon">
            {getIcon('settings', 20)}
          </span>
        </NavLink>
      </div>
    </nav>
  )
}

export default Sidebar
