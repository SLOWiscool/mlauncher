import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PageLayout from '../../components/PageLayout/PageLayout'
import { errorMessage, unwrapIpc } from '../../utils/ipc'
import './Home.css'

interface Account {
  uuid: string
  username: string
  type: 'microsoft' | 'offline'
  avatarUrl?: string
}

interface Installation {
  id: string
  name: string
  minecraftVersion?: string
  versionId: string
  modLoader: { type: string; version: string } | null
  lastPlayed: string | null
  playTime: number
}

interface ModpackHit {
  project_id: string
  slug: string
  title: string
  description: string
  author: string
  downloads: number
  icon_url: string
  categories: string[]
}

const formatDownloads = (value: number): string =>
  new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(value)

const formatPlayTime = (milliseconds: number): string => {
  const minutes = Math.round(milliseconds / 60000)
  if (minutes < 60) return `${minutes}m`
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`
}

const Home: React.FC = () => {
  const navigate = useNavigate()
  const [account, setAccount] = useState<Account | null>(null)
  const [installations, setInstallations] = useState<Installation[]>([])
  const [selected, setSelected] = useState<Installation | null>(null)
  const [featured, setFeatured] = useState<ModpackHit[]>([])
  const [loading, setLoading] = useState(true)
  const [action, setAction] = useState<'idle' | 'launching' | 'importing'>('idle')
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')

  const loadLauncherData = useCallback(async () => {
    try {
      const [accountResponse, installationsResponse, selectedResponse] = await Promise.all([
        window.launcher.auth.getActiveAccount(),
        window.launcher.installations.getAll(),
        window.launcher.installations.getSelected()
      ])
      setAccount(unwrapIpc<Account | null>(accountResponse))
      setInstallations(unwrapIpc<Installation[]>(installationsResponse) || [])
      setSelected(unwrapIpc<Installation | null>(selectedResponse))
    } catch (loadError) {
      setError(errorMessage(loadError))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadLauncherData()

    const removeAccountListener = window.launcher.on('account:changed', () => {
      void loadLauncherData()
    })
    const removeInstallProgress = window.launcher.on('install:progress', (progress) => {
      if (progress?.message) setStatus(progress.message)
    })
    const removeLoaderStatus = window.launcher.on('modloaders:install:status', (message) => {
      if (typeof message === 'string') setStatus(message)
    })

    window.launcher.modrinth.search({
      query: '',
      facets: [['project_type:modpack']],
      index: 'downloads',
      limit: 6
    }).then((response) => {
      const result = unwrapIpc<{ hits: ModpackHit[] }>(response)
      setFeatured(result?.hits || [])
    }).catch(() => {
      setFeatured([])
    })

    return () => {
      removeAccountListener?.()
      removeInstallProgress?.()
      removeLoaderStatus?.()
    }
  }, [loadLauncherData])

  const totalPlayTime = useMemo(
    () => installations.reduce((total, installation) => total + (installation.playTime || 0), 0),
    [installations]
  )

  const play = async () => {
    if (!account) {
      navigate('/accounts')
      return
    }
    if (!selected) {
      navigate('/installations')
      return
    }

    setError('')
    setStatus(`Preparing ${selected.name}…`)
    setAction('launching')
    try {
      unwrapIpc(await window.launcher.installations.launch(selected.id))
      setStatus('Minecraft is running')
      await loadLauncherData()
    } catch (launchError) {
      setError(errorMessage(launchError))
      setStatus('')
    } finally {
      setAction('idle')
    }
  }

  const importModpack = async () => {
    setError('')
    const mrpackPath = unwrapIpc<string | null>(await window.launcher.system.openMrpack())
    if (!mrpackPath) return

    setAction('importing')
    setStatus('Importing Modrinth modpack…')
    try {
      unwrapIpc<Installation>(await window.launcher.modpacks.importAsInstallation(mrpackPath))
      setStatus('Modpack imported as a new instance')
      await loadLauncherData()
    } catch (importError) {
      setError(errorMessage(importError))
      setStatus('')
    } finally {
      setAction('idle')
    }
  }

  return (
    <PageLayout>
      <div className="home page-enter">
        <header className="home-welcome">
          <div>
            <span className="home-eyebrow">MLAUNCHER · JAVA EDITION</span>
            <h1>{account ? `Welcome back, ${account.username}` : 'Your Minecraft, organised'}</h1>
            <p>Vanilla, Fabric, Forge, NeoForge, and Modrinth packs in one focused launcher.</p>
          </div>
          <button className="home-library-link" onClick={() => navigate('/installations')}>
            View library
            <span aria-hidden="true">→</span>
          </button>
        </header>

        {error && (
          <div className="home-message home-message-error" role="alert">
            <span>{error}</span>
            <button onClick={() => setError('')} aria-label="Dismiss error">×</button>
          </div>
        )}

        <section className="launch-hero">
          <div className="launch-hero-art" aria-hidden="true">
            <span className="launch-cube launch-cube-one" />
            <span className="launch-cube launch-cube-two" />
            <span className="launch-cube launch-cube-three" />
          </div>
          <div className="launch-hero-copy">
            <span className="launch-kicker">{selected ? 'READY TO PLAY' : 'START HERE'}</span>
            <h2>{selected?.name || 'Create your first instance'}</h2>
            <p>
              {selected
                ? `Minecraft ${selected.minecraftVersion || selected.versionId}${selected.modLoader ? ` · ${selected.modLoader.type}` : ' · Vanilla'}`
                : 'Choose a Minecraft version and optional mod loader. MLauncher keeps each instance separate.'}
            </p>
            <div className="launch-actions">
              <button
                className="home-primary-button"
                disabled={loading || action !== 'idle'}
                onClick={selected ? play : () => navigate('/installations')}
              >
                <span className="play-triangle" aria-hidden="true" />
                {action === 'launching' ? 'Preparing…' : selected ? 'Play' : 'Create instance'}
              </button>
              {selected && (
                <button className="home-secondary-button" onClick={() => navigate('/installations')}>
                  Manage instance
                </button>
              )}
            </div>
            {status && <span className="launch-status">{status}</span>}
          </div>
          <div className="launch-meta">
            <span>ACCOUNT</span>
            <strong>{account?.username || 'Not signed in'}</strong>
            <span>LOADER</span>
            <strong className="capitalize">{selected?.modLoader?.type || 'Vanilla'}</strong>
          </div>
        </section>

        <section className="quick-actions" aria-label="Quick actions">
          <button onClick={() => navigate('/installations')}>
            <span className="quick-icon">＋</span>
            <span><strong>New instance</strong><small>Vanilla or modded</small></span>
          </button>
          <button disabled={action !== 'idle'} onClick={importModpack}>
            <span className="quick-icon">⇩</span>
            <span><strong>{action === 'importing' ? 'Importing…' : 'Import .mrpack'}</strong><small>Modrinth modpack</small></span>
          </button>
          <button onClick={() => navigate('/mods')}>
            <span className="quick-icon">⌕</span>
            <span><strong>Discover content</strong><small>Browse Modrinth</small></span>
          </button>
          <button onClick={() => navigate('/accounts')}>
            <span className="quick-icon">◎</span>
            <span><strong>{account ? 'Switch account' : 'Add account'}</strong><small>Microsoft or offline</small></span>
          </button>
        </section>

        <div className="home-section-heading">
          <div>
            <h2>Your instances</h2>
            <p>{installations.length} in your library · {formatPlayTime(totalPlayTime)} total playtime</p>
          </div>
          <button onClick={() => navigate('/installations')}>See all</button>
        </div>

        <section className="instance-strip">
          {loading && [0, 1, 2].map((item) => <div className="home-skeleton" key={item} />)}
          {!loading && installations.slice(0, 4).map((installation) => (
            <button
              className={`home-instance-card ${selected?.id === installation.id ? 'selected' : ''}`}
              key={installation.id}
              onClick={async () => {
                unwrapIpc(await window.launcher.installations.select(installation.id))
                setSelected(installation)
              }}
            >
              <span className={`instance-tile ${installation.modLoader?.type || 'vanilla'}`}>
                {(installation.modLoader?.type || 'V').slice(0, 1).toUpperCase()}
              </span>
              <span className="instance-card-copy">
                <strong>{installation.name}</strong>
                <small>
                  {installation.minecraftVersion || installation.versionId} · {installation.modLoader?.type || 'Vanilla'}
                </small>
              </span>
              {selected?.id === installation.id && <span className="selected-dot" aria-label="Selected" />}
            </button>
          ))}
          {!loading && installations.length === 0 && (
            <button className="home-empty-instance" onClick={() => navigate('/installations')}>
              <span>＋</span>
              <strong>Create an instance</strong>
              <small>Your versions and mod loaders will appear here.</small>
            </button>
          )}
        </section>

        <div className="home-section-heading home-discover-heading">
          <div>
            <h2>Popular Modrinth modpacks</h2>
            <p>Live results from Modrinth—not placeholder projects.</p>
          </div>
          <button onClick={() => navigate('/mods')}>Browse all</button>
        </div>

        <section className="featured-grid">
          {featured.map((project) => (
            <button
              className="featured-card"
              key={project.project_id}
              onClick={() => navigate(`/project/${project.slug}`)}
            >
              <div className="featured-icon">
                {project.icon_url
                  ? <img src={project.icon_url} alt="" loading="lazy" />
                  : <span>{project.title.slice(0, 1)}</span>}
              </div>
              <div className="featured-copy">
                <strong>{project.title}</strong>
                <p>{project.description}</p>
                <span>by {project.author} · {formatDownloads(project.downloads)} downloads</span>
              </div>
            </button>
          ))}
          {featured.length === 0 && (
            <div className="featured-unavailable">
              <strong>Modrinth is unavailable right now</strong>
              <span>Your instances and launcher still work offline.</span>
            </div>
          )}
        </section>
      </div>
    </PageLayout>
  )
}

export default Home
