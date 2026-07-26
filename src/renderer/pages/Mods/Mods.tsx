import React, { useState, useEffect, useCallback, useRef, memo } from 'react'
import { useNavigate } from 'react-router-dom'
import Button from '../../components/Button/Button'
import {
  SearchIcon, GridIcon, DownloadIcon, StarIcon,
  ClockIcon, FireIcon, CloseIcon, CheckIcon,
  AlertIcon, UpdateIcon, FolderIcon, SettingsIcon,
  PackageIcon, ImageIcon, LayersIcon, GlobeIcon,
  BookmarkIcon, ChevronDownIcon, ChevronUpIcon,
  ExternalIcon, HeartIcon, UserIcon, FilterIcon,
  TrashIcon, RefreshIcon
} from '../../utils/icons'
import './Mods.css'
import PageLayout from '../../components/PageLayout/PageLayout'

type ProjectType = 'mod' | 'resourcepack' | 'shader' | 'datapack' | 'world' | 'modpack'
type SortIndex = 'relevance' | 'downloads' | 'follows' | 'newest' | 'updated'

interface SearchHit {
  project_id: string
  project_type: ProjectType
  slug: string
  author: string
  title: string
  description: string
  categories: string[]
  versions: string[]
  downloads: number
  follows: number
  icon_url: string
  date_modified: string
  latest_version: string
  client_side: string
  server_side: string
  color?: number
}

interface ProjectDetail {
  id: string
  slug: string
  title: string
  description: string
  body: string
  icon_url: string
  categories: string[]
  downloads: number
  follows: number
  gallery: Array<{ url: string; featured: boolean; title?: string }>
  game_versions: string[]
  loaders: string[]
  client_side: string
  server_side: string
  author: string
  date_modified: string
  date_created: string
  license: { id: string; name: string; url?: string }
}

interface ProjectVersion {
  id: string
  name: string
  version_number: string
  date_published: string
  downloads: number
  version_type: 'release' | 'beta' | 'alpha'
  game_versions: string[]
  loaders: string[]
  changelog: string
  files: Array<{ url: string; filename: string; size: number; primary: boolean }>
  dependencies: Array<{ project_id?: string; version_id?: string; dependency_type: string }>
}

const CATEGORIES = [
  { id: 'mod', label: 'Mods', icon: 'PackageIcon' },
  { id: 'resourcepack', label: 'Resource Packs', icon: 'ImageIcon' },
  { id: 'datapack', label: 'Data Packs', icon: 'LayersIcon' },
  { id: 'shader', label: 'Shaders', icon: 'GlobeIcon' },
  { id: 'world', label: 'Worlds', icon: 'GlobeIcon' },
  { id: 'modpack', label: 'Modpacks', icon: 'FolderIcon' }
]

const SORT_OPTIONS = [
  { id: 'relevance', label: 'Relevance' },
  { id: 'downloads', label: 'Most Downloaded' },
  { id: 'follows', label: 'Most Followed' },
  { id: 'newest', label: 'Newest' },
  { id: 'updated', label: 'Recently Updated' }
]

const LOADERS = ['fabric', 'forge', 'neoforge', 'quilt']

// ---------- Sub-components ----------

const SkeletonCard: React.FC = () => (
  <div className="mkt-card mkt-card-skeleton">
    <div className="mkt-card-left">
      <div className="mkt-skeleton mkt-skel-icon" />
      <div className="mkt-card-info">
        <div className="mkt-skeleton mkt-skel-title" />
        <div className="mkt-skeleton mkt-skel-author" />
      </div>
    </div>
    <div className="mkt-card-middle">
      <div className="mkt-skeleton mkt-skel-desc" />
      <div className="mkt-card-tags">
        <div className="mkt-skeleton mkt-skel-tag" />
        <div className="mkt-skeleton mkt-skel-tag" />
        <div className="mkt-skeleton mkt-skel-tag" />
      </div>
    </div>
    <div className="mkt-card-right">
      <div className="mkt-skeleton mkt-skel-btn" />
    </div>
    <div className="mkt-card-stats">
      <div className="mkt-skeleton mkt-skel-stat" />
      <div className="mkt-skeleton mkt-skel-stat" />
      <div className="mkt-skeleton mkt-skel-stat" />
    </div>
  </div>
)

