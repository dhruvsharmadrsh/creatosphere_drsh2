import React, { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { fabric } from 'fabric'
import { toast } from 'sonner'
import axios from 'axios'
import {
  Sparkles, Save, Download, Undo, Redo, ZoomIn, ZoomOut,
  Type, Image as ImageIcon, Square, Circle, Trash2, Copy,
  Settings, Layers, CheckCircle, AlertCircle, Home, Layout,
  Palette, Upload, Wand2, ArrowLeft, Loader2
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Input, FormField } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Tooltip } from '@/components/ui/tooltip'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'

const API_BASE_URL = 'http://127.0.0.1:8000'

// Templates configuration
const TEMPLATES = {
  product_centered: {
    name: "Product Centered",
    width: 1080,
    height: 1080,
    elements: [
      { type: "product", x: 0.5, y: 0.5, scale: 0.6 },
      { type: "logo", x: 0.1, y: 0.1, width: 150 },
      { type: "text", x: 0.5, y: 0.85, text: "Product Name", fontSize: 48 }
    ]
  },
  story_vertical: {
    name: "Story Vertical",
    width: 1080,
    height: 1920,
    elements: [
      { type: "product", x: 0.5, y: 0.45, scale: 0.65 },
      { type: "logo", x: 0.5, y: 0.08, width: 200 },
      { type: "text", x: 0.5, y: 0.8, text: "Limited Offer", fontSize: 52 }
    ]
  },
  banner: {
    name: "Banner",
    width: 1200,
    height: 300,
    elements: [
      { type: "product", x: 0.25, y: 0.5, scale: 0.8 },
      { type: "logo", x: 0.05, y: 0.5, width: 100 },
      { type: "text", x: 0.7, y: 0.5, text: "Shop Now", fontSize: 36 }
    ]
  }
}

