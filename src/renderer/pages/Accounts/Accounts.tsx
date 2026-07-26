import React, { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Button from '../../components/Button/Button'
import Modal from '../../components/Modal/Modal'
import PageLayout from '../../components/PageLayout/PageLayout'
import { CheckIcon, PlusIcon, TrashIcon, UserIcon } from '../../utils/icons'
import { errorMessage, unwrapIpc } from '../../utils/ipc'
import './Accounts.css'

interface Account {
  id: string
  username: string
  uuid: string
  type: 'microsoft' | 'offline'
}

interface DeviceCode {
  success: boolean
  error?: string
  userCode?: string
  verificationUri?: string
  deviceCode?: string
}

const Accounts: React.FC = () => {
  const navigate = useNavigate()
  const [accounts, setAccounts] = useState<Account[]>([])
  const [activeUuid, setActiveUuid] = useState('')
  const [showOffline, setShowOffline] = useState(false)
  const [deviceCode, setDeviceCode] = useState<DeviceCode | null>(null)
  const [newUsername, setNewUsername] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const [allResponse, activeResponse] = await Promise.all([
      window.launcher.auth.getAccounts(),
      window.launcher.auth.getActiveAccount()
    ])
    const all = unwrapIpc<Account[]>(allResponse) || []
    const active = unwrapIpc<Account | null>(activeResponse)
    setAccounts(all)
    setActiveUuid(active?.uuid || '')
  }, [])

  useEffect(() => {
    void load().catch((loadError) => setError(errorMessage(loadError)))
    const remove = window.launcher.on('account:changed', () => {
      void load()
    })
    return () => remove?.()
  }, [load])

  const addOffline = async () => {
    if (!newUsername.trim()) return
    setBusy(true)
    setError('')
    try {
      const account = unwrapIpc<Account | null>(
        await window.launcher.auth.createOfflineProfile(newUsername.trim())
      )
      if (!account) throw new Error('Use 3–16 letters, numbers, or underscores.')
      setNewUsername('')
      setShowOffline(false)
      await load()
    } catch (createError) {
      setError(errorMessage(createError))
    } finally {
      setBusy(false)
    }
  }

  const startMicrosoftLogin = async () => {
    setBusy(true)
    setError('')
    try {
      const configured = unwrapIpc<boolean>(
        await window.launcher.auth.isMicrosoftAuthConfigured()
      )
      if (!configured) {
        throw new Error('Add your Microsoft application client ID in Settings first.')
      }

      const result = unwrapIpc<DeviceCode>(await window.launcher.auth.startMicrosoftAuth())
      if (!result.success || !result.deviceCode || !result.userCode || !result.verificationUri) {
        throw new Error(result.error || 'Microsoft sign-in could not start')
      }

      setDeviceCode(result)
      setBusy(false)
      await window.launcher.system.openExternal(result.verificationUri)

      const completed = unwrapIpc<{ success: boolean; error?: string }>(
        await window.launcher.auth.completeMicrosoftAuth(result.deviceCode)
      )
      if (!completed.success) throw new Error(completed.error || 'Microsoft sign-in failed')
      setDeviceCode(null)
      await load()
    } catch (loginError) {
      setDeviceCode(null)
      setError(errorMessage(loginError))
    } finally {
      setBusy(false)
    }
  }

  const closeMicrosoftLogin = () => {
    void window.launcher.auth.cancelMicrosoftAuth()
    setDeviceCode(null)
    setBusy(false)
  }

  const switchAccount = async (uuid: string) => {
    setError('')
    try {
      unwrapIpc(await window.launcher.auth.switchAccount(uuid))
      await load()
    } catch (switchError) {
      setError(errorMessage(switchError))
    }
  }

  const removeAccount = async (uuid: string) => {
    setError('')
    try {
      unwrapIpc(await window.launcher.auth.removeAccount(uuid))
      await load()
    } catch (removeError) {
      setError(errorMessage(removeError))
    }
  }

  return (
    <PageLayout>
      <div className="accounts page-enter">
        <header className="accounts-header">
          <div>
            <span className="accounts-eyebrow">IDENTITY</span>
            <h1 className="accounts-title">Accounts</h1>
            <p className="accounts-subtitle">Microsoft accounts are securely encrypted on this device.</p>
          </div>
          <div className="accounts-header-actions">
            <Button variant="secondary" icon={<PlusIcon size={16} />} onClick={() => setShowOffline(true)}>
              Offline account
            </Button>
            <Button variant="primary" icon={<UserIcon size={16} />} disabled={busy} onClick={startMicrosoftLogin}>
              {busy ? 'Connecting…' : 'Microsoft login'}
            </Button>
          </div>
        </header>

        {error && (
          <div className="accounts-error">
            <span>{error}</span>
            {error.includes('client ID') && <button onClick={() => navigate('/settings')}>Open Settings</button>}
          </div>
        )}

        <div className="accounts-list">
          {accounts.map((account) => (
            <div
              key={account.uuid}
              className={`account-card ${activeUuid === account.uuid ? 'account-active' : ''}`}
              onClick={() => void switchAccount(account.uuid)}
            >
              <div className="account-card-left">
                <div className="account-avatar">{account.username.slice(0, 1).toUpperCase()}</div>
                <div className="account-info">
                  <span className="account-username">{account.username}</span>
                  <span className="account-type-badge">
                    {account.type === 'microsoft' ? 'Microsoft · Minecraft Java' : 'Offline profile'}
                  </span>
                </div>
              </div>
              <div className="account-card-right">
                {activeUuid === account.uuid && (
                  <div className="account-active-badge"><CheckIcon size={14} /> Active</div>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<TrashIcon size={14} />}
                  onClick={(event) => {
                    event.stopPropagation()
                    void removeAccount(account.uuid)
                  }}
                >
                  Remove
                </Button>
              </div>
            </div>
          ))}

          {accounts.length === 0 && (
            <div className="account-empty">
              <div className="account-empty-icon"><UserIcon size={28} /></div>
              <strong>No account yet</strong>
              <p>Sign in with Microsoft for owned Minecraft access, or add an offline profile for local testing.</p>
              <Button variant="primary" onClick={startMicrosoftLogin}>Sign in with Microsoft</Button>
            </div>
          )}
        </div>

        <Modal isOpen={showOffline} onClose={() => setShowOffline(false)} title="Add offline account">
          <div className="account-add-form">
            <p className="account-modal-copy">Offline profiles cannot join authenticated online servers.</p>
            <label className="account-add-label" htmlFor="offline-username">Minecraft username</label>
            <input
              id="offline-username"
              className="account-add-input"
              value={newUsername}
              onChange={(event) => setNewUsername(event.target.value)}
              placeholder="Player name"
              maxLength={16}
              autoFocus
              onKeyDown={(event) => event.key === 'Enter' && void addOffline()}
            />
            <div className="account-add-actions">
              <Button variant="secondary" onClick={() => setShowOffline(false)}>Cancel</Button>
              <Button variant="primary" onClick={addOffline} disabled={!newUsername.trim() || busy}>Add account</Button>
            </div>
          </div>
        </Modal>

        <Modal isOpen={Boolean(deviceCode)} onClose={closeMicrosoftLogin} title="Sign in with Microsoft">
          <div className="device-login">
            <p>Your browser has opened. Enter this one-time code to connect Minecraft:</p>
            <button
              className="device-code"
              onClick={() => deviceCode?.verificationUri && window.launcher.system.openExternal(deviceCode.verificationUri)}
            >
              {deviceCode?.userCode}
            </button>
            <span className="device-waiting"><i /> Waiting for Microsoft…</span>
            <Button variant="secondary" onClick={closeMicrosoftLogin}>Cancel</Button>
          </div>
        </Modal>
      </div>
    </PageLayout>
  )
}

export default Accounts
