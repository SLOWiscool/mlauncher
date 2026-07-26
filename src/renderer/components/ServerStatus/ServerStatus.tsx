import React from 'react'
import { MOCK_SERVER_STATUS } from '../../utils/constants'
import './ServerStatus.css'

const statusColors: Record<string, string> = {
  online: 'var(--success)',
  degraded: 'var(--warning)',
  offline: 'var(--error)'
}

const ServerStatus: React.FC = () => {
  return (
    <div className="server-status">
      <h3 className="server-status-title">Server Status</h3>
      <div className="server-status-list">
        {MOCK_SERVER_STATUS.map((server) => (
          <div key={server.name} className="server-status-item">
            <div className="server-status-left">
              <div
                className="server-status-dot"
                style={{ background: statusColors[server.status] }}
              />
              <div className="server-status-info">
                <span className="server-status-name">{server.name}</span>
                <span className="server-status-desc">{server.description}</span>
              </div>
            </div>
            <div className="server-status-right">
              <span className={`server-status-badge ${server.status}`}>
                {server.status === 'online' ? 'Online' : server.status === 'degraded' ? 'Degraded' : 'Offline'}
              </span>
              {server.latency && (
                <span className="server-status-latency">{server.latency}ms</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default ServerStatus
