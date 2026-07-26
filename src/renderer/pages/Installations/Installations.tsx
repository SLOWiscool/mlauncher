import React, { useCallback, useEffect, useState } from 'react'
import Button from '../../components/Button/Button'
import Modal from '../../components/Modal/Modal'
import Select from '../../components/Select/Select'
import Slider from '../../components/Slider/Slider'
import PageLayout from '../../components/PageLayout/PageLayout'
import { ClockIcon, EditIcon, PlayIcon, PlusIcon, TrashIcon } from '../../utils/icons'
import { errorMessage, unwrapIpc } from '../../utils/ipc'
import './Installations.css'

type Loader = 'fabric' | 'forge' | 'neoforge'

interface Installation {
  id: string
  name: string
  minecraftVersion: string
  versionId: string
  modLoader: { type: Loader; version: string } | null
  javaArgs: string[]
  minMemory: number
  maxMemory: number
  resolution: { width: number; height: number }
  gameDir: string | null
  lastPlayed: string | null
  playTime: number
  iconKey: string
}

const LOADER_OPTIONS = [
  { value: 'none', label: 'Vanilla' },
  { value: 'fabric', label: 'Fabric' },
  { value: 'forge', label: 'Forge' },
  { value: 'neoforge', label: 'NeoForge' }
]

const formatTime = (milliseconds: number) => {
  const minutes = Math.round(milliseconds / 60000)
  return minutes < 60 ? `${minutes}m` : `${Math.floor(minutes / 60)}h ${minutes % 60}m`
}