export default function Editor() {
  const { projectId } = useParams()
  const navigate = useNavigate()
  
  // Canvas ref
  const canvasRef = useRef(null)
  const fabricCanvasRef = useRef(null)

  // State
  const [project, setProject] = useState(null)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [selectedTemplate, setSelectedTemplate] = useState('product_centered')
  const [selectedObject, setSelectedObject] = useState(null)
  const [canvasHistory, setCanvasHistory] = useState([])
  const [historyStep, setHistoryStep] = useState(0)
  const [complianceResults, setComplianceResults] = useState(null)
  const [showExportDialog, setShowExportDialog] = useState(false)
  const [zoom, setZoom] = useState(1)

  // Object properties
  const [objectProps, setObjectProps] = useState({
    fill: '#000000',
    fontSize: 24,
    fontFamily: 'Arial',
    opacity: 1
  })

  // Initialize canvas - FIXED
  useEffect(() => {
    console.log('🎨 Canvas initialization starting...')
    
    if (!canvasRef.current) {
      console.log('⚠️ No canvas ref yet')
      return
    }

    if (fabricCanvasRef.current) {
      console.log('✅ Canvas already initialized')
      return
    }

    console.log('✅ Creating Fabric canvas...')
    
    const canvas = new fabric.Canvas(canvasRef.current, {
      width: 1080,
      height: 1080,
      backgroundColor: '#f5f5f5'
    })

    fabricCanvasRef.current = canvas
    console.log('✅ Canvas created successfully')

    // Canvas events
    canvas.on('selection:created', handleObjectSelected)
    canvas.on('selection:updated', handleObjectSelected)
    canvas.on('selection:cleared', () => setSelectedObject(null))
    canvas.on('object:modified', saveCanvasState)

    // Initialize canvas state
    saveCanvasState()

    // Load project if ID exists
    if (projectId) {
      console.log('📄 Loading project:', projectId)
      loadProject(projectId)
    } else {
      // Add welcome text for new projects
      const welcomeText = new fabric.Text('Click "T" to add text', {
        left: canvas.width / 2,
        top: canvas.height / 2,
        fontSize: 32,
        fill: '#999999',
        fontFamily: 'Arial',
        originX: 'center',
        originY: 'center',
        selectable: true
      })
      canvas.add(welcomeText)
      canvas.renderAll()
      saveCanvasState()
    }

    return () => {
      console.log('🧹 Cleanup: disposing canvas')
      if (fabricCanvasRef.current) {
        fabricCanvasRef.current.dispose()
        fabricCanvasRef.current = null
      }
    }
  }, [])

  const loadProject = async (id) => {
    setLoading(true)
    try {
      console.log('📥 Fetching project:', id)
      const response = await axios.get(`${API_BASE_URL}/api/projects/${id}`)
      console.log('📦 Project response:', response.data)
      
      if (response.data.success) {
        setProject(response.data.project)
        
        // Load canvas data if exists
        if (response.data.project.canvas_data) {
          const canvas = fabricCanvasRef.current
          if (canvas) {
            const canvasData = typeof response.data.project.canvas_data === 'string' 
              ? JSON.parse(response.data.project.canvas_data)
              : response.data.project.canvas_data

            if (canvasData && canvasData.objects && canvasData.objects.length > 0) {
              canvas.loadFromJSON(canvasData, () => {
                canvas.renderAll()
                saveCanvasState()
                console.log('✅ Canvas data loaded with', canvasData.objects.length, 'objects')
              })
            } else {
              console.log('⚠️ No canvas objects found')
            }
          }
        }
        
        toast.success('Project loaded successfully')
      }
    } catch (err) {
      console.error('❌ Load project error:', err)
      toast.error('Failed to load project: ' + (err.response?.data?.message || err.message))
    } finally {
      setLoading(false)
    }
  }

  const handleObjectSelected = (e) => {
    const obj = e.selected?.[0]
    if (obj) {
      setSelectedObject(obj)
      setObjectProps({
        fill: obj.fill || '#000000',
        fontSize: obj.fontSize || 24,
        fontFamily: obj.fontFamily || 'Arial',
        opacity: obj.opacity || 1
      })
    }
  }

  const updateObjectProp = (prop, value) => {
    const canvas = fabricCanvasRef.current
    const obj = canvas?.getActiveObject()
    
    if (obj) {
      obj.set(prop, value)
      canvas.renderAll()
      setObjectProps(prev => ({ ...prev, [prop]: value }))
      saveCanvasState()
    }
  }

  const addText = () => {
    const canvas = fabricCanvasRef.current
    if (!canvas) return
    
    const text = new fabric.Text('Double click to edit', {
      left: canvas.width / 2,
      top: canvas.height / 2,
      fontSize: 48,
      fill: '#000000',
      fontFamily: 'Arial',
      originX: 'center',
      originY: 'center'
    })
    
    canvas.add(text)
    canvas.setActiveObject(text)
    canvas.renderAll()
    saveCanvasState()
    toast.success('Text added')
  }

  const addShape = (type) => {
    const canvas = fabricCanvasRef.current
    if (!canvas) return
    
    let shape
    
    if (type === 'rectangle') {
      shape = new fabric.Rect({
        left: canvas.width / 2,
        top: canvas.height / 2,
        width: 200,
        height: 100,
        fill: '#8B5CF6',
        originX: 'center',
        originY: 'center'
      })
    } else if (type === 'circle') {
      shape = new fabric.Circle({
        left: canvas.width / 2,
        top: canvas.height / 2,
        radius: 75,
        fill: '#8B5CF6',
        originX: 'center',
        originY: 'center'
      })
    }
    
    if (shape) {
      canvas.add(shape)
      canvas.setActiveObject(shape)
      canvas.renderAll()
      saveCanvasState()
      toast.success(`${type} added`)
    }
  }

  const deleteSelected = () => {
    const canvas = fabricCanvasRef.current
    if (!canvas) return
    
    const obj = canvas.getActiveObject()
    
    if (obj) {
      canvas.remove(obj)
      canvas.renderAll()
      saveCanvasState()
      toast.success('Object deleted')
    }
  }

  const duplicateSelected = () => {
    const canvas = fabricCanvasRef.current
    if (!canvas) return
    
    const obj = canvas.getActiveObject()
    
    if (obj) {
      obj.clone((cloned) => {
        cloned.set({
          left: cloned.left + 20,
          top: cloned.top + 20
        })
        canvas.add(cloned)
        canvas.setActiveObject(cloned)
        canvas.renderAll()
        saveCanvasState()
      })
      toast.success('Object duplicated')
    }
  }

  const saveCanvasState = () => {
    const canvas = fabricCanvasRef.current
    if (!canvas) return
    
    const json = JSON.stringify(canvas.toJSON())
    
    setCanvasHistory(prev => {
      const newHistory = prev.slice(0, historyStep + 1)
      return [...newHistory, json]
    })
    setHistoryStep(prev => prev + 1)
  }

  const undo = () => {
    if (historyStep > 0) {
      const canvas = fabricCanvasRef.current
      if (!canvas) return
      
      const prevState = canvasHistory[historyStep - 1]
      
      canvas.loadFromJSON(prevState, () => {
        canvas.renderAll()
        setHistoryStep(prev => prev - 1)
      })
    }
  }

  const redo = () => {
    if (historyStep < canvasHistory.length - 1) {
      const canvas = fabricCanvasRef.current
      if (!canvas) return
      
      const nextState = canvasHistory[historyStep + 1]
      
      canvas.loadFromJSON(nextState, () => {
        canvas.renderAll()
        setHistoryStep(prev => prev + 1)
      })
    }
  }

  const handleZoom = (delta) => {
    const canvas = fabricCanvasRef.current
    if (!canvas) return
    
    let newZoom = zoom + delta
    newZoom = Math.max(0.5, Math.min(2, newZoom))
    
    canvas.setZoom(newZoom)
    setZoom(newZoom)
  }

  const applyTemplate = () => {
    const canvas = fabricCanvasRef.current
    if (!canvas) {
      toast.error('Canvas not initialized')
      return
    }
    
    const template = TEMPLATES[selectedTemplate]
    
    canvas.clear()
    canvas.setDimensions({
      width: template.width,
      height: template.height
    })
    canvas.setBackgroundColor('#f5f5f5', canvas.renderAll.bind(canvas))
    
    template.elements.forEach((element) => {
      if (element.type === 'text') {
        const text = new fabric.Text(element.text, {
          left: template.width * element.x,
          top: template.height * element.y,
          fontSize: element.fontSize,
          fill: '#000000',
          fontFamily: 'Arial',
          originX: 'center',
          originY: 'center'
        })
        canvas.add(text)
      } else if (element.type === 'logo' || element.type === 'product') {
        const rect = new fabric.Rect({
          left: template.width * element.x,
          top: template.height * element.y,
          width: element.width || 100,
          height: element.width || 100,
          fill: element.type === 'logo' ? '#3B82F6' : '#8B5CF6',
          stroke: '#ffffff',
          strokeWidth: 2,
          originX: 'center',
          originY: 'center',
          rx: 8,
          ry: 8
        })
        
        const label = new fabric.Text(element.type.toUpperCase(), {
          left: template.width * element.x,
          top: template.height * element.y,
          fontSize: 16,
          fill: '#ffffff',
          fontFamily: 'Arial',
          originX: 'center',
          originY: 'center'
        })
        
        canvas.add(rect)
        canvas.add(label)
      }
    })
    
    canvas.renderAll()
    saveCanvasState()
    toast.success(`Applied ${template.name} template`)
  }

  const checkCompliance = async () => {
    const canvas = fabricCanvasRef.current
    if (!canvas) {
      toast.error('Canvas not initialized')
      return
    }
    
    try {
      const objects = canvas.getObjects()
      
      if (objects.length === 0) {
        toast.error('No elements on canvas to check')
        return
      }

      const elements = objects.map((obj, index) => ({
        type: obj.type,
        id: obj.id || `obj-${index}`,
        x: obj.left || 0,
        y: obj.top || 0,
        width: (obj.width || 100) * (obj.scaleX || 1),
        height: (obj.height || 100) * (obj.scaleY || 1),
        fill: obj.fill || '#000000',
        fontSize: obj.fontSize || 16,
        text: obj.text || '',
        backgroundColor: canvas.backgroundColor
      }))

      console.log('📊 Checking compliance for', elements.length, 'elements:', elements)

      toast.loading('Checking compliance...', { id: 'compliance' })
      
      const response = await axios.post(`${API_BASE_URL}/api/compliance/check`, {
        elements,
        canvas_width: canvas.width,
        canvas_height: canvas.height
      })

      console.log('📊 Compliance response:', response.data)

      if (response.data.success) {
        setComplianceResults(response.data)
        
        const score = response.data.compliance_score || 0
        const message = score >= 80 
          ? '✅ Great! Compliance: ' + score + '%'
          : score >= 60 
          ? '⚠️ Warning: Compliance: ' + score + '%'
          : '❌ Issues found: Compliance: ' + score + '%'
        
        toast.success(message, { id: 'compliance' })
      } else {
        toast.error('Compliance check returned no data', { id: 'compliance' })
      }
    } catch (err) {
      console.error('❌ Compliance check error:', err)
      const errorMsg = err.response?.data?.message || err.message || 'Unknown error'
      toast.error('Compliance check failed: ' + errorMsg, { id: 'compliance' })
    }
  }

  const saveProject = async () => {
    if (!project) {
      toast.error('No project to save')
      return
    }

    const canvas = fabricCanvasRef.current
    if (!canvas) return

    setSaving(true)
    try {
      const canvasData = canvas.toJSON()

      await axios.put(`${API_BASE_URL}/api/projects/${project.id}`, {
        canvas_data: canvasData
      })

      toast.success('Project saved successfully')
    } catch (err) {
      console.error('Save error:', err)
      toast.error('Failed to save project')
    } finally {
      setSaving(false)
    }
  }

  const handleExport = async ()  => {
    const canvas = fabricCanvasRef.current
    if (!canvas) return
    
    const dataURL = canvas.toDataURL({
      format: 'png',
      quality: 1
    })
    
    const link = document.createElement('a')
    link.download = `${project?.name || 'creative'}.png`
    link.href = dataURL
    link.click()
    
      if (project) {
    try {
      await axios.put(`${API_BASE_URL}/api/projects/${project.id}`, {
        status: 'completed',
        canvas_data: canvas.toJSON()
      })
      
      setProject(prev => ({ ...prev, status: 'completed' }))
      toast.success('Exported successfully and marked as completed!')
    } catch (err) {
      console.error('Status update error:', err)
      toast.success('Exported successfully')
    }
  } else {
    toast.success('Exported successfully')
  }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-primary mx-auto mb-4" />
          <p className="text-lg">Loading editor...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="border-b border-border bg-card sticky top-0 z-50">
        <div className="flex items-center justify-between px-4 h-14">
          <div className="flex items-center space-x-4">
            <Button variant="ghost" size="icon" onClick={() => navigate('/')}>
              <ArrowLeft className="w-4 h-4" />
            </Button>
            
            <div className="flex items-center space-x-2">
              <Sparkles className="w-5 h-5 text-primary" />
              <span className="font-semibold">{project?.name || 'New Project'}</span>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <Button variant="ghost" size="icon" onClick={undo} disabled={historyStep <= 0}>
              <Undo className="w-4 h-4" />
            </Button>

            <Button variant="ghost" size="icon" onClick={redo} disabled={historyStep >= canvasHistory.length - 1}>
              <Redo className="w-4 h-4" />
            </Button>

            <div className="w-px h-6 bg-border mx-2" />

            <Button variant="ghost" size="icon" onClick={() => handleZoom(-0.1)}>
              <ZoomOut className="w-4 h-4" />
            </Button>

            <span className="text-sm text-muted-foreground min-w-[60px] text-center">
              {Math.round(zoom * 100)}%
            </span>

            <Button variant="ghost" size="icon" onClick={() => handleZoom(0.1)}>
              <ZoomIn className="w-4 h-4" />
            </Button>

            <div className="w-px h-6 bg-border mx-2" />

            <Button variant="outline" onClick={saveProject} disabled={saving || !project}>
              <Save className="w-4 h-4 mr-2" />
              {saving ? 'Saving...' : 'Save'}
            </Button>

            <Button variant="gradient" onClick={() => setShowExportDialog(true)}>
              <Download className="w-4 h-4 mr-2" />
              Export
            </Button>
          </div>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        <aside className="w-20 border-r border-border bg-card flex flex-col items-center py-4 space-y-2">
          <Button variant="ghost" size="icon" onClick={addText}>
            <Type className="w-5 h-5" />
          </Button>

          <Button variant="ghost" size="icon" onClick={() => addShape('rectangle')}>
            <Square className="w-5 h-5" />
          </Button>

          <Button variant="ghost" size="icon" onClick={() => addShape('circle')}>
            <Circle className="w-5 h-5" />
          </Button>

          <div className="w-10 h-px bg-border my-2" />

          <Button variant="ghost" size="icon" onClick={duplicateSelected} disabled={!selectedObject}>
            <Copy className="w-5 h-5" />
          </Button>

          <Button variant="ghost" size="icon" onClick={deleteSelected} disabled={!selectedObject}>
            <Trash2 className="w-5 h-5" />
          </Button>
        </aside>

        <main className="flex-1 flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 p-8 overflow-auto">
          <div className="relative">
            <canvas ref={canvasRef} className="border-2 border-slate-300 shadow-2xl rounded-lg bg-white" />
          </div>
        </main>

        <aside className="w-80 border-l border-border bg-card overflow-y-auto">
          <Tabs defaultValue="properties">
            <div className="sticky top-0 bg-card border-b border-border z-10">
              <TabsList className="w-full rounded-none">
                <TabsTrigger value="properties" className="flex-1">
                  <Settings className="w-4 h-4 mr-2" />
                  Properties
                </TabsTrigger>
                <TabsTrigger value="templates" className="flex-1">
                  <Layout className="w-4 h-4 mr-2" />
                  Templates
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="properties" className="p-4 space-y-4">
              {selectedObject ? (
                <>
                  <div>
                    <h3 className="font-semibold mb-3">Object Properties</h3>
                    
                    {selectedObject.type === 'text' && (
                      <>
                        <FormField label="Font Size">
                          <Input
                            type="number"
                            value={objectProps.fontSize}
                            onChange={(e) => updateObjectProp('fontSize', parseInt(e.target.value))}
                          />
                        </FormField>

                        <FormField label="Font Family">
                          <Select
                            value={objectProps.fontFamily}
                            onValueChange={(v) => updateObjectProp('fontFamily', v)}
                            options={[
                              { value: 'Arial', label: 'Arial' },
                              { value: 'Times New Roman', label: 'Times New Roman' },
                              { value: 'Courier New', label: 'Courier New' },
                              { value: 'Georgia', label: 'Georgia' },
                              { value: 'Verdana', label: 'Verdana' }
                            ]}
                          />
                        </FormField>
                      </>
                    )}

                    <FormField label="Color">
                      <Input
                        type="color"
                        value={objectProps.fill}
                        onChange={(e) => updateObjectProp('fill', e.target.value)}
                      />
                    </FormField>

                    <FormField label="Opacity">
                      <Input
                        type="range"
                        min="0"
                        max="1"
                        step="0.1"
                        value={objectProps.opacity}
                        onChange={(e) => updateObjectProp('opacity', parseFloat(e.target.value))}
                      />
                    </FormField>
                  </div>
                </>
              ) : (
                <div className="text-center text-muted-foreground py-8">
                  <Settings className="w-12 h-12 mx-auto mb-4 opacity-20" />
                  <p>Select an object to edit properties</p>
                </div>
              )}

              <div className="pt-4 border-t border-border">
                <Button variant="outline" className="w-full" onClick={checkCompliance}>
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Check Compliance
                </Button>

                {complianceResults && (
                  <Card className="mt-4">
                    <CardHeader>
                      <CardTitle className="text-sm flex items-center justify-between">
                        Compliance Score
                        <Badge variant={
                          complianceResults.compliance_score >= 80 ? 'success' :
                          complianceResults.compliance_score >= 60 ? 'warning' :
                          'destructive'
                        }>
                          {complianceResults.compliance_score}%
                        </Badge>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span>Passed:</span>
                          <span className="font-medium">{complianceResults.summary.passed}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Failed:</span>
                          <span className="font-medium text-destructive">
                            {complianceResults.summary.failed}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Warnings:</span>
                          <span className="font-medium text-yellow-600">
                            {complianceResults.summary.warnings}
                          </span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </TabsContent>

            <TabsContent value="templates" className="p-4 space-y-4">
              <div>
                <h3 className="font-semibold mb-3">Choose Template</h3>
                
                <Select
                  value={selectedTemplate}
                  onValueChange={setSelectedTemplate}
                  options={Object.entries(TEMPLATES).map(([key, val]) => ({
                    value: key,
                    label: val.name
                  }))}
                />

                <Button className="w-full mt-4" variant="gradient" onClick={applyTemplate}>
                  <Wand2 className="w-4 h-4 mr-2" />
                  Apply Template
                </Button>
              </div>

              <div className="space-y-2 pt-4 border-t border-border">
                {Object.entries(TEMPLATES).map(([key, template]) => (
                  <Card
                    key={key}
                    className={`cursor-pointer transition-all ${
                      selectedTemplate === key ? 'ring-2 ring-primary' : ''
                    }`}
                    onClick={() => setSelectedTemplate(key)}
                  >
                    <CardContent className="p-4">
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="font-medium">{template.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {template.width}x{template.height}
                          </p>
                        </div>
                        {selectedTemplate === key && (
                          <CheckCircle className="w-5 h-5 text-primary" />
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>
          </Tabs>
        </aside>
      </div>

      {showExportDialog && (
        <Dialog open={showExportDialog} onOpenChange={setShowExportDialog}>
          <DialogContent onClose={() => setShowExportDialog(false)}>
            <DialogHeader>
              <DialogTitle>Export Creative</DialogTitle>
              <DialogDescription>
                Download your creative as a high-quality PNG image
              </DialogDescription>
            </DialogHeader>
            
            <div className="py-4">
              <p className="text-sm text-muted-foreground mb-4">
                Your creative will be exported at the current canvas size with all elements.
              </p>
              
              {complianceResults && complianceResults.compliance_score < 100 && (
                <div className="p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/20 flex items-start space-x-2">
                  <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                  <div className="text-sm">
                    <p className="font-medium text-yellow-600">Compliance Warning</p>
                    <p className="text-muted-foreground mt-1">
                      Your creative has {complianceResults.summary.failed} compliance issues. 
                      Consider fixing them before exporting.
                    </p>
                  </div>
                </div>
              )}
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setShowExportDialog(false)}>
                Cancel
              </Button>
              <Button onClick={() => {
                handleExport()
                setShowExportDialog(false)
              }}>
                <Download className="w-4 h-4 mr-2" />
                Download PNG
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}