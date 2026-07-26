import React, { useEffect, useState } from 'react'
import Card from '../../components/Card/Card'
import Toggle from '../../components/Toggle/Toggle'
import Slider from '../../components/Slider/Slider'
import Select from '../../components/Select/Select'
import SettingsRow from '../../components/SettingsRow/SettingsRow'
import Button from '../../components/Button/Button'
import { LANGUAGES } from '../../utils/constants'
import './Settings.css'
import PageLayout from '../../components/PageLayout/PageLayout'
import { errorMessage, unwrapIpc } from '../../utils/ipc'

const ACCENT_COLORS = [
  { name: 'Neon Blue', value: '#00b4d8' },
  { name: 'Cyan', value: '#00e5ff' },
  { name: 'Purple', value: '#7c4dff' },
  { name: 'Pink', value: '#ff4081' },
  { name: 'Green', value: '#00e676' },
  { name: 'Orange', value: '#ff9100' },
  { name: 'Red', value: '#ff5252' },
  { name: 'Teal', value: '#1de9b6' }
]

const THEME_OPTIONS = [
  { value: 'dark', label: 'Dark' },
  { value: 'darker', label: 'Darker' },
  { value: 'midnight', label: 'Midnight' }
]

const CLOSE_BEHAVIOR_OPTIONS = [
  { value: 'minimize', label: 'Minimize to Tray' },
  { value: 'quit', label: 'Quit' }
]

