import React, { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDropzone } from 'react-dropzone'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Upload, X, Image as ImageIcon, CheckCircle2, AlertCircle,
  Loader2, ArrowRight, Sparkles, Wand2, Home
} from 'lucide-react'
import { toast } from 'sonner'
import axios from 'axios'

const API_BASE_URL = 'http://127.0.0.1:8000'

export default function UploadPage() {
  const navigate = useNavigate()
  
  // States
  const [uploadedFile, setUploadedFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [isUploading, setIsUploading] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [removedBgUrl, setRemovedBgUrl] = useState(null)
  const [error, setError] = useState(null)
  const [projectName, setProjectName] = useState('')

  // Dropzone configuration
  const onDrop = useCallback((acceptedFiles, rejectedFiles) => {
    setError(null)
    
    // Handle rejected files
    if (rejectedFiles.length > 0) {
      const rejection = rejectedFiles[0]
      if (rejection.errors[0]?.code === 'file-too-large') {
        setError('File is too large. Maximum size is 10MB.')
        toast.error('File is too large. Maximum size is 10MB.')
      } else if (rejection.errors[0]?.code === 'file-invalid-type') {
        setError('Invalid file type. Please upload JPG, PNG, or WebP images.')
        toast.error('Invalid file type. Please upload JPG, PNG, or WebP.')
      }
      return
    }

    // Handle accepted file
    if (acceptedFiles.length > 0) {
      const file = acceptedFiles[0]
      setUploadedFile(file)
      
      // Create preview
      const reader = new FileReader()
      reader.onload = () => {
        setPreview(reader.result)
      }
      reader.readAsDataURL(file)
      
      // Auto-generate project name from filename
      const baseName = file.name.replace(/\.[^/.]+$/, '')
      setProjectName(baseName || 'New Project')
      
      toast.success(`${file.name} ready to upload`)
    }
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/png': ['.png'],
      'image/webp': ['.webp']
    },
    maxSize: 10 * 1024 * 1024, // 10MB
    multiple: false
  })

  // Upload file to backend
  const handleUpload = async () => {
    if (!uploadedFile) return

    setIsUploading(true)
    setUploadProgress(0)
    setError(null)

    try {
      const formData = new FormData()
      formData.append('file', uploadedFile)

      const response = await axios.post(`${API_BASE_URL}/api/upload/file`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: (progressEvent) => {
          const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total)
          setUploadProgress(progress)
        }
      })

      if (response.data.success) {
        toast.success('Image uploaded successfully!')
        
        // Auto-remove background
        await handleRemoveBackground(response.data.file.url)
      }
    } catch (err) {
      console.error('Upload error:', err)
      const errorMessage = err.response?.data?.detail || 'Upload failed. Please try again.'
      setError(errorMessage)
      toast.error(errorMessage)
    } finally {
      setIsUploading(false)
    }
  }

  // Remove background
  const handleRemoveBackground = async (imageUrl) => {
    setIsProcessing(true)
    
    try {
      toast.loading('Removing background with AI...', { id: 'bg-removal' })
      
      const response = await axios.post(`${API_BASE_URL}/api/ai/remove-bg`, {
        image_url: imageUrl
      })

      if (response.data.success) {
        setRemovedBgUrl(response.data.masked_url)
        toast.success('Background removed successfully!', { id: 'bg-removal' })
      }
    } catch (err) {
      console.error('Background removal error:', err)
      const errorMessage = err.response?.data?.detail || 'Background removal failed'
      toast.error(errorMessage, { id: 'bg-removal' })
      setError(errorMessage)
    } finally {
      setIsProcessing(false)
    }
  }

  // Create project and go to editor
  const handleContinueToEditor = async () => {
    if (!removedBgUrl) return

    try {
      // Create project
      const response = await axios.post(`${API_BASE_URL}/api/projects`, {
        name: projectName || 'Untitled Project',
        canvas_data: {
          product_image: removedBgUrl,
          original_image: preview
        }
      })

      if (response.data.success) {
        const projectId = response.data.project.id
        toast.success('Project created!')
        
        // Navigate to editor
        navigate(`/editor/${projectId}`)
      }
    } catch (err) {
      console.error('Project creation error:', err)
      toast.error('Failed to create project')
    }
  }

  // Clear and reset
  const handleClear = () => {
    setUploadedFile(null)
    setPreview(null)
    setRemovedBgUrl(null)
    setError(null)
    setUploadProgress(0)
    setProjectName('')
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-2 cursor-pointer" onClick={() => navigate('/')}>
              <div className="w-10 h-10 rounded-full bg-gradient-premium flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-bold gradient-text">Creato-Sphere</span>
            </div>

            <button
              onClick={() => navigate('/')}
              className="flex items-center space-x-2 px-4 py-2 rounded-lg hover:bg-secondary transition-colors"
            >
              <Home className="w-4 h-4" />
              <span className="hidden sm:inline">Home</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 py-12">
        {/* Title Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            Upload Your <span className="gradient-text">Product Image</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Start by uploading a product image. Our AI will automatically remove the background 
            and prepare it for creative generation.
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Left: Upload Zone */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
          >
            <div className="space-y-6">
              {/* Dropzone */}
              <div
                {...getRootProps()}
                className={`
                  relative border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer
                  transition-all duration-300 ease-out
                  ${isDragActive 
                    ? 'border-primary bg-primary/5 scale-[1.02]' 
                    : 'border-border hover:border-primary/50 hover:bg-muted/30'
                  }
                  ${uploadedFile ? 'border-primary/50 bg-primary/5' : ''}
                `}
              >
                <input {...getInputProps()} />
                
                <AnimatePresence mode="wait">
                  {!uploadedFile ? (
                    <motion.div
                      key="upload-prompt"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="space-y-4"
                    >
                      <div className="w-20 h-20 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
                        <Upload className="w-10 h-10 text-primary" />
                      </div>
                      
                      <div>
                        <p className="text-lg font-semibold mb-2">
                          {isDragActive ? 'Drop your image here' : 'Drag & drop your image'}
                        </p>
                        <p className="text-sm text-muted-foreground mb-4">
                          or click to browse files
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Supports JPG, PNG, WebP • Max 10MB
                        </p>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="file-info"
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      className="space-y-4"
                    >
                      <div className="w-20 h-20 mx-auto rounded-full bg-green-500/10 flex items-center justify-center">
                        <CheckCircle2 className="w-10 h-10 text-green-500" />
                      </div>
                      
                      <div>
                        <p className="text-lg font-semibold mb-1">
                          {uploadedFile.name}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {(uploadedFile.size / 1024 / 1024).toFixed(2)} MB
                        </p>
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          handleClear()
                        }}
                        className="mt-4 px-4 py-2 text-sm bg-secondary hover:bg-secondary/80 rounded-lg transition-colors inline-flex items-center space-x-2"
                      >
                        <X className="w-4 h-4" />
                        <span>Clear</span>
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Error Display */}
              <AnimatePresence>
                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="p-4 rounded-lg bg-destructive/10 border border-destructive/20 flex items-start space-x-3"
                  >
                    <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-destructive">{error}</p>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Project Name Input */}
              {uploadedFile && !isUploading && !removedBgUrl && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-2"
                >
                  <label className="text-sm font-medium">Project Name</label>
                  <input
                    type="text"
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    placeholder="Enter project name..."
                    className="w-full px-4 py-3 rounded-lg border border-border bg-background focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                  />
                </motion.div>
              )}

              {/* Action Buttons */}
              <div className="space-y-3">
                {uploadedFile && !removedBgUrl && (
                  <motion.button
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    onClick={handleUpload}
                    disabled={isUploading || isProcessing}
                    className="w-full px-6 py-4 bg-primary text-primary-foreground rounded-lg font-medium text-lg hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                  >
                    {isUploading || isProcessing ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span>
                          {isUploading ? 'Uploading...' : 'Processing...'}
                        </span>
                      </>
                    ) : (
                      <>
                        <Wand2 className="w-5 h-5" />
                        <span>Upload & Remove Background</span>
                      </>
                    )}
                  </motion.button>
                )}

                {removedBgUrl && (
                  <motion.button
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    onClick={handleContinueToEditor}
                    className="w-full px-6 py-4 bg-gradient-premium text-white rounded-lg font-medium text-lg hover:opacity-90 transition-opacity flex items-center justify-center space-x-2 shadow-lg shadow-primary/20"
                  >
                    <span>Continue to Editor</span>
                    <ArrowRight className="w-5 h-5" />
                  </motion.button>
                )}
              </div>

              {/* Upload Progress */}
              {isUploading && uploadProgress > 0 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="space-y-2"
                >
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Uploading...</span>
                    <span className="font-medium">{uploadProgress}%</span>
                  </div>
                  <div className="h-2 bg-secondary rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${uploadProgress}%` }}
                      className="h-full bg-primary"
                    />
                  </div>
                </motion.div>
              )}
            </div>
          </motion.div>

          {/* Right: Preview */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
          >
            <div className="sticky top-24 space-y-4">
              <h3 className="text-lg font-semibold mb-4">Preview</h3>
              
              <div className="relative aspect-square rounded-2xl border-2 border-border overflow-hidden bg-muted/30">
                <AnimatePresence mode="wait">
                  {!preview ? (
                    <motion.div
                      key="no-preview"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground"
                    >
                      <ImageIcon className="w-20 h-20 mb-4 opacity-20" />
                      <p className="text-sm">Your image preview will appear here</p>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="preview"
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      className="absolute inset-0"
                    >
                      <img
                        src={removedBgUrl ? `${API_BASE_URL}${removedBgUrl}` : preview}
                        alt="Preview"
                        className="w-full h-full object-contain"
                      />
                      
                      {isProcessing && (
                        <div className="absolute inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center">
                          <div className="text-center">
                            <Loader2 className="w-12 h-12 animate-spin text-primary mx-auto mb-4" />
                            <p className="font-medium">Removing background...</p>
                            <p className="text-sm text-muted-foreground mt-1">This may take a few seconds</p>
                          </div>
                        </div>
                      )}

                      {removedBgUrl && (
                        <motion.div
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="absolute bottom-4 left-4 right-4"
                        >
                          <div className="glass p-3 rounded-lg flex items-center space-x-2">
                            <CheckCircle2 className="w-5 h-5 text-green-500" />
                            <span className="text-sm font-medium">Background removed!</span>
                          </div>
                        </motion.div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Checkerboard pattern for transparency */}
                {preview && (
                  <div 
                    className="absolute inset-0 -z-10"
                    style={{
                      backgroundImage: `
                        linear-gradient(45deg, #ccc 25%, transparent 25%),
                        linear-gradient(-45deg, #ccc 25%, transparent 25%),
                        linear-gradient(45deg, transparent 75%, #ccc 75%),
                        linear-gradient(-45deg, transparent 75%, #ccc 75%)
                      `,
                      backgroundSize: '20px 20px',
                      backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
                      opacity: 0.1
                    }}
                  />
                )}
              </div>

              {/* Tips */}
              <div className="p-4 rounded-lg bg-primary/5 border border-primary/20">
                <h4 className="font-semibold mb-2 flex items-center space-x-2">
                  <Sparkles className="w-4 h-4 text-primary" />
                  <span>Pro Tips</span>
                </h4>
                <ul className="space-y-1 text-sm text-muted-foreground">
                  <li>• Use high-quality product images for best results</li>
                  <li>• Clear, uncluttered backgrounds work best</li>
                  <li>• Ensure good lighting and sharp focus</li>
                  <li>• Recommended resolution: 1024x1024 or higher</li>
                </ul>
              </div>
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  )
}