import React, { useState } from 'react'
import Card from '../../components/Card/Card'
import Button from '../../components/Button/Button'
import Modal from '../../components/Modal/Modal'
import { PlusIcon, TrashIcon, UserIcon, CheckIcon } from '../../utils/icons'
import type { Account } from '../../utils/types'
import './Accounts.css'
import PageLayout from '../../components/PageLayout/PageLayout'

const MOCK_ACCOUNTS: Account[] = [
  { id: '1', username: 'Player', type: 'offline', uuid: '00000000-0000-0000-0000-000000000000' }
]

const Accounts: React.FC = () => {
  const [accounts, setAccounts] = useState(MOCK_ACCOUNTS)
  const [activeId, setActiveId] = useState('1')
  const [showAdd, setShowAdd] = useState(false)
  const [newUsername, setNewUsername] = useState('')

  const addOffline = () => {
    if (!newUsername.trim()) return
    const id = String(Date.now())
    setAccounts(prev => [...prev, { id, username: newUsername.trim(), type: 'offline' }])
    setNewUsername('')
    setShowAdd(false)
  }

  const removeAccount = (id: string) => {
    setAccounts(prev => prev.filter(a => a.id !== id))
    if (activeId === id && accounts.length > 1) {
      setActiveId(accounts.find(a => a.id !== id)!.id)
    }
  }

  return (
    <PageLayout>
    <div className="accounts page-enter">
      <div className="accounts-header">
        <div>
          <h1 className="accounts-title">Accounts</h1>
          <p className="accounts-subtitle">Manage your Minecraft accounts</p>
        </div>
        <div className="accounts-header-actions">
          <Button variant="secondary" icon={<PlusIcon size={16} />} onClick={() => setShowAdd(true)}>
            Add Offline
          </Button>
          <Button variant="primary" icon={<UserIcon size={16} />}>
            Microsoft Login
          </Button>
        </div>
      </div>

      <div className="accounts-list">
        {accounts.map(account => (
          <Card
            key={account.id}
            padding="md"
            hoverable
            className={`account-card ${activeId === account.id ? 'account-active' : ''}`}
            onClick={() => setActiveId(account.id)}
          >
            <div className="account-card-left">
              <div className="account-avatar">
                <UserIcon size={28} />
              </div>
              <div className="account-info">
                <span className="account-username">{account.username}</span>
                <span className="account-type-badge">
                  {account.type === 'microsoft' ? 'Microsoft' : 'Offline'}
                </span>
              </div>
            </div>
            <div className="account-card-right">
              {activeId === account.id && (
                <div className="account-active-badge">
                  <CheckIcon size={14} />
                  Active
                </div>
              )}
              <Button
                variant="ghost"
                size="sm"
                icon={<TrashIcon size={14} />}
                onClick={(e) => { e.stopPropagation(); removeAccount(account.id) }}
              >
                Remove
              </Button>
            </div>
          </Card>
        ))}

        {accounts.length === 0 && (
          <Card padding="lg" className="account-empty">
            <UserIcon size={40} />
            <p>No accounts added yet</p>
            <Button variant="primary" onClick={() => setShowAdd(true)}>Add Account</Button>
          </Card>
        )}
      </div>

      <Modal isOpen={showAdd} onClose={() => setShowAdd(false)} title="Add Offline Account">
        <div className="account-add-form">
          <label className="account-add-label">Username</label>
          <input
            className="account-add-input"
            value={newUsername}
            onChange={e => setNewUsername(e.target.value)}
            placeholder="Enter username"
            onKeyDown={e => e.key === 'Enter' && addOffline()}
          />
          <div className="account-add-actions">
            <Button variant="secondary" onClick={() => setShowAdd(false)}>Cancel</Button>
            <Button variant="primary" onClick={addOffline} disabled={!newUsername.trim()}>Add</Button>
          </div>
        </div>
      </Modal>
    </div>
    </PageLayout>
  )
}

export default Accounts