const Installations: React.FC = () => {
  const [installations, setInstallations] = useState<Installation[]>([])
  const [selectedId, setSelectedId] = useState('')
  const [versionOptions, setVersionOptions] = useState([{ value: '1.21.1', label: '1.21.1' }])
  const [showModal, setShowModal] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [launchingId, setLaunchingId] = useState('')
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [form, setForm] = useState({ name: '', version: '1.21.1', loader: 'none', maxMemory: 4096 })

  const load = useCallback(async () => {
    const [allResponse, selectedResponse] = await Promise.all([
      window.launcher.installations.getAll(),
      window.launcher.installations.getSelected()
    ])
    const all = unwrapIpc<Installation[]>(allResponse) || []
    const selected = unwrapIpc<Installation | null>(selectedResponse)
    setInstallations(all)
    setSelectedId(selected?.id || '')
  }, [])

  useEffect(() => {
    void load().catch((loadError) => setError(errorMessage(loadError)))
    window.launcher.minecraft.fetchManifest()
      .then(() => window.launcher.minecraft.getVersions('release'))
      .then((response) => {
        const versions = unwrapIpc<Array<{ id: string }>>(response)
        if (versions.length) {
          setVersionOptions(versions.map((version) => ({ value: version.id, label: version.id })))
          setForm((current) => ({ ...current, version: versions[0].id }))
        }
      })
      .catch((versionError) => setError(errorMessage(versionError)))

    const removeInstall = window.launcher.on('install:progress', (progress) => {
      if (progress?.message) setStatus(progress.message)
    })
    const removeLoader = window.launcher.on('modloaders:install:status', (message) => {
      if (typeof message === 'string') setStatus(message)
    })
    return () => {
      removeInstall?.()
      removeLoader?.()
    }
  }, [load])

  const openNew = () => {
    setEditingId(null)
    setForm({ name: '', version: versionOptions[0]?.value || '1.21.1', loader: 'none', maxMemory: 4096 })
    setShowModal(true)
  }

  const openEdit = (installation: Installation) => {
    setEditingId(installation.id)
    setForm({
      name: installation.name,
      version: installation.minecraftVersion || installation.versionId,
      loader: installation.modLoader?.type || 'none',
      maxMemory: installation.maxMemory
    })
    setShowModal(true)
  }

  const save = async () => {
    if (!form.name.trim()) return
    setSaving(true)
    setError('')
    try {
      let modLoader: Installation['modLoader'] = null
      if (form.loader !== 'none') {
        const version = unwrapIpc<string | null>(
          await window.launcher.modloaders.getLatest(form.loader, form.version)
        )
        if (!version) throw new Error(`No ${form.loader} build supports Minecraft ${form.version}`)
        modLoader = { type: form.loader as Loader, version }
      }

      if (editingId) {
        unwrapIpc(await window.launcher.installations.update(editingId, {
          name: form.name.trim(),
          minecraftVersion: form.version,
          versionId: form.version,
          modLoader,
          maxMemory: form.maxMemory
        }))
      } else {
        unwrapIpc(await window.launcher.installations.create({
          name: form.name.trim(),
          minecraftVersion: form.version,
          versionId: form.version,
          modLoader,
          javaArgs: [],
          minMemory: 1024,
          maxMemory: form.maxMemory,
          resolution: { width: 1280, height: 720 },
          gameDir: null,
          lastPlayed: null,
          playTime: 0,
          iconKey: form.loader
        }))
      }

      setShowModal(false)
      await load()
    } catch (saveError) {
      setError(errorMessage(saveError))
    } finally {
      setSaving(false)
    }
  }

  const select = async (installation: Installation) => {
    unwrapIpc(await window.launcher.installations.select(installation.id))
    setSelectedId(installation.id)
  }

  const remove = async (installation: Installation) => {
    if (!window.confirm(`Remove "${installation.name}" from MLauncher? Its game files will be kept.`)) return
    try {
      unwrapIpc(await window.launcher.installations.delete(installation.id))
      await load()
    } catch (removeError) {
      setError(errorMessage(removeError))
    }
  }

  const play = async (installation: Installation) => {
    setLaunchingId(installation.id)
    setStatus(`Preparing ${installation.name}…`)
    setError('')
    try {
      unwrapIpc(await window.launcher.installations.launch(installation.id))
      setStatus('Minecraft is running')
      await load()
    } catch (launchError) {
      setError(errorMessage(launchError))
      setStatus('')
    } finally {
      setLaunchingId('')
    }
  }

  return (
    <PageLayout>
      <div className="installations page-enter">
        <header className="installations-header">
          <div>
            <span className="installations-eyebrow">LIBRARY</span>
            <h1 className="installations-title">Instances</h1>
            <p className="installations-subtitle">Separate game folders for Vanilla, Fabric, Forge, and NeoForge.</p>
          </div>
          <Button variant="primary" icon={<PlusIcon size={16} />} onClick={openNew}>New instance</Button>
        </header>

        {error && <div className="installations-error">{error}</div>}
        {status && <div className="installations-status"><i />{status}</div>}

        <div className="installations-grid">
          {installations.map((installation) => (
            <div
              key={installation.id}
              className={`installation-card ${selectedId === installation.id ? 'selected' : ''}`}
              onClick={() => void select(installation)}
            >
              <div className="installation-card-top">
                <div className={`installation-icon ${installation.modLoader?.type || 'vanilla'}`}>
                  {(installation.modLoader?.type || 'V').slice(0, 1).toUpperCase()}
                </div>
                <div className="installation-info">
                  <span className="installation-name">{installation.name}</span>
                  <span className="installation-version">
                    {installation.minecraftVersion || installation.versionId} · {installation.modLoader?.type || 'Vanilla'}
                  </span>
                </div>
                {selectedId === installation.id && <span className="installation-selected">Selected</span>}
              </div>
              <div className="installation-details">
                <div className="installation-detail"><span>Memory</span><span>{(installation.maxMemory / 1024).toFixed(1)} GB</span></div>
                <div className="installation-detail"><span>Resolution</span><span>{installation.resolution.width} × {installation.resolution.height}</span></div>
                <div className="installation-detail">
                  <span><ClockIcon size={12} /> Playtime</span>
                  <span>{formatTime(installation.playTime || 0)}</span>
                </div>
              </div>
              <div className="installation-actions" onClick={(event) => event.stopPropagation()}>
                <Button
                  variant="primary"
                  size="sm"
                  icon={<PlayIcon size={14} />}
                  disabled={Boolean(launchingId)}
                  onClick={() => void play(installation)}
                >
                  {launchingId === installation.id ? 'Preparing…' : 'Play'}
                </Button>
                <Button variant="ghost" size="sm" icon={<EditIcon size={14} />} onClick={() => openEdit(installation)}>Edit</Button>
                <Button variant="ghost" size="sm" icon={<TrashIcon size={14} />} onClick={() => void remove(installation)}>Remove</Button>
              </div>
            </div>
          ))}

          {installations.length === 0 && (
            <button className="installations-empty" onClick={openNew}>
              <span>＋</span>
              <strong>Create your first instance</strong>
              <small>Pick a Minecraft version and optional mod loader.</small>
            </button>
          )}
        </div>

        <Modal isOpen={showModal} onClose={() => !saving && setShowModal(false)} title={editingId ? 'Edit instance' : 'Create instance'}>
          <div className="installation-form">
            <div className="installation-form-field">
              <label className="installation-form-label" htmlFor="instance-name">Name</label>
              <input
                id="instance-name"
                className="installation-form-input"
                value={form.name}
                onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                placeholder="My Minecraft"
                autoFocus
              />
            </div>
            <Select label="Minecraft version" value={form.version} options={versionOptions} onChange={(version) => setForm((current) => ({ ...current, version }))} />
            <Select label="Mod loader" value={form.loader} options={LOADER_OPTIONS} onChange={(loader) => setForm((current) => ({ ...current, loader }))} />
            <Slider
              label="Maximum memory"
              value={form.maxMemory}
              min={2048}
              max={16384}
              step={512}
              onChange={(maxMemory) => setForm((current) => ({ ...current, maxMemory }))}
              formatValue={(value) => `${(value / 1024).toFixed(1)} GB`}
            />
            <div className="installation-form-actions">
              <Button variant="secondary" onClick={() => setShowModal(false)}>Cancel</Button>
              <Button variant="primary" disabled={saving || !form.name.trim()} onClick={save}>
                {saving ? 'Checking compatibility…' : editingId ? 'Save changes' : 'Create instance'}
              </Button>
            </div>
          </div>
        </Modal>
      </div>
    </PageLayout>
  )
}

export default Installations
