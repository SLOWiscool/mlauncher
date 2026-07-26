import React from 'react'
import Card from '../../components/Card/Card'
import { InfoIcon, GlobeIcon } from '../../utils/icons'
import './About.css'
import PageLayout from '../../components/PageLayout/PageLayout'

const About: React.FC = () => {
  return (
    <PageLayout>
    <div className="about page-enter">
      <div className="about-header">
        <h1 className="about-title">About</h1>
        <p className="about-subtitle">Information about MLauncher</p>
      </div>

      <div className="about-content">
        <Card padding="lg" className="about-hero-card">
          <div className="about-logo">
            <span className="about-logo-text">ML</span>
          </div>
          <h2 className="about-app-name">MLauncher</h2>
          <p className="about-app-desc">
            A premium custom Minecraft launcher built with Electron and React.
            Fast, modern, and designed for the best gaming experience.
          </p>
          <div className="about-version-info">
            <div className="about-version-item">
              <span>Version</span>
              <span className="about-version-value">1.0.0</span>
            </div>
            <div className="about-version-item">
              <span>Build</span>
              <span className="about-version-value">2024.08.16</span>
            </div>
            <div className="about-version-item">
              <span>Platform</span>
              <span className="about-version-value">Windows</span>
            </div>
            <div className="about-version-item">
              <span>Electron</span>
              <span className="about-version-value">31.3.1</span>
            </div>
            <div className="about-version-item">
              <span>React</span>
              <span className="about-version-value">18.3.1</span>
            </div>
            <div className="about-version-item">
              <span>Node.js</span>
              <span className="about-version-value">20.x</span>
            </div>
          </div>
        </Card>

        <div className="about-grid">
          <Card padding="lg" hoverable className="about-info-card">
            <InfoIcon size={24} />
            <h3>Open Source</h3>
            <p>MLauncher is open source software. Feel free to contribute, report issues, or suggest features.</p>
          </Card>
          <Card padding="lg" hoverable className="about-info-card">
            <GlobeIcon size={24} />
            <h3>Cross Platform</h3>
            <p>Built with Electron for compatibility across Windows, macOS, and Linux.</p>
          </Card>
        </div>

        <Card padding="lg" className="about-licenses">
          <h3>Third Party Licenses</h3>
          <p>This software uses the following open source libraries:</p>
          <ul className="about-license-list">
            <li>Electron - MIT License</li>
            <li>React - MIT License</li>
            <li>React Router - MIT License</li>
            <li>TypeScript - Apache License 2.0</li>
            <li>Vite - MIT License</li>
          </ul>
        </Card>
      </div>
    </div>
    </PageLayout>
  )
}

export default About