const SearchBar: React.FC<{
  value: string
  onChange: (v: string) => void
  onClear: () => void
}> = ({ value, onChange, onClear }) => (
  <div className="mkt-search-bar">
    <SearchIcon size={20} />
    <input
      type="text"
      className="mkt-search-input"
      placeholder="Search mods, resource packs, shaders..."
      value={value}
      onChange={e => onChange(e.target.value)}
    />
    {value && (
      <button className="mkt-search-clear" onClick={onClear}>
        <CloseIcon size={16} />
      </button>
      )}
    </div>
  )

const CategoryTabs: React.FC<{
  active: string
  onChange: (id: string) => void
}> = ({ active, onChange }) => (
  <div className="mkt-category-tabs">
    {CATEGORIES.map(cat => (
      <button
        key={cat.id}
        className={`mkt-cat-tab ${active === cat.id ? 'active' : ''}`}
        onClick={() => onChange(cat.id)}
      >
        {cat.label}
      </button>
    ))}
  </div>
)

const FilterBar: React.FC<{
  versions: string[]
  selectedVersion: string
  onVersionChange: (v: string) => void
  selectedLoader: string
  onLoaderChange: (l: string) => void
  selectedCategory: string
  onCategoryChange: (c: string) => void
  sortIndex: SortIndex
  onSortChange: (s: SortIndex) => void
  categories: string[]
}> = ({
  versions, selectedVersion, onVersionChange,
  selectedLoader, onLoaderChange,
  selectedCategory, onCategoryChange,
  sortIndex, onSortChange, categories
}) => {
  const [showMore, setShowMore] = useState(false)

  return (
    <div className="mkt-filter-bar">
      <div className="mkt-filter-row">
        <div className="mkt-filter-group">
          <label className="mkt-filter-label">Game Version</label>
          <select
            className="mkt-filter-select"
            value={selectedVersion}
            onChange={e => onVersionChange(e.target.value)}
          >
            <option value="">All Versions</option>
            {versions.slice(0, 15).map(v => (
              <option key={v} value={v}>{v}</option>
            ))}
          </select>
        </div>

        <div className="mkt-filter-group">
          <label className="mkt-filter-label">Mod Loader</label>
          <div className="mkt-loader-pills">
            <button
              className={`mkt-loader-pill ${!selectedLoader ? 'active' : ''}`}
              onClick={() => onLoaderChange('')}
            >All</button>
            {LOADERS.map(l => (
              <button
                key={l}
                className={`mkt-loader-pill ${selectedLoader === l ? 'active' : ''}`}
                onClick={() => onLoaderChange(l)}
              >
                {l.charAt(0).toUpperCase() + l.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <div className="mkt-filter-group">
          <label className="mkt-filter-label">Category</label>
          <select
            className="mkt-filter-select"
            value={selectedCategory}
            onChange={e => onCategoryChange(e.target.value)}
          >
            <option value="">All Categories</option>
            {categories.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div className="mkt-filter-group">
          <label className="mkt-filter-label">Sort By</label>
          <select
            className="mkt-filter-select"
            value={sortIndex}
            onChange={e => onSortChange(e.target.value as SortIndex)}
          >
            {SORT_OPTIONS.map(s => (
              <option key={s.id} value={s.id}>{s.label}</option>
            ))}
          </select>
        </div>
      </div>
    </div>
  )
}

const HorizontalCard: React.FC<{
  hit: SearchHit
  installed: boolean
  hasUpdate: boolean
  onInstall: () => void
  onClick: () => void
}> = ({ hit, installed, hasUpdate, onInstall, onClick }) => {
  const [imgError, setImgError] = useState(false)

  const formatCount = (n: number) => {
    if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`
    if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`
    return n.toString()
  }

  const timeAgo = (date: string) => {
    const diff = Date.now() - new Date(date).getTime()
    const days = Math.floor(diff / 86400000)
    if (days > 365) return `${Math.floor(days / 365)}y`
    if (days > 30) return `${Math.floor(days / 30)}mo`
    if (days > 0) return `${days}d`
    return 'today'
  }

  return (
    <div className="mkt-card" onClick={onClick}>
      <div className="mkt-card-left">
        <div className="mkt-card-icon-wrap">
          {!imgError ? (
            <img
              src={hit.icon_url}
              alt=""
              className="mkt-card-icon"
              loading="lazy"
              onError={() => setImgError(true)}
            />
          ) : (
            <div className="mkt-card-icon-fallback">
              <PackageIcon size={24} />
            </div>
          )}
        </div>
        <div className="mkt-card-info">
          <div className="mkt-card-name-row">
            <h3 className="mkt-card-name">{hit.title}</h3>
            {hit.client_side === 'required' && hit.server_side === 'required' && (
              <span className="mkt-verified-badge" title="Required on both sides">
                <CheckIcon size={12} />
              </span>
            )}
          </div>
          <span className="mkt-card-author">
            <UserIcon size={12} />
            {hit.author}
          </span>
          <p className="mkt-card-desc">{hit.description}</p>
          <div className="mkt-card-meta-tags">
            <span className="mkt-card-loader-badge fabric">Fabric</span>
            <span className="mkt-card-loader-badge forge">Forge</span>
            <span className="mkt-card-loader-badge neoforge">NeoForge</span>
          </div>
        </div>
      </div>

      <div className="mkt-card-actions">
        {installed ? (
          hasUpdate ? (
            <Button variant="primary" size="sm" icon={<UpdateIcon size={14} />} onClick={e => { e.stopPropagation(); onInstall() }}>
              Update
            </Button>
          ) : (
            <div className="mkt-installed-badge">
              <CheckIcon size={14} />
              Installed
            </div>
          )
        ) : (
          <Button variant="primary" size="sm" icon={<DownloadIcon size={14} />} onClick={e => { e.stopPropagation(); onInstall() }}>
            Install
          </Button>
        )}
      </div>

      <div className="mkt-card-stats-row">
        <div className="mkt-stat">
          <DownloadIcon size={13} />
          <span>{formatCount(hit.downloads)}</span>
        </div>
        <div className="mkt-stat">
          <HeartIcon size={13} />
          <span>{formatCount(hit.follows)}</span>
        </div>
        <div className="mkt-stat">
          <ClockIcon size={13} />
          <span>{timeAgo(hit.date_modified)}</span>
        </div>
      </div>
    </div>
  )
}

const InstallModal: React.FC<{
  project: ProjectDetail | null
  version: ProjectVersion | null
  installing: boolean
  progress: number
  status: string
  dependencies: ProjectDetail[]
  onClose: () => void
  onInstall: () => void
  onSelectVersion: (v: string) => void
  versions: ProjectVersion[]
  selectedVersionId: string
}> = ({
  project, version, installing, progress, status,
  dependencies, onClose, onInstall, onSelectVersion,
  versions, selectedVersionId
}) => {
  if (!project) return null

  return (
    <div className="mkt-modal-overlay" onClick={onClose}>
      <div className="mkt-modal" onClick={e => e.stopPropagation()}>
        <button className="mkt-modal-close" onClick={onClose}><CloseIcon size={18} /></button>

        <div className="mkt-modal-header">
          <div className="mkt-modal-icon-wrap">
            <img src={project.icon_url} alt="" className="mkt-modal-icon" />
          </div>
          <div>
            <h2 className="mkt-modal-title">{project.title}</h2>
            <p className="mkt-modal-subtitle">by {project.author}</p>
          </div>
        </div>

        <div className="mkt-modal-body">
          <div className="mkt-modal-section">
            <label className="mkt-filter-label">Version</label>
            <select
              className="mkt-filter-select"
              value={selectedVersionId}
              onChange={e => onSelectVersion(e.target.value)}
              disabled={installing}
            >
              {versions.map(v => (
                <option key={v.id} value={v.id}>
                  {v.version_number} ({v.version_type}) - {v.game_versions.join(', ')}
                </option>
              ))}
            </select>
          </div>

          {version && version.dependencies.length > 0 && (
            <div className="mkt-modal-section">
              <label className="mkt-filter-label">Dependencies</label>
              <div className="mkt-dep-list">
                {version.dependencies.map((dep, i) => {
                  const depProject = dependencies[i]
                  return (
                    <div key={i} className="mkt-dep-item">
                      <PackageIcon size={14} />
                      <span>{depProject?.title || dep.project_id || 'Unknown'}</span>
                      <span className={`mkt-dep-type ${dep.dependency_type}`}>
                        {dep.dependency_type}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {installing && (
            <div className="mkt-modal-section">
              <label className="mkt-filter-label">Installation Progress</label>
              <div className="mkt-modal-progress-bar">
                <div className="mkt-modal-progress-fill" style={{ width: `${progress}%` }} />
              </div>
              <span className="mkt-modal-status">{status}</span>
            </div>
          )}

          {version && (
            <div className="mkt-modal-section">
              <label className="mkt-filter-label">Changelog</label>
              <div
                className="mkt-modal-changelog"
                dangerouslySetInnerHTML={{ __html: version.changelog || 'No changelog available' }}
              />
            </div>
          )}
        </div>

        <div className="mkt-modal-footer">
          <Button variant="ghost" onClick={onClose}>
            {installing ? 'Close' : 'Cancel'}
          </Button>
          {!installing && (
            <Button variant="primary" icon={<DownloadIcon size={16} />} onClick={onInstall}>
              Install
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

const ScreenshotCarousel: React.FC<{
  images: Array<{ url: string; title?: string }>
}> = ({ images }) => {
  const [idx, setIdx] = useState(0)
  const len = images.length
  if (len === 0) return null

  return (
    <div className="mkt-carousel">
      <div className="mkt-carousel-track" style={{ transform: `translateX(-${idx * 100}%)` }}>
        {images.map((img, i) => (
          <div key={i} className="mkt-carousel-slide">
            <img src={img.url} alt={img.title || ''} className="mkt-carousel-img" />
          </div>
        ))}
      </div>
      {len > 1 && (
        <>
          {idx > 0 && <button className="mkt-carousel-btn prev" onClick={() => setIdx(idx - 1)}>‹</button>}
          {idx < len - 1 && <button className="mkt-carousel-btn next" onClick={() => setIdx(idx + 1)}>›</button>}
          <div className="mkt-carousel-dots">
            {images.map((_, i) => (
              <button key={i} className={`mkt-carousel-dot ${i === idx ? 'active' : ''}`} onClick={() => setIdx(i)} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

// ---------- Main Component ----------

const Mods: React.FC = () => {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('mod')
  const [sortIndex, setSortIndex] = useState<SortIndex>('downloads')
  const [selectedVersion, setSelectedVersion] = useState('')
  const [selectedLoader, setSelectedLoader] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')

  const [hits, setHits] = useState<SearchHit[]>([])
  const [loading, setLoading] = useState(true)
  const [availableVersions, setAvailableVersions] = useState<string[]>([])
  const [categories, setCategories] = useState<string[]>([])

  const [installed, setInstalled] = useState<Set<string>>(new Set())
  const [updates, setUpdates] = useState<Set<string>>(new Set())

  const [selectedProject, setSelectedProject] = useState<ProjectDetail | null>(null)
  const [projectVersions, setProjectVersions] = useState<ProjectVersion[]>([])
  const [selectedVersionId, setSelectedVersionId] = useState('')
  const [deps, setDeps] = useState<ProjectDetail[]>([])
  const [installing, setInstalling] = useState(false)
  const [installProgress, setInstallProgress] = useState(0)
  const [installStatus, setInstallStatus] = useState('')
  const [showInstallModal, setShowInstallModal] = useState(false)
  const [detailSidebar, setDetailSidebar] = useState<'description' | 'versions' | 'dependencies'>('description')

  const [featured, setFeatured] = useState<SearchHit[]>([])
  const [trending, setTrending] = useState<SearchHit[]>([])
  const debounceRef = useRef<ReturnType<typeof setTimeout>>()

  const unwrap = (r: any) => (r && r.success !== undefined ? (r.success ? r.data : null) : r)

  const fetchInstalledMods = useCallback(async () => {
    try {
      await window.launcher.mods.scan()
      const r = await window.launcher.mods.getAll()
      const list = unwrap(r)
      if (Array.isArray(list)) {
        const ids = new Set<string>()
        list.forEach((m: any) => {
          if (m.modrinthId) ids.add(m.modrinthId)
          if (m.id) ids.add(m.id)
        })
        setInstalled(ids)
      }
    } catch (err) {
      console.error('Failed to fetch installed mods:', err)
    }
  }, [])

  const fetchVersions = useCallback(async () => {
    const r = await window.launcher.modrinth.getGameVersions()
    const v = unwrap(r)
    if (Array.isArray(v) && v.length > 0) setAvailableVersions(v)
  }, [])

  const fetchCategories = useCallback(async () => {
    const r = await window.launcher.modrinth.getCategories()
    const c = unwrap(r)
    if (Array.isArray(c) && c.length > 0) setCategories(c.map((x: any) => x.name))
  }, [])

  const searchMods = useCallback(async (q: string, cat: string, sort: SortIndex, ver: string, loader: string, catFilter: string) => {
    setLoading(true)
    const facets: string[][] = [[`project_type:${cat}`]]
    if (ver) facets.push([`versions:${ver}`])
    if (loader) facets.push([`categories:${loader}`])
    if (catFilter) facets.push([`categories:${catFilter}`])

    const r = await window.launcher.modrinth.search({ query: q, index: sort, limit: 30, facets })
    const result = unwrap(r)
    if (result && result.hits) setHits(result.hits)
    else setHits([])
    setLoading(false)
  }, [])

  const fetchFeatured = useCallback(async () => {
    const [r1, r2] = await Promise.all([
      window.launcher.modrinth.getFeatured(),
      window.launcher.modrinth.getTrending()
    ])
    const f = unwrap(r1)
    const t = unwrap(r2)
    if (Array.isArray(f) && f.length > 0) setFeatured(f.slice(0, 6))
    if (Array.isArray(t) && t.length > 0) setTrending(t.slice(0, 6))
  }, [])

  const fetchProject = useCallback(async (id: string) => {
    const [r1, r2] = await Promise.all([
      window.launcher.modrinth.getProject(id),
      window.launcher.modrinth.getProjectVersions(id)
    ])
    const proj = unwrap(r1)
    const vers = unwrap(r2)
    if (proj) setSelectedProject(proj)
    if (Array.isArray(vers) && vers.length > 0) {
      setProjectVersions(vers)
      setSelectedVersionId(vers[0].id)
    }
  }, [])

  const fetchDeps = useCallback(async (depIds: string[]) => {
    if (depIds.length === 0) return
    const r = await window.launcher.modrinth.getProjects(depIds)
    const projects = unwrap(r)
    if (Array.isArray(projects)) setDeps(projects)
  }, [])

  useEffect(() => {
    fetchVersions()
    fetchCategories()
    fetchFeatured()
    fetchInstalledMods()
  }, [])

  useEffect(() => {
    const unsub = window.launcher.on('mods:updated', () => {
      fetchInstalledMods()
    })
    return () => unsub?.()
  }, [fetchInstalledMods])

  useEffect(() => {
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      searchMods(search, category, sortIndex, selectedVersion, selectedLoader, selectedCategory)
    }, 300)
    return () => clearTimeout(debounceRef.current)
  }, [search, category, sortIndex, selectedVersion, selectedLoader, selectedCategory])

  const openProject = (slug: string) => {
    fetchProject(slug)
    setDetailSidebar('description')
  }

  const openInstallModal = () => {
    if (!selectedProject) return
    const ver = projectVersions.find(v => v.id === selectedVersionId)
    if (ver) {
      const depIds = ver.dependencies
        .filter(d => d.project_id && d.dependency_type === 'required')
        .map(d => d.project_id!)
      fetchDeps(depIds)
    }
    setShowInstallModal(true)
  }

  const handleInstall = async () => {
    if (!selectedProject) return
    const ver = projectVersions.find(v => v.id === selectedVersionId)
    if (!ver) return

    const primaryFile = ver.files.find(f => f.primary) || ver.files[0]
    if (!primaryFile) return

    setInstalling(true)
    setInstallProgress(0)
    setInstallStatus('Downloading mod file...')

    const progressInterval = setInterval(() => {
      setInstallProgress(prev => Math.min(prev + Math.random() * 12, 90))
    }, 300)

    try {
      const result = await window.launcher.mods.install(
        primaryFile.url,
        primaryFile.filename,
        selectedProject.id,
        ver.id
      )

      clearInterval(progressInterval)

      const modData = unwrap(result)
      if (modData) {
        setInstallProgress(100)
        setInstalled(prev => new Set(prev).add(selectedProject.id))
        setInstallStatus('Installed successfully!')
        setTimeout(() => setShowInstallModal(false), 1200)
      } else {
        setInstallStatus(`Error: ${result?.error?.message || 'Download failed'}`)
      }
    } catch (err: any) {
      clearInterval(progressInterval)
      setInstallStatus(`Error: ${err.message || 'Unknown error'}`)
    } finally {
      setInstalling(false)
    }
  }

  return (
    <PageLayout>
    <div className="mkt-layout">
      {/* Left Sidebar */}
      <div className="mkt-sidebar">
        <div className="mkt-sidebar-section">
          <h4 className="mkt-sidebar-heading">Browse</h4>
          {[
            { id: 'home', label: 'Home', icon: StarIcon },
            { id: 'mod', label: 'Mods', icon: PackageIcon },
            { id: 'resourcepack', label: 'Resource Packs', icon: ImageIcon },
            { id: 'shader', label: 'Shaders', icon: GlobeIcon },
            { id: 'datapack', label: 'Datapacks', icon: LayersIcon },
            { id: 'world', label: 'Worlds', icon: GlobeIcon },
            { id: 'modpack', label: 'Modpacks', icon: FolderIcon }
          ].map(item => (
            <button
              key={item.id}
              className={`mkt-sidebar-item ${category === item.id || (item.id === 'home' && category === 'mod') ? 'active' : ''}`}
              onClick={() => { setCategory(item.id === 'home' ? 'mod' : item.id); setSearch('') }}
            >
              <item.icon size={16} />
              <span>{item.label}</span>
            </button>
          ))}
        </div>
        <div className="mkt-sidebar-section">
          <h4 className="mkt-sidebar-heading">Library</h4>
          <button className="mkt-sidebar-item" onClick={() => navigate('/mods')}>
            <FolderIcon size={16} />
            <span>Installed Content</span>
          </button>
        </div>
        <div className="mkt-sidebar-section">
          <h4 className="mkt-sidebar-heading">Settings</h4>
          <button className="mkt-sidebar-item" onClick={() => navigate('/settings')}>
            <SettingsIcon size={16} />
            <span>Mod Settings</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="mkt-main">
        {/* Top Search */}
        <SearchBar value={search} onChange={setSearch} onClear={() => setSearch('')} />

        {/* Category Tabs */}
        <CategoryTabs active={category} onChange={c => { setCategory(c); setSearch('') }} />

        {/* Filter Bar */}
        <FilterBar
          versions={availableVersions}
          selectedVersion={selectedVersion}
          onVersionChange={setSelectedVersion}
          selectedLoader={selectedLoader}
          onLoaderChange={setSelectedLoader}
          selectedCategory={selectedCategory}
          onCategoryChange={setSelectedCategory}
          sortIndex={sortIndex}
          onSortChange={setSortIndex}
          categories={categories}
        />

        {/* Featured/Trending sections when no search query */}
        {!search && !selectedVersion && !selectedLoader && !selectedCategory && (
          <>
            {featured.length > 0 && (
              <section className="mkt-section">
                <div className="mkt-section-header">
                  <FireIcon size={18} />
                  <h2>Featured Mods</h2>
                </div>
                <div className="mkt-featured-row">
                  {featured.map(hit => (
                    <div
                      key={hit.project_id}
                      className="mkt-featured-card"
                      onClick={() => openProject(hit.project_id)}
                    >
                      <div className="mkt-featured-icon">
                        <img
                          src={hit.icon_url}
                          alt=""
                          loading="lazy"
                          onError={e => { (e.target as HTMLImageElement).style.display = 'none' }}
                        />
                      </div>
                      <h4>{hit.title}</h4>
                      <p>{hit.description?.slice(0, 60)}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {trending.length > 0 && (
              <section className="mkt-section">
                <div className="mkt-section-header">
                  <FireIcon size={18} />
                  <h2>Trending</h2>
                </div>
                <div className="mkt-featured-row">
                  {trending.map(hit => (
                    <div
                      key={hit.project_id}
                      className="mkt-featured-card"
                      onClick={() => openProject(hit.project_id)}
                    >
                      <div className="mkt-featured-icon">
                        <img
                          src={hit.icon_url}
                          alt=""
                          loading="lazy"
                          onError={e => { (e.target as HTMLImageElement).style.display = 'none' }}
                        />
                      </div>
                      <h4>{hit.title}</h4>
                      <p>{hit.description?.slice(0, 60)}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}

        {/* Results */}
        <section className="mkt-section">
          <div className="mkt-section-header">
            <PackageIcon size={18} />
            <h2>{search ? `Results for "${search}"` : `${CATEGORIES.find(c => c.id === category)?.label || 'Mods'}`}</h2>
            {!loading && <span className="mkt-result-count">{hits.length} projects</span>}
          </div>

          <div className="mkt-card-list">
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => <SkeletonCard key={i} />)
            ) : hits.length === 0 ? (
              <div className="mkt-empty">
                <SearchIcon size={32} />
                <h3>No results found</h3>
                <p>Try adjusting your search or filters</p>
              </div>
            ) : (
              hits.map(hit => (
                <HorizontalCard
                  key={hit.project_id}
                  hit={hit}
                  installed={installed.has(hit.project_id)}
                  hasUpdate={updates.has(hit.project_id)}
                  onInstall={() => { openProject(hit.project_id); setTimeout(openInstallModal, 300) }}
                  onClick={() => openProject(hit.project_id)}
                />
              ))
            )}
          </div>
        </section>
      </div>

      {/* Project Detail Side Panel */}
      {selectedProject && !showInstallModal && (
        <div className="mkt-detail-panel">
          <button className="mkt-detail-close" onClick={() => setSelectedProject(null)}>
            <CloseIcon size={18} />
          </button>

          <div className="mkt-detail-header">
            <div className="mkt-detail-icon-wrap">
              <img src={selectedProject.icon_url} alt="" className="mkt-detail-icon" />
            </div>
            <h2 className="mkt-detail-title">{selectedProject.title}</h2>
            <p className="mkt-detail-author">by {selectedProject.author}</p>
            <div className="mkt-detail-stats">
              <span><DownloadIcon size={14} /> {selectedProject.downloads.toLocaleString()} downloads</span>
              <span><HeartIcon size={14} /> {selectedProject.follows.toLocaleString()} followers</span>
            </div>
            <div className="mkt-detail-loaders">
              {selectedProject.loaders.map(l => (
                <span key={l} className={`mkt-card-loader-badge ${l}`}>{l}</span>
              ))}
            </div>
            <Button
              variant="primary"
              size="md"
              icon={<DownloadIcon size={16} />}
              onClick={openInstallModal}
              style={{ width: '100%', marginTop: 12 }}
            >
              Install
            </Button>
          </div>

          <div className="mkt-detail-tabs">
            <button
              className={`mkt-detail-tab ${detailSidebar === 'description' ? 'active' : ''}`}
              onClick={() => setDetailSidebar('description')}
            >Description</button>
            <button
              className={`mkt-detail-tab ${detailSidebar === 'versions' ? 'active' : ''}`}
              onClick={() => setDetailSidebar('versions')}
            >Versions ({projectVersions.length})</button>
            <button
              className={`mkt-detail-tab ${detailSidebar === 'dependencies' ? 'active' : ''}`}
              onClick={() => setDetailSidebar('dependencies')}
            >Dependencies</button>
          </div>

          <div className="mkt-detail-body">
            {detailSidebar === 'description' && (
              <div className="mkt-detail-description">
                {selectedProject.gallery && selectedProject.gallery.length > 0 && (
                  <ScreenshotCarousel images={selectedProject.gallery} />
                )}
                <div dangerouslySetInnerHTML={{ __html: selectedProject.body }} />
              </div>
            )}
            {detailSidebar === 'versions' && (
              <div className="mkt-detail-versions">
                {projectVersions.map(v => (
                  <div
                    key={v.id}
                    className={`mkt-version-item ${v.id === selectedVersionId ? 'selected' : ''}`}
                    onClick={() => setSelectedVersionId(v.id)}
                  >
                    <div className="mkt-version-top">
                      <span className={`mkt-version-badge ${v.version_type}`}>{v.version_type}</span>
                      <strong>{v.version_number}</strong>
                      <span className="mkt-version-date">{new Date(v.date_published).toLocaleDateString()}</span>
                    </div>
                    <div className="mkt-version-meta">
                      <span>{v.game_versions.join(', ')}</span>
                      <span>{v.loaders.join(', ')}</span>
                      <span>{v.downloads.toLocaleString()} DL</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {detailSidebar === 'dependencies' && (
              <div className="mkt-detail-deps">
                {deps.length === 0 ? (
                  <p style={{ color: 'var(--text-secondary)', padding: 16 }}>No dependencies</p>
                ) : (
                  deps.map(d => (
                    <div key={d.id} className="mkt-dep-project">
                      <img src={d.icon_url} alt="" className="mkt-dep-icon" />
                      <div>
                        <strong>{d.title}</strong>
                        <p>{d.description?.slice(0, 80)}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Install Modal */}
      {showInstallModal && (
        <InstallModal
          project={selectedProject}
          version={projectVersions.find(v => v.id === selectedVersionId) || null}
          installing={installing}
          progress={installProgress}
          status={installStatus}
          dependencies={deps}
          onClose={() => { setShowInstallModal(false); setInstalling(false); setInstallProgress(0) }}
          onInstall={handleInstall}
          onSelectVersion={setSelectedVersionId}
          versions={projectVersions}
          selectedVersionId={selectedVersionId}
        />
      )}
    </div>
    </PageLayout>
  )
}

export default Mods
