import React, { useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { getIcon } from '../../utils/icons'
import './Sidebar.css'

const primaryNav = [
  { path: '/', icon: 'home', label: 'Home' },
  { path: '/installations', icon: 'folder', label: 'Library' },
  { path: '/mods', icon: 'grid', label: 'Discover' },
  { path: '/versions', icon: 'history', label: 'Versions' },
  { path: '/downloads', icon: 'download', label: 'Downloads' }
]

const utilityNav = [
  { path: '/logs', icon: 'terminal', label: 'Console' },
  { path: '/settings', icon: 'settings', label: 'Settings' }
]

const Sidebar: React.FC = () => {
  const [account, setAccount] = useState<any>(null)

  useEffect(() => {
    let mounted = true
    const load = async () => {
      if (!window.launcher) return
      const result = await window.launcher.auth.getActiveAccount()
      const value = result?.success !== undefined ? result.data : result
      if (mounted) setAccount(value || null)
    }
    load().catch(() => undefined)
    const unsubscribe = window.launcher?.on('account:changed', (next) => {
      if (mounted) setAccount(next)
    })
    return () => {
      mounted = false
      unsubscribe?.()
    }
  }, [])

  const renderLink = (item: typeof primaryNav[number]) => (
    <NavLink
      key={item.path}
      to={item.path}
      end={item.path === '/'}
      className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
    >
      <span className="nav-item-icon">{getIcon(item.icon, 19)}</span>
      <span>{item.label}</span>
    </NavLink>
  )

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-mark" aria-hidden="true">
          <span>M</span>
        </div>
        <div>
          <strong>MLauncher</strong>
          <span>Java Edition</span>
        </div>
      </div>

      <div className="sidebar-section-label">Launcher</div>
      <nav className="sidebar-nav">{primaryNav.map(renderLink)}</nav>

      <div className="sidebar-library">
        <div className="sidebar-section-label">Quick start</div>
        <NavLink to="/installations" className="new-instance-button">
          <span className="new-instance-plus">+</span>
          New instance
        </NavLink>
      </div>

      <nav className="sidebar-nav sidebar-nav-bottom">
        {utilityNav.map(renderLink)}
      </nav>

      <NavLink to="/accounts" className="sidebar-account">
        <div className="account-avatar-compact">
          {account?.skinUrl ? <img src={account.skinUrl} alt="" /> : (account?.username?.[0] || '?').toUpperCase()}
        </div>
        <div className="account-copy">
          <strong>{account?.username || 'Sign in'}</strong>
          <span>{account ? (account.type === 'microsoft' ? 'Microsoft account' : 'Offline profile') : 'Connect Microsoft'}</span>
        </div>
        <span className="account-chevron">›</span>
      </NavLink>
    </aside>
  )
}

export default Sidebar
