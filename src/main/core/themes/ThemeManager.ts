import { EventEmitter } from 'events'
import * as fs from 'fs/promises'
import * as path from 'path'
import { Logger } from '../logging/Logger'
import { DEFAULT_THEME, LIGHT_THEME, AVAILABLE_THEMES } from './types'
import type { ThemeConfig } from './types'

export class ThemeManager extends EventEmitter {
  private logger: Logger
  private themesDir: string
  private currentTheme: ThemeConfig
  private installedThemes: ThemeConfig[] = [...AVAILABLE_THEMES]

  constructor(launcherDir: string, logger: Logger) {
    super()
    this.logger = logger
    this.themesDir = path.join(launcherDir, 'themes')
    this.currentTheme = DEFAULT_THEME
  }

  async initialize(): Promise<void> {
    await fs.mkdir(this.themesDir, { recursive: true })
    await this.scanInstalledThemes()

    // Load saved theme preference
    try {
      const themeFile = path.join(this.themesDir, '.current-theme.json')
      const data = JSON.parse(await fs.readFile(themeFile, 'utf-8'))
      const savedTheme = this.installedThemes.find(t => t.id === data.id)
      if (savedTheme) {
        this.currentTheme = savedTheme
        if (data.overrides) {
          this.currentTheme = { ...this.currentTheme, ...data.overrides }
        }
      }
    } catch {
      // Use default
    }

    this.emit('theme:loaded', this.currentTheme)
  }

  getCurrentTheme(): ThemeConfig {
    return { ...this.currentTheme }
  }

  async setTheme(themeId: string): Promise<boolean> {
    const theme = this.installedThemes.find(t => t.id === themeId)
    if (!theme) return false

    this.currentTheme = { ...theme }
    await this.saveThemePreference()
    this.emit('theme:changed', this.currentTheme)
    return true
  }

  async updateTheme(overrides: Partial<ThemeConfig>): Promise<ThemeConfig> {
    this.currentTheme = { ...this.currentTheme, ...overrides }

    // If accent color changes, update derived colors
    if (overrides.accentColor) {
      this.currentTheme.colors.primary = overrides.accentColor
    }

    await this.saveThemePreference()
    this.emit('theme:updated', this.currentTheme)
    return { ...this.currentTheme }
  }

  toggleDarkMode(): ThemeConfig {
    const baseTheme = this.currentTheme.darkMode ? LIGHT_THEME : DEFAULT_THEME
    this.currentTheme = {
      ...baseTheme,
      accentColor: this.currentTheme.accentColor,
      blurStrength: this.currentTheme.blurStrength,
      glassIntensity: this.currentTheme.glassIntensity,
      borderRadius: this.currentTheme.borderRadius,
      fontFamily: this.currentTheme.fontFamily,
      animationSpeed: this.currentTheme.animationSpeed,
      backgroundImage: this.currentTheme.backgroundImage,
      backgroundVideo: this.currentTheme.backgroundVideo
    }
    this.currentTheme.darkMode = !baseTheme.darkMode
    this.emit('theme:changed', this.currentTheme)
    this.saveThemePreference()
    return { ...this.currentTheme }
  }

  async installTheme(themePath: string): Promise<boolean> {
    try {
      const content = await fs.readFile(themePath, 'utf-8')
      const theme: ThemeConfig = JSON.parse(content)

      if (!theme.id || !theme.name) {
        throw new Error('Invalid theme: missing id or name')
      }

      // Validate required fields
      if (!theme.colors || !theme.sidebar || !theme.card || !theme.input) {
        throw new Error('Invalid theme: missing required sections')
      }

      const destPath = path.join(this.themesDir, `${theme.id}.json`)
      await fs.writeFile(destPath, content, 'utf-8')

      // Add to installed themes
      const existing = this.installedThemes.findIndex(t => t.id === theme.id)
      if (existing >= 0) {
        this.installedThemes[existing] = theme
      } else {
        this.installedThemes.push(theme)
      }

      this.emit('theme:installed', theme)
      this.logger.info('Themes', `Installed theme: ${theme.name}`)
      return true
    } catch (error) {
      this.logger.error('Themes', `Install failed: ${(error as Error).message}`)
      return false
    }
  }

  async removeTheme(themeId: string): Promise<boolean> {
    const isBuiltin = AVAILABLE_THEMES.some(t => t.id === themeId)
    if (isBuiltin) return false

    try {
      const themePath = path.join(this.themesDir, `${themeId}.json`)
      await fs.unlink(themePath)
      this.installedThemes = this.installedThemes.filter(t => t.id !== themeId)

      if (this.currentTheme.id === themeId) {
        await this.setTheme('default-dark')
      }

      this.emit('theme:removed', themeId)
      return true
    } catch (error) {
      this.logger.error('Themes', `Remove failed: ${(error as Error).message}`)
      return false
    }
  }

  async exportTheme(themeId: string, outputPath: string): Promise<boolean> {
    const theme = this.installedThemes.find(t => t.id === themeId)
    if (!theme) return false

    try {
      await fs.writeFile(outputPath, JSON.stringify(theme, null, 2), 'utf-8')
      return true
    } catch {
      return false
    }
  }

  getInstalledThemes(): ThemeConfig[] {
    return [...this.installedThemes]
  }

  resetToDefault(): ThemeConfig {
    this.currentTheme = { ...DEFAULT_THEME }
    this.emit('theme:changed', this.currentTheme)
    this.saveThemePreference()
    return { ...this.currentTheme }
  }

  private async scanInstalledThemes(): Promise<void> {
    try {
      const files = await fs.readdir(this.themesDir)
      const jsonFiles = files.filter(f => f.endsWith('.json') && f !== '.current-theme.json')

      for (const file of jsonFiles) {
        try {
          const filePath = path.join(this.themesDir, file)
          const content = await fs.readFile(filePath, 'utf-8')
          const theme: ThemeConfig = JSON.parse(content)

          const existing = this.installedThemes.findIndex(t => t.id === theme.id)
          if (existing >= 0) {
            this.installedThemes[existing] = theme
          } else {
            this.installedThemes.push(theme)
          }
        } catch (error) {
          this.logger.warn('Themes', `Failed to load theme file: ${file}`)
        }
      }
    } catch {
      // Themes directory doesn't exist yet
    }
  }

  private async saveThemePreference(): Promise<void> {
    try {
      const themeFile = path.join(this.themesDir, '.current-theme.json')
      const data = {
        id: this.currentTheme.id,
        overrides: {
          accentColor: this.currentTheme.accentColor,
          blurStrength: this.currentTheme.blurStrength,
          glassIntensity: this.currentTheme.glassIntensity,
          borderRadius: this.currentTheme.borderRadius,
          fontFamily: this.currentTheme.fontFamily,
          animationSpeed: this.currentTheme.animationSpeed,
          backgroundImage: this.currentTheme.backgroundImage,
          backgroundVideo: this.currentTheme.backgroundVideo
        }
      }
      await fs.writeFile(themeFile, JSON.stringify(data, null, 2), 'utf-8')
    } catch (error) {
      this.logger.error('Themes', `Failed to save preference: ${(error as Error).message}`)
    }
  }
}
