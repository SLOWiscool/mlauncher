import React, { useState, useEffect } from 'react'
import Card from '../../components/Card/Card'
import Button from '../../components/Button/Button'
import ProgressBar from '../../components/ProgressBar/ProgressBar'
import { SearchIcon, DownloadIcon, CheckIcon } from '../../utils/icons'
import type { MinecraftVersion } from '../../utils/types'
import './Versions.css'
import PageLayout from '../../components/PageLayout/PageLayout'

const typeColors: Record<string, string> = {
  release: 'var(--success)',
  snapshot: 'var(--warning)',
  old_beta: 'var(--info)',
  old_alpha: 'var(--error)'
}

const Versions: React.FC = () => {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'all' | 'release' | 'snapshot'>('all')
  const [versions, setVersions] = useState<MinecraftVersion[]>([])
  const [loading, setLoading] = useState(true)
  const [installingId, setInstallingId] = useState<string | null>(null)
  const [installProgress, setInstallProgress] = useState(0)
  const [installMessage, setInstallMessage] = useState('')
  const [installedVersions, setInstalledVersions] = useState<Set<string>>(new Set())

  const unwrap = (r: any) => (r && r.success !== undefined ? (r.success ? r.data : null) : r)

  useEffect(() => {
    let isMounted = true
    const loadVersions = async () => {
      try {
        setLoading(true)
        await window.launcher.minecraft.fetchManifest()
        const res = await window.launcher.minecraft.getVersions()
        const data = unwrap(res)
        if (isMounted && Array.isArray(data)) {
          setVersions(
            data.map((v: any) => ({
              id: v.id,
              type: v.type,
              releaseDate: v.releaseTime || v.time || new Date().toISOString(),
              url: v.url
            }))
          )
        }
      } catch (err) {
        console.error('Failed to load version manifest:', err)
      } finally {
        if (isMounted) setLoading(false)
      }
    }
    loadVersions()
    return () => { isMounted = false }
  }, [])

  useEffect(() => {
    const unsub = window.launcher.on('install:progress', (data: any) => {
      if (data) {
        const pct = data.total > 0 ? Math.round((data.progress / data.total) * 100) : 0
        setInstallProgress(pct)
        setInstallMessage(data.message || `Installing... (${pct}%)`)
      }
    })
    return () => unsub?.()
  }, [])

  const handleInstall = async (versionId: string) => {
    setInstallingId(versionId)
    setInstallProgress(0)
    setInstallMessage(`Starting installation of ${versionId}...`)

    try {
      const result = await window.launcher.minecraft.installVersion(versionId)
      const data = unwrap(result)
      if (data && data.success !== false) {
        setInstalledVersions(prev => new Set(prev).add(versionId))
        setInstallMessage(`Minecraft ${versionId} installed successfully!`)
      } else {
        setInstallMessage(`Installation failed: ${result?.error?.message || 'Unknown error'}`)
      }
    } catch (err: any) {
      setInstallMessage(`Installation failed: ${err.message || 'Error occurred'}`)
    } finally {
      setTimeout(() => {
        setInstallingId(null)
      }, 2000)
    }
  }

  const filtered = versions.filter(v => {
    const matchesSearch = v.id.toLowerCase().includes(search.toLowerCase())
    const matchesFilter = filter === 'all' || v.type === filter
    return matchesSearch && matchesFilter
  })

  const grouped = filtered.reduce<Record<string, MinecraftVersion[]>>((acc, v) => {
    const key = v.type === 'release' ? 'Releases' : 'Snapshots / Others'
    if (!acc[key]) acc[key] = []
    acc[key].push(v)
    return acc
  }, {})

  return (
    <PageLayout>
    <div className="versions page-enter">
      <div className="versions-header">
        <div>
          <h1 className="versions-title">Versions</h1>
          <p className="versions-subtitle">Browse official Minecraft releases and snapshots</p>
        </div>
        <div className="versions-filters">
          <div className="versions-search">
            <SearchIcon size={14} />
            <input
              type="text"
              className="versions-search-input"
              placeholder="Search versions..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <div className="versions-filter-btns">
            {(['all', 'release', 'snapshot'] as const).map(f => (
              <button
                key={f}
                className={`versions-filter-btn ${filter === f ? 'active' : ''}`}
                onClick={() => setFilter(f)}
              >
                {f === 'all' ? 'All' : f === 'release' ? 'Releases' : 'Snapshots'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="versions-loading" style={{ padding: 40, textAlign: 'center', color: 'var(--text-secondary)' }}>
          <div className="spinner" style={{ margin: '0 auto 16px' }} />
          <p>Fetching Minecraft version manifest from Mojang...</p>
        </div>
      ) : (
        <div className="versions-list">
          {Object.entries(grouped).map(([groupName, groupVersions]) => (
            <div key={groupName} className="versions-group">
              <h2 className="versions-group-title">{groupName} ({groupVersions.length})</h2>
              <div className="versions-group-list">
                {groupVersions.map((v) => {
                  const isInstalling = installingId === v.id
                  const isInstalled = installedVersions.has(v.id)

                  return (
                    <Card key={v.id} padding="sm" hoverable className="version-item">
                      <div className="version-item-left">
                        <div
                          className="version-item-dot"
                          style={{ background: typeColors[v.type] || 'var(--text-tertiary)' }}
                        />
                        <div className="version-item-info">
                          <span className="version-item-id">{v.id}</span>
                          <span className="version-item-type">{v.type}</span>
                        </div>
                      </div>
                      <div className="version-item-right" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <span className="version-item-date">
                          {new Date(v.releaseDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                        </span>
                        {isInstalling ? (
                          <div style={{ width: 140 }}>
                            <ProgressBar progress={installProgress} size="sm" showPercentage />
                          </div>
                        ) : isInstalled ? (
                          <Button variant="ghost" size="sm" icon={<CheckIcon size={14} />} disabled>
                            Installed
                          </Button>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            icon={<DownloadIcon size={14} />}
                            onClick={() => handleInstall(v.id)}
                            disabled={installingId !== null}
                          >
                            Install
                          </Button>
                        )}
                      </div>
                    </Card>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
    </PageLayout>
  )
}

export default Versions
