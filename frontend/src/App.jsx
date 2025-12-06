import React, { useState, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { Toaster } from 'sonner'

// Pages
import Landing from './pages/Landing'
import Upload from './pages/Upload'
import Editor from './pages/Editor'
import Dashboard from './pages/Dashboard'
// import Export from './pages/Export'

function App() {
  const [theme, setTheme] = useState(() => {
    // Check localStorage for saved theme
    const savedTheme = localStorage.getItem('theme')
    // Check system preference
    const systemPreference = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
    return savedTheme || systemPreference
  })

  useEffect(() => {
    // Apply theme to document
    const root = window.document.documentElement
    root.classList.remove('light', 'dark')
    root.classList.add(theme)
    
    // Save to localStorage
    localStorage.setItem('theme', theme)
  }, [theme])

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark')
  }

  return (
    <Router>
      <div className="min-h-screen bg-background text-foreground">
        <Routes>
          <Route path="/" element={<Landing theme={theme} toggleTheme={toggleTheme} />} />
          <Route path="/dashboard" element={<Dashboard theme={theme} toggleTheme={toggleTheme} />} />
          <Route path="/upload" element={<Upload />} />
          <Route path="/editor/:projectId?" element={<Editor />} />
          {/* Uncomment as we build each page */}
          {/* <Route path="/dashboard" element={<Dashboard />} /> */}
          {/* <Route path="/export/:projectId" element={<Export />} /> */}
        </Routes>
        
        {/* Toast notifications */}
        <Toaster 
          position="bottom-right" 
          theme={theme}
          richColors
        />
      </div>
    </Router>
  )
}

export default App