import React, { Suspense, lazy, memo } from 'react'
import { Routes, Route } from 'react-router-dom'
import Titlebar from './components/Titlebar/Titlebar'
import Sidebar from './components/Sidebar/Sidebar'
import './App.css'

const Home = lazy(() => import('./pages/Home/Home'))
const Play = lazy(() => import('./pages/Play/Play'))
const Installations = lazy(() => import('./pages/Installations/Installations'))
const Versions = lazy(() => import('./pages/Versions/Versions'))
const Mods = lazy(() => import('./pages/Mods/Mods'))
const Accounts = lazy(() => import('./pages/Accounts/Accounts'))
const Downloads = lazy(() => import('./pages/Downloads/Downloads'))
const Settings = lazy(() => import('./pages/Settings/Settings'))
const Logs = lazy(() => import('./pages/Logs/Logs'))
const About = lazy(() => import('./pages/About/About'))
const ProjectDetail = lazy(() => import('./pages/Mods/ProjectDetail'))

const PageLoading: React.FC = memo(() => (
  <div style={{
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    minHeight: 200,
    color: 'var(--text-secondary)',
    fontSize: 14
  }}>
    <div className="spinner" />
  </div>
))

const App: React.FC = () => (
  <div className="app">
    <Titlebar />
    <div className="app-body">
      <Sidebar />
      <main className="app-main">
        <div className="app-content">
          <Suspense fallback={<PageLoading />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/play" element={<Play />} />
              <Route path="/installations" element={<Installations />} />
              <Route path="/versions" element={<Versions />} />
              <Route path="/mods" element={<Mods />} />
              <Route path="/accounts" element={<Accounts />} />
              <Route path="/downloads" element={<Downloads />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/logs" element={<Logs />} />
              <Route path="/about" element={<About />} />
              <Route path="/project/:slug" element={<ProjectDetail />} />
            </Routes>
          </Suspense>
        </div>
      </main>
    </div>
  </div>
)

export default App
