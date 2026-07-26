import React from 'react'
import Card from '../../components/Card/Card'
import ProgressBar from '../../components/ProgressBar/ProgressBar'
import Button from '../../components/Button/Button'
import { DownloadIcon, TrashIcon } from '../../utils/icons'
import type { DownloadItem } from '../../utils/types'
import './Downloads.css'
import PageLayout from '../../components/PageLayout/PageLayout'

const MOCK_DOWNLOADS: DownloadItem[] = [
  { id: '1', name: '1.21 Client', type: 'version', progress: 100, size: 52428800, downloaded: 52428800, speed: 0, status: 'completed' },
  { id: '2', name: 'Assets (1.21)', type: 'asset', progress: 100, size: 104857600, downloaded: 104857600, speed: 0, status: 'completed' },
  { id: '3', name: 'Fabric Loader 0.15.11', type: 'library', progress: 45, size: 8388608, downloaded: 3774874, speed: 2500000, status: 'downloading' },
  { id: '4', name: 'Sodium 0.5.8', type: 'mod', progress: 0, size: 2097152, downloaded: 0, speed: 0, status: 'queued' }
]

const formatSize = (bytes: number) => {
  if (bytes >= 1073741824) return `${(bytes / 1073741824).toFixed(2)} GB`
  if (bytes >= 1048576) return `${(bytes / 1048576).toFixed(1)} MB`
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${bytes} B`
}

const formatSpeed = (bytesPerSec: number) => {
  if (bytesPerSec === 0) return ''
  return `${formatSize(bytesPerSec)}/s`
}

const typeLabels: Record<string, string> = {
  version: 'Game Version',
  asset: 'Asset',
  library: 'Library',
  mod: 'Mod',
  java: 'Java Runtime'
}

const Downloads: React.FC = () => {
  const [downloads] = React.useState(MOCK_DOWNLOADS)

  const activeDownloads = downloads.filter(d => d.status === 'downloading' || d.status === 'queued')
  const completedDownloads = downloads.filter(d => d.status === 'completed')

  return (
    <PageLayout>
    <div className="downloads page-enter">
      <div className="downloads-header">
        <div>
          <h1 className="downloads-title">Downloads</h1>
          <p className="downloads-subtitle">Track your active and completed downloads</p>
        </div>
      </div>

      {activeDownloads.length > 0 && (
        <div className="downloads-section">
          <h2 className="downloads-section-title">Active Downloads</h2>
          <div className="downloads-list">
            {activeDownloads.map(dl => (
              <Card key={dl.id} padding="md" className="download-item">
                <div className="download-item-top">
                  <div className="download-item-icon">
                    <DownloadIcon size={20} />
                  </div>
                  <div className="download-item-info">
                    <span className="download-item-name">{dl.name}</span>
                    <span className="download-item-type">{typeLabels[dl.type]}</span>
                  </div>
                  <span className="download-item-speed">{formatSpeed(dl.speed)}</span>
                </div>
                <ProgressBar
                  progress={dl.progress}
                  showPercentage
                  variant={dl.status === 'downloading' ? 'accent' : 'default'}
                />
                <div className="download-item-bottom">
                  <span className="download-item-size">
                    {formatSize(dl.downloaded)} / {formatSize(dl.size)}
                  </span>
                  <span className="download-item-status">
                    {dl.status === 'downloading' ? 'Downloading...' : 'Queued'}
                  </span>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      <div className="downloads-section">
        <h2 className="downloads-section-title">Completed</h2>
        {completedDownloads.length > 0 ? (
          <div className="downloads-list">
            {completedDownloads.map(dl => (
              <Card key={dl.id} padding="md" className="download-item download-completed">
                <div className="download-item-top">
                  <div className="download-item-icon completed-icon">
                    <DownloadIcon size={20} />
                  </div>
                  <div className="download-item-info">
                    <span className="download-item-name">{dl.name}</span>
                    <span className="download-item-type">{typeLabels[dl.type]}</span>
                  </div>
                  <span className="download-item-completed-badge">Done</span>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Card padding="lg" className="downloads-empty">
            <p>No downloads yet</p>
          </Card>
        )}
      </div>
    </div>
    </PageLayout>
  )
}

export default Downloads
