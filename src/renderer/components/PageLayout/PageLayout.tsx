import React from 'react'
import './PageLayout.css'

const PageLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="page-layout">
    <div className="page-layout-main">{children}</div>
  </div>
)

export default PageLayout
