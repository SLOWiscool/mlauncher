export interface ThemeConfig {
  id: string
  name: string
  author?: string
  version?: string
  description?: string
  darkMode: boolean
  accentColor: string
  blurStrength: number
  glassIntensity: number
  borderRadius: number
  fontFamily: string
  animationSpeed: number
  backgroundImage?: string
  backgroundVideo?: string
  backgroundOverlay?: string
  customCSS?: string
  colors: {
    primary: string
    primaryLight: string
    primaryDark: string
    background: string
    surface: string
    surfaceLight: string
    text: string
    textSecondary: string
    border: string
    error: string
    warning: string
    success: string
    info: string
  }
  sidebar: {
    background: string
    text: string
    activeBackground: string
    activeText: string
    hoverBackground: string
    width: number
    collapsedWidth: number
  }
  card: {
    background: string
    border: string
    hoverBorder: string
    shadow: string
    hoverShadow: string
  }
  input: {
    background: string
    border: string
    focusBorder: string
    text: string
    placeholder: string
  }
}

export const DEFAULT_THEME: ThemeConfig = {
  id: 'default-dark',
  name: 'Default Dark',
  author: 'MLauncher',
  version: '1.0.0',
  description: 'The default MLauncher dark theme',
  darkMode: true,
  accentColor: '#00b4d8',
  blurStrength: 20,
  glassIntensity: 0.15,
  borderRadius: 12,
  fontFamily: "'Segoe UI', system-ui, -apple-system, sans-serif",
  animationSpeed: 1,
  colors: {
    primary: '#00b4d8',
    primaryLight: '#48cae4',
    primaryDark: '#0096c7',
    background: '#0a0a0f',
    surface: 'rgba(18, 18, 30, 0.8)',
    surfaceLight: 'rgba(30, 30, 50, 0.6)',
    text: '#e0e0e0',
    textSecondary: '#8888a0',
    border: 'rgba(255, 255, 255, 0.08)',
    error: '#ff4757',
    warning: '#ffa502',
    success: '#2ed573',
    info: '#00b4d8'
  },
  sidebar: {
    background: 'rgba(10, 10, 20, 0.9)',
    text: '#8888a0',
    activeBackground: 'rgba(0, 180, 216, 0.15)',
    activeText: '#00b4d8',
    hoverBackground: 'rgba(255, 255, 255, 0.05)',
    width: 240,
    collapsedWidth: 64
  },
  card: {
    background: 'rgba(18, 18, 30, 0.6)',
    border: 'rgba(255, 255, 255, 0.06)',
    hoverBorder: 'rgba(0, 180, 216, 0.3)',
    shadow: '0 4px 20px rgba(0, 0, 0, 0.3)',
    hoverShadow: '0 8px 30px rgba(0, 180, 216, 0.15)'
  },
  input: {
    background: 'rgba(255, 255, 255, 0.06)',
    border: 'rgba(255, 255, 255, 0.1)',
    focusBorder: '#00b4d8',
    text: '#e0e0e0',
    placeholder: '#555570'
  }
}

export const LIGHT_THEME: ThemeConfig = {
  ...DEFAULT_THEME,
  id: 'default-light',
  name: 'Default Light',
  darkMode: false,
  accentColor: '#0096c7',
  colors: {
    primary: '#0096c7',
    primaryLight: '#48cae4',
    primaryDark: '#0077b6',
    background: '#f0f2f5',
    surface: 'rgba(255, 255, 255, 0.85)',
    surfaceLight: 'rgba(240, 242, 245, 0.7)',
    text: '#1a1a2e',
    textSecondary: '#6b7280',
    border: 'rgba(0, 0, 0, 0.1)',
    error: '#dc2626',
    warning: '#f59e0b',
    success: '#16a34a',
    info: '#0096c7'
  },
  sidebar: {
    ...DEFAULT_THEME.sidebar,
    background: 'rgba(255, 255, 255, 0.9)',
    text: '#6b7280',
    activeBackground: 'rgba(0, 150, 199, 0.1)',
    activeText: '#0096c7',
    hoverBackground: 'rgba(0, 0, 0, 0.03)'
  },
  card: {
    background: 'rgba(255, 255, 255, 0.8)',
    border: 'rgba(0, 0, 0, 0.08)',
    hoverBorder: 'rgba(0, 150, 199, 0.3)',
    shadow: '0 2px 10px rgba(0, 0, 0, 0.08)',
    hoverShadow: '0 8px 30px rgba(0, 150, 199, 0.12)'
  },
  input: {
    background: 'rgba(255, 255, 255, 0.8)',
    border: 'rgba(0, 0, 0, 0.15)',
    focusBorder: '#0096c7',
    text: '#1a1a2e',
    placeholder: '#9ca3af'
  }
}

export const AVAILABLE_THEMES: ThemeConfig[] = [
  DEFAULT_THEME,
  LIGHT_THEME
]
