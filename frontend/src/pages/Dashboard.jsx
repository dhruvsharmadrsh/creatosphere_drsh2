import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Sparkles, Plus, Search, Filter, TrendingUp, Clock, 
  CheckCircle, AlertCircle, MoreVertical, Edit, Trash2,
  Download, Eye, Copy, FolderOpen, Image,
  Calendar, BarChart3, Zap, Target, Home, Sun, Moon,
  Grid3x3, List, SortAsc, ArrowUpRight, Star, Users
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Progress } from '@/components/ui/progress'

const API_BASE_URL = 'http://127.0.0.1:8000'

export default function Dashboard({ theme = 'light', toggleTheme }) {
  // State
  const [projects, setProjects] = useState([])
  const [filteredProjects, setFilteredProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [viewMode, setViewMode] = useState('grid') // 'grid' or 'list'
  const [sortBy, setSortBy] = useState('recent') // 'recent', 'name', 'status'
  const [filterStatus, setFilterStatus] = useState('all') // 'all', 'draft', 'completed'
  const [selectedProject, setSelectedProject] = useState(null)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [showToast, setShowToast] = useState({ show: false, message: '', type: 'success' })
  const [stats, setStats] = useState({
    totalProjects: 0,
    completedProjects: 0,
    draftProjects: 0,
    totalExports: 0,
    avgComplianceScore: 0
  })

  // Load projects on mount
  useEffect(() => {
    loadProjects()
  }, [])

  // Filter and sort projects when dependencies change
  useEffect(() => {
    let filtered = [...projects]

    // Search filter
    if (searchQuery) {
      filtered = filtered.filter(p => 
        p.name.toLowerCase().includes(searchQuery.toLowerCase())
      )
    }

    // Status filter
    if (filterStatus !== 'all') {
      filtered = filtered.filter(p => p.status === filterStatus)
    }

    // Sort
    if (sortBy === 'recent') {
      filtered.sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))
    } else if (sortBy === 'name') {
      filtered.sort((a, b) => a.name.localeCompare(b.name))
    } else if (sortBy === 'status') {
      filtered.sort((a, b) => a.status.localeCompare(b.status))
    }

    setFilteredProjects(filtered)
    calculateStats(filtered)
  }, [projects, searchQuery, filterStatus, sortBy])

  const loadProjects = async () => {
    setLoading(true)
    try {
      const response = await fetch(`${API_BASE_URL}/api/projects`)
      const data = await response.json()
      
      if (data.success) {
        setProjects(data.projects)
      }
    } catch (err) {
      console.error('Failed to load projects:', err)
      showToastMessage('Failed to load projects', 'error')
    } finally {
      setLoading(false)
    }
  }

  const calculateStats = (projectList) => {
    const total = projectList.length
    const completed = projectList.filter(p => p.status === 'completed').length
    const draft = projectList.filter(p => p.status === 'draft').length
    const avgCompliance = projectList.length > 0 
      ? Math.round(projectList.reduce((acc, p) => acc + (p.compliance_score || 0), 0) / projectList.length)
      : 0

    setStats({
      totalProjects: total,
      completedProjects: completed,
      draftProjects: draft,
      totalExports: completed * 3,
      avgComplianceScore: avgCompliance
    })
  }

  const showToastMessage = (message, type = 'success') => {
    setShowToast({ show: true, message, type })
    setTimeout(() => {
      setShowToast({ show: false, message: '', type: 'success' })
    }, 3000)
  }

  const handleCreateNew = () => {
    window.location.href = '/upload'
  }

  const handleOpenProject = (project) => {
    window.location.href = `/editor/${project.id}`
  }

  const handleDeleteProject = async () => {
    if (!selectedProject) return

    try {
      const response = await fetch(`${API_BASE_URL}/api/projects/${selectedProject.id}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        showToastMessage('Project deleted')
        setProjects(projects.filter(p => p.id !== selectedProject.id))
        setShowDeleteDialog(false)
        setSelectedProject(null)
      }
    } catch (err) {
      console.error('Delete failed:', err)
      showToastMessage('Failed to delete project', 'error')
    }
  }

  const handleDuplicateProject = async (project) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/projects`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: `${project.name} (Copy)`,
          canvas_data: project.canvas_data
        })
      })

      const data = await response.json()

      if (data.success) {
        showToastMessage('Project duplicated')
        loadProjects()
      }
    } catch (err) {
      console.error('Duplicate failed:', err)
      showToastMessage('Failed to duplicate project', 'error')
    }
  }

  const formatDate = (dateString) => {
    const date = new Date(dateString)
    const now = new Date()
    const diff = now - date
    const minutes = Math.floor(diff / 60000)
    const hours = Math.floor(diff / 3600000)
    const days = Math.floor(hours / 24)

    if (minutes < 1) return 'Just now'
    if (minutes < 60) return `${minutes}m ago`
    if (hours < 24) return `${hours}h ago`
    if (days < 7) return `${days}d ago`
    return date.toLocaleDateString()
  }

  const StatCard = ({ icon: Icon, title, value, subtitle, trend }) => (
    <motion.div
      whileHover={{ y: -4 }}
      className="relative overflow-hidden"
    >
      <Card className="card-hover">
        <CardContent className="pt-6">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <p className="text-sm text-muted-foreground mb-1">{title}</p>
              <h3 className="text-3xl font-bold mb-1">{value}</h3>
              {subtitle && (
                <p className="text-xs text-muted-foreground">{subtitle}</p>
              )}
            </div>
            <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
              <Icon className="w-6 h-6 text-primary" />
            </div>
          </div>
          {trend && (
            <div className="mt-4 flex items-center space-x-2">
              <ArrowUpRight className="w-4 h-4 text-green-500" />
              <span className="text-xs text-green-500 font-medium">{trend}</span>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  )

  const ProjectCard = ({ project }) => (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      whileHover={{ y: -4 }}
      className="group"
    >
      <Card className="overflow-hidden card-hover">
        <div className="aspect-video bg-muted/30 relative overflow-hidden">
          {project.thumbnail_url ? (
            <img 
              src={`${API_BASE_URL}${project.thumbnail_url}`}
              alt={project.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Image className="w-12 h-12 text-muted-foreground/20" />
            </div>
          )}
          
          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center space-x-2">
            <Button
              size="sm"
              onClick={() => handleOpenProject(project)}
            >
              <Edit className="w-4 h-4 mr-2" />
              Edit
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => handleDuplicateProject(project)}
            >
              <Copy className="w-4 h-4" />
            </Button>
          </div>

          <div className="absolute top-2 right-2">
            <Badge variant={project.status === 'completed' ? 'success' : 'secondary'}>
              {project.status}
            </Badge>
          </div>
        </div>

        <CardContent className="p-4">
          <div className="flex items-start justify-between mb-2">
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold truncate">{project.name}</h3>
              <p className="text-xs text-muted-foreground">
                <Clock className="w-3 h-3 inline mr-1" />
                {formatDate(project.updated_at)}
              </p>
            </div>
            
            <button
              onClick={() => {
                setSelectedProject(project)
                setShowDeleteDialog(true)
              }}
              className="p-1 hover:bg-secondary rounded transition-colors"
            >
              <MoreVertical className="w-4 h-4" />
            </button>
          </div>

          {project.compliance_score !== undefined && (
            <div className="mt-3 space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Compliance</span>
                <span className="font-medium">{project.compliance_score}%</span>
              </div>
              <Progress value={project.compliance_score} />
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  )

  const ProjectListItem = ({ project }) => (
    <motion.div
      layout
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
    >
      <Card className="card-hover">
        <CardContent className="p-4">
          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 rounded-lg bg-muted/30 flex-shrink-0 overflow-hidden">
              {project.thumbnail_url ? (
                <img 
                  src={`${API_BASE_URL}${project.thumbnail_url}`}
                  alt={project.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <Image className="w-6 h-6 text-muted-foreground/20" />
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0">
              <h3 className="font-semibold truncate">{project.name}</h3>
              <p className="text-sm text-muted-foreground">
                Updated {formatDate(project.updated_at)}
              </p>
            </div>

            <div className="flex items-center space-x-3">
              <Badge variant={project.status === 'completed' ? 'success' : 'secondary'}>
                {project.status}
              </Badge>

              {project.compliance_score !== undefined && (
                <div className="text-center min-w-[60px]">
                  <p className="text-xs text-muted-foreground">Compliance</p>
                  <p className="text-sm font-semibold">{project.compliance_score}%</p>
                </div>
              )}

              <Button
                size="sm"
                onClick={() => handleOpenProject(project)}
              >
                <Edit className="w-4 h-4 mr-2" />
                Edit
              </Button>

              <button
                onClick={() => {
                  setSelectedProject(project)
                  setShowDeleteDialog(true)
                }}
                className="p-2 hover:bg-secondary rounded transition-colors"
              >
                <Trash2 className="w-4 h-4 text-destructive" />
              </button>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )

  return (
    <div className="min-h-screen bg-background">
      {/* Toast Notification */}
      <AnimatePresence>
        {showToast.show && (
          <motion.div
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            className="fixed top-4 right-4 z-50"
          >
            <div className={`px-4 py-3 rounded-lg shadow-lg flex items-center space-x-2 ${
              showToast.type === 'error' 
                ? 'bg-destructive text-destructive-foreground' 
                : 'bg-green-500 text-white'
            }`}>
              {showToast.type === 'error' ? (
                <AlertCircle className="w-5 h-5" />
              ) : (
                <CheckCircle className="w-5 h-5" />
              )}
              <span>{showToast.message}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <header className="border-b border-border bg-card sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-2 cursor-pointer" onClick={() => window.location.href = '/'}>
              <div className="w-10 h-10 rounded-full bg-gradient-premium flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-bold gradient-text">Creato-Sphere</span>
            </div>

            <div className="flex items-center space-x-4">
              {toggleTheme && (
                <button
                  onClick={toggleTheme}
                  className="p-2 rounded-lg hover:bg-secondary transition-colors"
                >
                  {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                </button>
              )}

              <Button onClick={handleCreateNew} variant="gradient">
                <Plus className="w-4 h-4 mr-2" />
                New Project
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-4xl font-bold mb-2">
            Welcome back! 👋
          </h1>
          <p className="text-lg text-muted-foreground">
            Here's what's happening with your creative projects
          </p>
        </motion.div>

        {/* Stats Grid */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8"
        >
          <StatCard
            icon={FolderOpen}
            title="Total Projects"
            value={stats.totalProjects}
            subtitle="All time"
            trend="+12% this month"
          />
          <StatCard
            icon={CheckCircle}
            title="Completed"
            value={stats.completedProjects}
            subtitle="Ready to export"
            trend="+8% this week"
          />
          <StatCard
            icon={Target}
            title="Avg Compliance"
            value={`${stats.avgComplianceScore}%`}
            subtitle="Across all projects"
            trend="+5% improvement"
          />
          <StatCard
            icon={Download}
            title="Total Exports"
            value={stats.totalExports}
            subtitle="Multi-format"
            trend="+15% this month"
          />
        </motion.div>

        {/* Filters and View Controls */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mb-6"
        >
          <Card>
            <CardContent className="p-4">
              <div className="flex flex-col md:flex-row gap-4">
                {/* Search */}
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Search projects..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>

                {/* Filter by Status */}
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="px-4 py-2 rounded-lg border border-border bg-background"
                >
                  <option value="all">All Status</option>
                  <option value="draft">Draft</option>
                  <option value="completed">Completed</option>
                </select>

                {/* Sort */}
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="px-4 py-2 rounded-lg border border-border bg-background"
                >
                  <option value="recent">Recent</option>
                  <option value="name">Name</option>
                  <option value="status">Status</option>
                </select>

                {/* View Mode Toggle */}
                <div className="flex border border-border rounded-lg overflow-hidden">
                  <button
                    onClick={() => setViewMode('grid')}
                    className={`p-2 transition-colors ${viewMode === 'grid' ? 'bg-primary text-primary-foreground' : 'bg-background hover:bg-secondary'}`}
                  >
                    <Grid3x3 className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => setViewMode('list')}
                    className={`p-2 transition-colors ${viewMode === 'list' ? 'bg-primary text-primary-foreground' : 'bg-background hover:bg-secondary'}`}
                  >
                    <List className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Projects Grid/List */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          {loading ? (
            <div className="text-center py-20">
              <div className="inline-block w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4" />
              <p className="text-muted-foreground">Loading projects...</p>
            </div>
          ) : filteredProjects.length === 0 ? (
            <Card className="p-12 text-center">
              <FolderOpen className="w-20 h-20 text-muted-foreground/20 mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">No projects found</h3>
              <p className="text-muted-foreground mb-6">
                {searchQuery ? 'Try adjusting your search' : 'Create your first project to get started'}
              </p>
              <Button onClick={handleCreateNew} variant="gradient">
                <Plus className="w-4 h-4 mr-2" />
                Create New Project
              </Button>
            </Card>
          ) : (
            <AnimatePresence mode="wait">
              {viewMode === 'grid' ? (
                <motion.div
                  key="grid"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
                >
                  {filteredProjects.map(project => (
                    <ProjectCard key={project.id} project={project} />
                  ))}
                </motion.div>
              ) : (
                <motion.div
                  key="list"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="space-y-4"
                >
                  {filteredProjects.map(project => (
                    <ProjectListItem key={project.id} project={project} />
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          )}
        </motion.div>
      </main>

      {/* Delete Confirmation Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent onClose={() => setShowDeleteDialog(false)}>
          <DialogHeader>
            <DialogTitle>Delete Project</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{selectedProject?.name}"? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteDialog(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteProject}>
              <Trash2 className="w-4 h-4 mr-2" />
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}