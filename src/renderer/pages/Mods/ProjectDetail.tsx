import React, { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import Button from '../../components/Button/Button'
import {
  DownloadIcon, HeartIcon, ClockIcon, PackageIcon,
  CloseIcon, ChevronLeft, ExternalIcon, CheckIcon,
  AlertIcon
} from '../../utils/icons'
import './ProjectDetail.css'
import PageLayout from '../../components/PageLayout/PageLayout'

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

const ScreenshotCarousel: React.FC<{
  images: Array<{ url: string; title?: string }>
}> = ({ images }) => {
  const [idx, setIdx] = useState(0)
  const len = images.length
  if (len === 0) return null

  return (
    <div className="pdetail-carousel">
      <div className="pdetail-carousel-track" style={{ transform: `translateX(-${idx * 100}%)` }}>
        {images.map((img, i) => (
          <div key={i} className="pdetail-carousel-slide">
            <img src={img.url} alt={img.title || ''} className="pdetail-carousel-img" />
          </div>
        ))}
      </div>
      {len > 1 && (
        <>
          {idx > 0 && <button className="pdetail-carousel-btn prev" onClick={() => setIdx(idx - 1)}>‹</button>}
          {idx < len - 1 && <button className="pdetail-carousel-btn next" onClick={() => setIdx(idx + 1)}>›</button>}
          <div className="pdetail-carousel-dots">
            {images.map((_, i) => (
              <button key={i} className={`pdetail-carousel-dot ${i === idx ? 'active' : ''}`} onClick={() => setIdx(i)} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

const ProjectDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>()
  const navigate = useNavigate()
  const [project, setProject] = useState<ProjectDetail | null>(null)
  const [versions, setVersions] = useState<ProjectVersion[]>([])
  const [selectedVersionId, setSelectedVersionId] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tab, setTab] = useState<'description' | 'versions' | 'dependencies'>('description')

  const unwrap = (r: any) => r?.success ? r.data : r

  const fetchProject = useCallback(async () => {
    if (!slug) return
    setLoading(true)
    setError('')
    try {
      const [r1, r2] = await Promise.all([
        window.launcher.modrinth.getProject(slug),
        window.launcher.modrinth.getProjectVersions(slug)
      ])
      const proj = unwrap(r1)
      const vers = unwrap(r2)
      if (!proj) { setError('Project not found'); return }
      setProject(proj)
      if (Array.isArray(vers) && vers.length > 0) {
        setVersions(vers)
        setSelectedVersionId(vers[0].id)
      }
    } catch {
      setError('Failed to load project')
    }
    setLoading(false)
  }, [slug])

  useEffect(() => { fetchProject() }, [fetchProject])

  const formatCount = (n: number) => {
    if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`
    if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`
    return n.toString()
  }

  if (loading) {
    return (
      <PageLayout>
      <div className="pdetail-page">
        <div className="pdetail-loading">
          <div className="spinner spinner-lg" />
          <p>Loading project...</p>
        </div>
      </div>
      </PageLayout>
    )
  }

  if (error || !project) {
    return (
      <PageLayout>
      <div className="pdetail-page">
        <div className="pdetail-error">
          <AlertIcon size={32} />
          <h2>{error || 'Project not found'}</h2>
          <Button variant="ghost" onClick={() => navigate('/mods')}>Back to Marketplace</Button>
        </div>
      </div>
      </PageLayout>
    )
  }

  const selectedVersion = versions.find(v => v.id === selectedVersionId)

  return (
    <PageLayout>
    <div className="pdetail-page">
      <div className="pdetail-nav">
        <button className="pdetail-back" onClick={() => navigate('/mods')}>
          <ChevronLeft size={18} />
          <span>Back to Marketplace</span>
        </button>
      </div>

      <div className="pdetail-layout">
        <div className="pdetail-main">
          <div className="pdetail-header">
            <div className="pdetail-icon-wrap">
              <img src={project.icon_url} alt="" className="pdetail-icon" />
            </div>
            <div className="pdetail-header-info">
              <h1 className="pdetail-title">{project.title}</h1>
              <p className="pdetail-author">by {project.author}</p>
              <p className="pdetail-desc">{project.description}</p>
              <div className="pdetail-meta">
                <span><DownloadIcon size={14} /> {formatCount(project.downloads)} downloads</span>
                <span><HeartIcon size={14} /> {formatCount(project.follows)} followers</span>
                <span><ClockIcon size={14} /> Updated {new Date(project.date_modified).toLocaleDateString()}</span>
              </div>
              <div className="pdetail-loaders">
                {project.loaders.map(l => (
                  <span key={l} className={`pdetail-loader-badge ${l}`}>{l}</span>
                ))}
                {project.game_versions.slice(0, 5).map(v => (
                  <span key={v} className="pdetail-version-tag">{v}</span>
                ))}
                {project.game_versions.length > 5 && (
                  <span className="pdetail-version-tag">+{project.game_versions.length - 5}</span>
                )}
              </div>
              <div className="pdetail-actions">
                <Button variant="primary" size="md" icon={<DownloadIcon size={16} />}>
                  Install
                </Button>
                <Button variant="ghost" size="md" icon={<ExternalIcon size={16} />}>
                  View on Modrinth
                </Button>
              </div>
            </div>
          </div>

          <div className="pdetail-tabs">
            <button className={`pdetail-tab ${tab === 'description' ? 'active' : ''}`} onClick={() => setTab('description')}>Description</button>
            <button className={`pdetail-tab ${tab === 'versions' ? 'active' : ''}`} onClick={() => setTab('versions')}>Versions ({versions.length})</button>
            <button className={`pdetail-tab ${tab === 'dependencies' ? 'active' : ''}`} onClick={() => setTab('dependencies')}>Dependencies</button>
          </div>

          <div className="pdetail-body">
            {tab === 'description' && (
              <div className="pdetail-description">
                {project.gallery && project.gallery.length > 0 && (
                  <ScreenshotCarousel images={project.gallery} />
                )}
                <div className="pdetail-body-text" dangerouslySetInnerHTML={{ __html: project.body }} />
              </div>
            )}
            {tab === 'versions' && (
              <div className="pdetail-versions">
                {versions.map(v => (
                  <div
                    key={v.id}
                    className={`pdetail-version-item ${v.id === selectedVersionId ? 'selected' : ''}`}
                    onClick={() => setSelectedVersionId(v.id)}
                  >
                    <div className="pdetail-version-top">
                      <span className={`pdetail-version-badge ${v.version_type}`}>{v.version_type}</span>
                      <strong>{v.version_number}</strong>
                      <span className="pdetail-version-name">{v.name}</span>
                      <span className="pdetail-version-date">{new Date(v.date_published).toLocaleDateString()}</span>
                    </div>
                    <div className="pdetail-version-meta">
                      <span>{v.game_versions.join(', ')}</span>
                      <span>{v.loaders.join(', ')}</span>
                      <span>{v.downloads.toLocaleString()} downloads</span>
                      <span>{v.files.find(f => f.primary)?.filename || v.files[0]?.filename || ''}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {tab === 'dependencies' && (
              <div className="pdetail-deps">
                {selectedVersion?.dependencies && selectedVersion.dependencies.length > 0 ? (
                  selectedVersion.dependencies.map((dep, i) => (
                    <div key={i} className="pdetail-dep-item">
                      <PackageIcon size={16} />
                      <span>{dep.project_id || 'Unknown'}</span>
                      <span className={`pdetail-dep-type ${dep.dependency_type}`}>{dep.dependency_type}</span>
                    </div>
                  ))
                ) : (
                  <p className="pdetail-deps-empty">No dependencies for this version</p>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="pdetail-sidebar">
          <div className="pdetail-sidebar-card">
            <h3>Project Info</h3>
            <div className="pdetail-sidebar-row">
              <span>License</span>
              <span>{project.license?.name || project.license?.id || 'Not specified'}</span>
            </div>
            <div className="pdetail-sidebar-row">
              <span>Client Side</span>
              <span className={`pdetail-side ${project.client_side}`}>{project.client_side}</span>
            </div>
            <div className="pdetail-sidebar-row">
              <span>Server Side</span>
              <span className={`pdetail-side ${project.server_side}`}>{project.server_side}</span>
            </div>
            <div className="pdetail-sidebar-row">
              <span>Created</span>
              <span>{new Date(project.date_created).toLocaleDateString()}</span>
            </div>
            <div className="pdetail-sidebar-row">
              <span>Updated</span>
              <span>{new Date(project.date_modified).toLocaleDateString()}</span>
            </div>
            <div className="pdetail-sidebar-row">
              <span>Categories</span>
              <span>{project.categories?.join(', ') || 'None'}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
    </PageLayout>
  )
}

export default ProjectDetailPage
