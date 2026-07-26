import React, { useState, useEffect } from 'react'
import Button from '../../components/Button/Button'
import Card from '../../components/Card/Card'
import Select from '../../components/Select/Select'
import Slider from '../../components/Slider/Slider'
import Toggle from '../../components/Toggle/Toggle'
import ProgressBar from '../../components/ProgressBar/ProgressBar'
import ConsolePreview from '../../components/ConsolePreview/ConsolePreview'
import { PlayIcon, SettingsIcon } from '../../utils/icons'
import { RESOLUTIONS } from '../../utils/constants'
import './Play.css'
import PageLayout from '../../components/PageLayout/PageLayout'

const JAVA_OPTIONS = [
  { value: 'auto', label: 'Auto-detect' },
  { value: 'java17', label: 'Java 17 (Recommended)' },
  { value: 'java21', label: 'Java 21' },
  { value: 'java8', label: 'Java 8' }
]

const MOD_LOADER_OPTIONS = [
  { value: 'none', label: 'None (Vanilla)' },
  { value: 'fabric', label: 'Fabric' },
  { value: 'forge', label: 'Forge' },
  { value: 'neoforge', label: 'NeoForge' }
]

interface ConsoleLine {
  level: string
  message: string
  timestamp: string
}

const Play: React.FC = () => {
  const [versionOptions, setVersionOptions] = useState<Array<{ value: string; label: string }>>([
    { value: '1.21.1', label: '1.21.1 (release)' }
  ])
  const [selectedVersion, setSelectedVersion] = useState('1.21.1')
  const [selectedJava, setSelectedJava] = useState('auto')
  const [maxRam, setMaxRam] = useState(4096)
  const [minRam, setMinRam] = useState(1024)
  const [resolution, setResolution] = useState('1920×1080')
  const [modLoader, setModLoader] = useState('none')
  const [showConsole, setShowConsole] = useState(true)

  const [isLaunching, setIsLaunching] = useState(false)
  const [launchProgress, setLaunchProgress] = useState(0)
  const [launchStatusText, setLaunchStatusText] = useState('Launching Minecraft')

  const [consoleLines, setConsoleLines] = useState<ConsoleLine[]>([
    { level: 'info', message: 'MLauncher initialized.', timestamp: new Date().toLocaleTimeString() }
  ])

  const unwrap = (r: any) => (r && r.success !== undefined ? (r.success ? r.data : null) : r)

  useEffect(() => {
    let isMounted = true
    const loadVersions = async () => {
      try {
        await window.launcher.minecraft.fetchManifest()
        const res = await window.launcher.minecraft.getVersions()
        const data = unwrap(res)
        if (isMounted && Array.isArray(data) && data.length > 0) {
          const opts = data.map((v: any) => ({
            value: v.id,
            label: `${v.id} (${v.type})`
          }))
          setVersionOptions(opts)
          if (!data.some((v: any) => v.id === selectedVersion)) {
            setSelectedVersion(data[0].id)
          }
        }
      } catch (err) {
        console.error('Failed to load version options:', err)
      }
    }
    loadVersions()
    return () => { isMounted = false }
  }, [])

  useEffect(() => {
    const unsubInstall = window.launcher.on('install:progress', (data: any) => {
      if (data) {
        const pct = data.total > 0 ? Math.round((data.progress / data.total) * 100) : 0
        setLaunchProgress(pct)
        setLaunchStatusText(data.message || `Downloading/Installing (${pct}%)`)
        setConsoleLines(prev => [
          ...prev.slice(-300),
          { level: 'info', message: `[Installer] ${data.message}`, timestamp: new Date().toLocaleTimeString() }
        ])
      }
    })

    const unsubStatus = window.launcher.on('launch:status', (status: any) => {
      if (status) {
        setLaunchStatusText(status.message || 'Preparing launch...')
        setConsoleLines(prev => [
          ...prev.slice(-300),
          { level: 'info', message: `[Launch] ${status.message}`, timestamp: new Date().toLocaleTimeString() }
        ])
      }
    })

    const unsubOutput = window.launcher.on('process:output', (event: any) => {
      const text = typeof event === 'string' ? event : (event.line || event.text || event.data || '')
      if (text) {
        const level = (typeof event === 'object' && event.type === 'stderr') ? 'warn' : 'info'
        setConsoleLines(prev => [
          ...prev.slice(-300),
          { level, message: text, timestamp: new Date().toLocaleTimeString() }
        ])
      }
    })

    const unsubExited = window.launcher.on('process:exited', (data: any) => {
      setIsLaunching(false)
      const code = data?.code ?? data
      setConsoleLines(prev => [
        ...prev.slice(-300),
        { level: 'info', message: `[Process] Minecraft process exited with code ${code}`, timestamp: new Date().toLocaleTimeString() }
      ])
    })

    return () => {
      unsubInstall?.()
      unsubStatus?.()
      unsubOutput?.()
      unsubExited?.()
    }
  }, [])

  const resolutionOptions = RESOLUTIONS.map(r => ({
    value: `${r.width}×${r.height}`,
    label: `${r.width}×${r.height}`
  }))

  const formatRam = (mb: number) => {
    if (mb >= 1024) return `${(mb / 1024).toFixed(1)} GB`
    return `${mb} MB`
  }

  const handlePlay = async () => {
    setIsLaunching(true)
    setLaunchProgress(0)
    setLaunchStatusText(`Checking installation for Minecraft ${selectedVersion}...`)
    setConsoleLines(prev => [
      ...prev,
      { level: 'info', message: `Starting launch sequence for ${selectedVersion}...`, timestamp: new Date().toLocaleTimeString() }
    ])

    try {
      // Step 1: Install version (client jar, libraries, assets)
      const installRes = await window.launcher.minecraft.installVersion(selectedVersion)
      const installData = unwrap(installRes)

      if (installData && installData.success === false) {
        setConsoleLines(prev => [
          ...prev,
          { level: 'error', message: `Installation failed: ${installData.errors?.join(', ') || 'Unknown error'}`, timestamp: new Date().toLocaleTimeString() }
        ])
        setIsLaunching(false)
        return
      }

      setLaunchProgress(90)
      setLaunchStatusText('Launching Minecraft process...')

      // Parse resolution
      const [w, h] = resolution.split('×').map(Number)
      const resObj = { width: w || 1920, height: h || 1080 }
      const memObj = { max: maxRam, min: minRam }

      // Get active account or offline user
      const accountRes = await window.launcher.auth.getActiveAccount()
      const account = unwrap(accountRes) || {
        uuid: '00000000-0000-0000-0000-000000000000',
        username: 'Player',
        accessToken: '0',
        type: 'offline'
      }

      const launchRes = await window.launcher.launch.launchSimple(selectedVersion, account, memObj, resObj)
      const launchData = unwrap(launchRes)

      if (launchData && launchData.processId) {
        setLaunchProgress(100)
        setConsoleLines(prev => [
          ...prev,
          { level: 'info', message: `Minecraft process started with PID ${launchData.processId}`, timestamp: new Date().toLocaleTimeString() }
        ])
      } else {
        setConsoleLines(prev => [
          ...prev,
          { level: 'error', message: `Launch failed: ${launchRes?.error?.message || 'Process could not start'}`, timestamp: new Date().toLocaleTimeString() }
        ])
        setIsLaunching(false)
      }
    } catch (err: any) {
      setConsoleLines(prev => [
        ...prev,
        { level: 'error', message: `Launch failed: ${err.message || 'Unexpected error'}`, timestamp: new Date().toLocaleTimeString() }
      ])
      setIsLaunching(false)
    }
  }

  return (
    <PageLayout>
    <div className="play page-enter">
      <div className="play-header">
        <h1 className="play-title">Launch Minecraft</h1>
        <p className="play-subtitle">Configure your launch options and start playing</p>
      </div>

      <div className="play-content">
        <div className="play-main">
          <div className="play-config-grid">
            <Card padding="lg" className="play-config-card">
              <div className="play-config-header">
                <SettingsIcon size={16} />
                <span>Launch Configuration</span>
              </div>
              <div className="play-config-fields">
                <Select
                  label="Version"
                  value={selectedVersion}
                  options={versionOptions}
                  onChange={setSelectedVersion}
                />
                <Select
                  label="Java Runtime"
                  value={selectedJava}
                  options={JAVA_OPTIONS}
                  onChange={setSelectedJava}
                />
                <Select
                  label="Mod Loader"
                  value={modLoader}
                  options={MOD_LOADER_OPTIONS}
                  onChange={setModLoader}
                />
              </div>
            </Card>

            <Card padding="lg" className="play-config-card">
              <div className="play-config-header">
                <SettingsIcon size={16} />
                <span>Memory & Display</span>
              </div>
              <div className="play-config-fields">
                <Slider
                  label="Maximum RAM"
                  value={maxRam}
                  min={512}
                  max={16384}
                  step={256}
                  onChange={setMaxRam}
                  formatValue={formatRam}
                />
                <Slider
                  label="Minimum RAM"
                  value={minRam}
                  min={256}
                  max={8192}
                  step={256}
                  onChange={setMinRam}
                  formatValue={formatRam}
                />
                <Select
                  label="Resolution"
                  value={resolution}
                  options={resolutionOptions}
                  onChange={setResolution}
                />
              </div>
            </Card>
          </div>

          {isLaunching && (
            <Card padding="md" className="play-progress-card">
              <ProgressBar
                progress={launchProgress}
                label={launchStatusText}
                showPercentage
                variant="accent"
                size="md"
              />
            </Card>
          )}

          <div className="play-actions">
            <Button
              variant="primary"
              size="lg"
              icon={<PlayIcon size={22} />}
              onClick={handlePlay}
              disabled={isLaunching}
              className="play-launch-btn"
            >
              {isLaunching ? 'Launching...' : 'Play'}
            </Button>
            <Toggle
              checked={showConsole}
              onChange={setShowConsole}
              label="Show Console"
            />
          </div>

          {showConsole && (
            <ConsolePreview lines={consoleLines} maxHeight={220} />
          )}
        </div>
      </div>
    </div>
    </PageLayout>
  )
}

export default Play
