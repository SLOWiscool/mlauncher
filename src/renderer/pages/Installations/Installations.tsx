import React, { useState } from 'react'
import Card from '../../components/Card/Card'
import Button from '../../components/Button/Button'
import Modal from '../../components/Modal/Modal'
import Select from '../../components/Select/Select'
import Slider from '../../components/Slider/Slider'
import { PlusIcon, EditIcon, TrashIcon, PlayIcon, FolderIcon, ClockIcon } from '../../utils/icons'
import { MOCK_INSTALLATIONS, MOCK_VERSIONS, RESOLUTIONS } from '../../utils/constants'
import type { Installation } from '../../utils/types'
import './Installations.css'
import PageLayout from '../../components/PageLayout/PageLayout'

const MOD_LOADER_OPTIONS = [
  { value: 'none', label: 'None (Vanilla)' },
  { value: 'fabric', label: 'Fabric' },
  { value: 'forge', label: 'Forge' },
  { value: 'neoforge', label: 'NeoForge' }
]

const formatTime = (ms: number) => {
  const hours = Math.floor(ms / 3600000)
  const minutes = Math.floor((ms % 3600000) / 60000)
  if (hours > 0) return `${hours}h ${minutes}m`
  return `${minutes}m`
}

const Installations: React.FC = () => {
  const [installations, setInstallations] = useState<Installation[]>(MOCK_INSTALLATIONS)
  const [showModal, setShowModal] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [versionOptions, setVersionOptions] = useState<Array<{ value: string; label: string }>>([
    { value: '1.21.1', label: '1.21.1' }
  ])
  const [formData, setFormData] = useState({
    name: '', version: '1.21.1', modLoader: 'none', maxRam: 4096
  })

  const unwrap = (r: any) => (r && r.success !== undefined ? (r.success ? r.data : null) : r)

  useEffect(() => {
    let isMounted = true
    const loadVersions = async () => {
      try {
        await window.launcher.minecraft.fetchManifest()
        const res = await window.launcher.minecraft.getVersions()
        const data = unwrap(res)
        if (isMounted && Array.isArray(data) && data.length > 0) {
          setVersionOptions(data.map((v: any) => ({ value: v.id, label: `${v.id} (${v.type})` })))
        }
      } catch (err) {
        console.error('Failed to load version options:', err)
      }
    }
    loadVersions()
    return () => { isMounted = false }
  }, [])

  const openNew = () => {
    setEditingId(null)
    setFormData({ name: '', version: versionOptions[0]?.value || '1.21.1', modLoader: 'none', maxRam: 4096 })
    setShowModal(true)
  }

  const openEdit = (inst: Installation) => {
    setEditingId(inst.id)
    setFormData({
      name: inst.name,
      version: inst.versionId,
      modLoader: inst.modLoader ?? 'none',
      maxRam: inst.maxRam
    })
    setShowModal(true)
  }

  const handleSave = () => {
    if (editingId) {
      setInstallations(prev => prev.map(i =>
        i.id === editingId ? { ...i, name: formData.name, versionId: formData.version, modLoader: formData.modLoader === 'none' ? null : formData.modLoader as any, maxRam: formData.maxRam } : i
      ))
    } else {
      setInstallations(prev => [...prev, {
        id: String(Date.now()),
        name: formData.name,
        versionId: formData.version,
        javaPath: '',
        minRam: 1024,
        maxRam: formData.maxRam,
        resolution: { width: 1920, height: 1080 },
        modLoader: formData.modLoader === 'none' ? null : formData.modLoader as any,
        lastPlayed: undefined,
        totalPlayTime: 0
      }])
    }
    setShowModal(false)
  }

  const handleDelete = (id: string) => {
    setInstallations(prev => prev.filter(i => i.id !== id))
  }

  const handlePlayInstallation = async (inst: Installation) => {
    try {
      await window.launcher.minecraft.installVersion(inst.versionId)
      const accountRes = await window.launcher.auth.getActiveAccount()
      const account = unwrap(accountRes) || {
        uuid: '00000000-0000-0000-0000-000000000000',
        username: 'Player',
        accessToken: '0',
        type: 'offline'
      }
      await window.launcher.launch.launchSimple(
        inst.versionId,
        account,
        { max: inst.maxRam, min: inst.minRam || 1024 },
        inst.resolution || { width: 1920, height: 1080 }
      )
    } catch (err) {
      console.error('Launch failed for installation:', err)
    }
  }

  return (
    <PageLayout>
    <div className="installations page-enter">
      <div className="installations-header">
        <div>
          <h1 className="installations-title">Installations</h1>
          <p className="installations-subtitle">Manage your Minecraft installations</p>
        </div>
        <Button variant="primary" icon={<PlusIcon size={16} />} onClick={openNew}>
          New Installation
        </Button>
      </div>

      <div className="installations-grid">
        {installations.map((inst) => (
          <Card key={inst.id} padding="md" className="installation-card">
            <div className="installation-card-top">
              <div className="installation-icon">
                <FolderIcon size={24} />
              </div>
              <div className="installation-info">
                <span className="installation-name">{inst.name}</span>
                <span className="installation-version">
                  {inst.versionId}
                  {inst.modLoader && ` (${inst.modLoader})`}
                </span>
              </div>
            </div>
            <div className="installation-details">
              <div className="installation-detail">
                <span>RAM</span>
                <span>{inst.maxRam >= 1024 ? `${inst.maxRam / 1024} GB` : `${inst.maxRam} MB`}</span>
              </div>
              <div className="installation-detail">
                <span>Resolution</span>
                <span>{inst.resolution.width}×{inst.resolution.height}</span>
              </div>
              {inst.lastPlayed && (
                <div className="installation-detail">
                  <ClockIcon size={12} />
                  <span>{formatTime(inst.totalPlayTime || 0)} played</span>
                </div>
              )}
            </div>
            <div className="installation-actions">
              <Button variant="ghost" size="sm" icon={<PlayIcon size={14} />} onClick={() => handlePlayInstallation(inst)}>
                Play
              </Button>
              <Button variant="ghost" size="sm" icon={<EditIcon size={14} />} onClick={() => openEdit(inst)}>
                Edit
              </Button>
              <Button variant="ghost" size="sm" icon={<TrashIcon size={14} />} onClick={() => handleDelete(inst.id)}>
                Delete
              </Button>
            </div>
          </Card>
        ))}
      </div>

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editingId ? 'Edit Installation' : 'New Installation'}
      >
        <div className="installation-form">
          <div className="installation-form-field">
            <label className="installation-form-label">Name</label>
            <input
              className="installation-form-input"
              value={formData.name}
              onChange={e => setFormData(prev => ({ ...prev, name: e.target.value }))}
              placeholder="My Installation"
            />
          </div>
          <div className="installation-form-field">
            <Select
              label="Version"
              value={formData.version}
              options={versionOptions}
              onChange={v => setFormData(prev => ({ ...prev, version: v }))}
            />
          </div>
          <div className="installation-form-field">
            <Select
              label="Mod Loader"
              value={formData.modLoader}
              options={MOD_LOADER_OPTIONS}
              onChange={v => setFormData(prev => ({ ...prev, modLoader: v }))}
            />
          </div>
          <div className="installation-form-field">
            <Slider
              label="Max RAM"
              value={formData.maxRam}
              min={512}
              max={16384}
              step={256}
              onChange={v => setFormData(prev => ({ ...prev, maxRam: v }))}
              formatValue={(v) => v >= 1024 ? `${(v / 1024).toFixed(1)} GB` : `${v} MB`}
            />
          </div>
          <div className="installation-form-actions">
            <Button variant="secondary" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleSave} disabled={!formData.name}>
              {editingId ? 'Save Changes' : 'Create'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
    </PageLayout>
  )
}

export default Installations