const Settings: React.FC = () => {
  const [theme, setTheme] = useState('dark')
  const [accentColor, setAccentColor] = useState('#00b4d8')
  const [animations, setAnimations] = useState(true)
  const [blurIntensity, setBlurIntensity] = useState(12)
  const [glassOpacity, setGlassOpacity] = useState(0.7)

  const [javaPath, setJavaPath] = useState('')
  const [maxRam, setMaxRam] = useState(4096)
  const [minRam, setMinRam] = useState(1024)

  const [minecraftDir, setMinecraftDir] = useState('')
  const [launcherDir, setLauncherDir] = useState('')
  const [autoUpdate, setAutoUpdate] = useState(true)
  const [speedLimit, setSpeedLimit] = useState(0)
  const [discordRPC, setDiscordRPC] = useState(true)
  const [language, setLanguage] = useState('en')
  const [closeBehavior, setCloseBehavior] = useState('minimize')
  const [microsoftClientId, setMicrosoftClientId] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    window.launcher.settings.get().then((response) => {
      const settings = unwrapIpc<any>(response)
      setAccentColor(settings.theme.accentColor)
      setAnimations(settings.theme.animationsEnabled)
      setBlurIntensity(settings.theme.blurIntensity)
      setGlassOpacity(settings.theme.glassOpacity)
      setJavaPath(settings.java.executablePath)
      setMaxRam(settings.memory.maxRam)
      setMinRam(settings.memory.minRam)
      setMinecraftDir(settings.directories.gameDir)
      setLauncherDir(settings.directories.launcherDir)
      setAutoUpdate(settings.general.autoUpdate)
      setSpeedLimit(settings.general.downloadSpeedLimit)
      setDiscordRPC(settings.general.discordRpc)
      setLanguage(settings.general.language)
      setCloseBehavior(settings.general.closeBehavior)
      setMicrosoftClientId(settings.auth.microsoftClientId)
    }).catch((loadError) => setMessage(errorMessage(loadError)))
  }, [])

  const formatRam = (mb: number) => {
    if (mb >= 1024) return `${(mb / 1024).toFixed(1)} GB`
    return `${mb} MB`
  }

  const save = async () => {
    setMessage('')
    try {
      if (
        microsoftClientId.trim() &&
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          microsoftClientId.trim()
        )
      ) {
        throw new Error('Microsoft client ID must be a valid UUID.')
      }
      const values: Array<[string, string, unknown]> = [
        ['theme', 'accentColor', accentColor],
        ['theme', 'animationsEnabled', animations],
        ['theme', 'blurIntensity', blurIntensity],
        ['theme', 'glassOpacity', glassOpacity],
        ['java', 'executablePath', javaPath],
        ['memory', 'maxRam', maxRam],
        ['memory', 'minRam', minRam],
        ['auth', 'microsoftClientId', microsoftClientId.trim()],
        ['directories', 'gameDir', minecraftDir],
        ['directories', 'launcherDir', launcherDir],
        ['general', 'autoUpdate', autoUpdate],
        ['general', 'downloadSpeedLimit', speedLimit],
        ['general', 'discordRpc', discordRPC],
        ['general', 'language', language],
        ['general', 'closeBehavior', closeBehavior]
      ]
      for (const [section, key, value] of values) {
        unwrapIpc(await window.launcher.settings.setNested(section, key, value))
      }
      const validation = unwrapIpc<string[]>(await window.launcher.settings.validate())
      if (validation.length) throw new Error(validation.join(' '))
      setMessage('Settings saved')
    } catch (saveError) {
      setMessage(errorMessage(saveError))
    }
  }

  return (
    <PageLayout>
    <div className="settings page-enter">
      <div className="settings-header">
        <div>
          <h1 className="settings-title">Settings</h1>
          <p className="settings-subtitle">Launcher, account, Java, and download preferences</p>
        </div>
        <Button variant="primary" onClick={save}>Save settings</Button>
      </div>
      {message && <div className="settings-message">{message}</div>}

      <div className="settings-content">
        <Card padding="lg" className="settings-card">
          <h2 className="settings-card-title">Appearance</h2>

          <SettingsRow label="Theme" description="Choose the launcher color scheme">
            <Select
              value={theme}
              options={THEME_OPTIONS}
              onChange={setTheme}
            />
          </SettingsRow>

          <SettingsRow label="Accent Color" description="Primary accent color for the launcher">
            <div className="settings-color-picker">
              {ACCENT_COLORS.map((color) => (
                <button
                  key={color.value}
                  className={`settings-color-swatch ${accentColor === color.value ? 'active' : ''}`}
                  style={{ background: color.value }}
                  onClick={() => setAccentColor(color.value)}
                  title={color.name}
                />
              ))}
            </div>
          </SettingsRow>

          <SettingsRow label="Animations" description="Enable smooth animations and transitions">
            <Toggle checked={animations} onChange={setAnimations} />
          </SettingsRow>

          <SettingsRow label="Blur Intensity" description="Strength of backdrop blur effects (requires restart)">
            <Slider
              value={blurIntensity}
              min={0}
              max={24}
              step={2}
              onChange={setBlurIntensity}
              suffix="px"
            />
          </SettingsRow>

          <SettingsRow label="Glass Opacity" description="Opacity of frosted glass elements">
            <Slider
              value={Math.round(glassOpacity * 100)}
              min={30}
              max={95}
              step={5}
              onChange={(v) => setGlassOpacity(v / 100)}
              suffix="%"
            />
          </SettingsRow>
        </Card>

        <Card padding="lg" className="settings-card">
          <h2 className="settings-card-title">Microsoft account</h2>
          <SettingsRow
            label="Application client ID"
            description="Required for Microsoft device-code login. This identifier is not a secret."
          >
            <input
              type="text"
              className="settings-input settings-client-id"
              value={microsoftClientId}
              onChange={(e) => setMicrosoftClientId(e.target.value)}
              placeholder="00000000-0000-0000-0000-000000000000"
            />
          </SettingsRow>
        </Card>

        <Card padding="lg" className="settings-card">
          <h2 className="settings-card-title">Java & Memory</h2>

          <SettingsRow label="Java Path" description="Path to Java executable (leave empty for auto-detect)">
            <div className="settings-path-input">
              <input
                type="text"
                className="settings-input"
                value={javaPath}
                onChange={(e) => setJavaPath(e.target.value)}
                placeholder="Auto-detect"
              />
            </div>
          </SettingsRow>

          <SettingsRow label="Maximum RAM" description="Maximum memory allocation for Minecraft">
            <Slider
              value={maxRam}
              min={512}
              max={32768}
              step={256}
              onChange={setMaxRam}
              formatValue={formatRam}
            />
          </SettingsRow>

          <SettingsRow label="Minimum RAM" description="Minimum memory allocation for Minecraft">
            <Slider
              value={minRam}
              min={256}
              max={16384}
              step={256}
              onChange={setMinRam}
              formatValue={formatRam}
            />
          </SettingsRow>
        </Card>

        <Card padding="lg" className="settings-card">
          <h2 className="settings-card-title">Directories</h2>

          <SettingsRow label="Minecraft Directory" description="Location of the Minecraft game files">
            <div className="settings-path-input">
              <input
                type="text"
                className="settings-input"
                value={minecraftDir}
                onChange={(e) => setMinecraftDir(e.target.value)}
                placeholder="Default"
              />
            </div>
          </SettingsRow>

          <SettingsRow label="Launcher Directory" description="Location for launcher data and logs">
            <div className="settings-path-input">
              <input
                type="text"
                className="settings-input"
                value={launcherDir}
                onChange={(e) => setLauncherDir(e.target.value)}
                placeholder="Default"
              />
            </div>
          </SettingsRow>
        </Card>

        <Card padding="lg" className="settings-card">
          <h2 className="settings-card-title">General</h2>

          <SettingsRow label="Language" description="Interface language (requires restart)">
            <Select
              value={language}
              options={LANGUAGES.map(l => ({ value: l.code, label: l.name }))}
              onChange={setLanguage}
            />
          </SettingsRow>

          <SettingsRow label="Auto Update" description="Automatically download launcher updates">
            <Toggle checked={autoUpdate} onChange={setAutoUpdate} />
          </SettingsRow>

          <SettingsRow label="Download Speed Limit" description="Maximum download speed (0 = unlimited)">
            <Slider
              value={speedLimit}
              min={0}
              max={100}
              step={5}
              onChange={setSpeedLimit}
              suffix=" MB/s"
              formatValue={(v) => v === 0 ? 'Unlimited' : `${v} MB/s`}
            />
          </SettingsRow>

          <SettingsRow label="Discord Rich Presence" description="Show what you're playing on Discord">
            <Toggle checked={discordRPC} onChange={setDiscordRPC} />
          </SettingsRow>

          <SettingsRow label="Close Behavior" description="Action when closing the launcher window">
            <Select
              value={closeBehavior}
              options={CLOSE_BEHAVIOR_OPTIONS}
              onChange={setCloseBehavior}
            />
          </SettingsRow>
        </Card>
      </div>
    </div>
    </PageLayout>
  )
}

export default Settings
