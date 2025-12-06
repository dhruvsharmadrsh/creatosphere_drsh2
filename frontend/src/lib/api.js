import axios from 'axios'
import { toast } from 'sonner'

// API Configuration
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'
const API_TIMEOUT = 30000 // 30 seconds

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: API_TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor
api.interceptors.request.use(
  (config) => {
    // Add timestamp to prevent caching
    config.params = {
      ...config.params,
      _t: Date.now(),
    }
    
    // Log request in development
    if (import.meta.env.DEV) {
      console.log('🚀 API Request:', config.method.toUpperCase(), config.url)
    }
    
    return config
  },
  (error) => {
    console.error('❌ Request Error:', error)
    return Promise.reject(error)
  }
)

// Response interceptor
api.interceptors.response.use(
  (response) => {
    // Log response in development
    if (import.meta.env.DEV) {
      console.log('✅ API Response:', response.config.url, response.data)
    }
    return response
  },
  (error) => {
    // Handle errors globally
    const message = error.response?.data?.detail || error.message || 'An error occurred'
    
    // Log error
    console.error('❌ API Error:', {
      url: error.config?.url,
      method: error.config?.method,
      status: error.response?.status,
      message,
    })
    
    // Show toast for user-facing errors (except for expected errors)
    if (error.response?.status !== 404) {
      toast.error(message)
    }
    
    return Promise.reject(error)
  }
)

// ============================================================================
// HEALTH CHECK
// ============================================================================

export const healthCheck = {
  /**
   * Check API health status
   */
  check: async () => {
    const response = await api.get('/health')
    return response.data
  },
}

// ============================================================================
// UPLOAD API
// ============================================================================

export const uploadAPI = {
  /**
   * Upload a file
   * @param {File} file - The file to upload
   * @param {Function} onProgress - Progress callback
   */
  uploadFile: async (file, onProgress) => {
    const formData = new FormData()
    formData.append('file', file)
    
    const response = await api.post('/api/upload/file', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total)
        onProgress?.(progress)
      },
    })
    
    return response.data
  },
  
  /**
   * Get upload service status
   */
  getStatus: async () => {
    const response = await api.get('/api/upload/status')
    return response.data
  },
}

// ============================================================================
// AI API
// ============================================================================

export const aiAPI = {
  /**
   * Remove background from image
   * @param {string} imageUrl - URL of the image
   */
  removeBackground: async (imageUrl) => {
    const response = await api.post('/api/ai/remove-bg', {
      image_url: imageUrl,
    })
    return response.data
  },
  
  /**
   * Generate AI background
   * @param {string} preset - Background preset name
   * @param {string} style - Optional style modifier
   * @param {number} seed - Optional seed for reproducibility
   */
  generateBackground: async (preset, style = null, seed = null) => {
    const response = await api.post('/api/ai/generate-bg', {
      preset,
      style,
      seed,
    })
    return response.data
  },
  
  /**
   * Generate ad copy with AI
   * @param {string} productName - Product name
   * @param {Array<string>} attributes - Product attributes
   * @param {string} tone - Tone of copy (premium, casual, etc.)
   * @param {number} count - Number of variations to generate
   */
  generateCopy: async (productName, attributes = [], tone = 'premium', count = 6) => {
    const response = await api.post('/api/ai/generate-copy', {
      product_name: productName,
      attributes,
      tone,
      count,
    })
    return response.data
  },
  
  /**
   * Get available background presets
   */
  getPresets: async () => {
    const response = await api.get('/api/ai/presets')
    return response.data
  },
  
  /**
   * Get AI services status
   */
  getStatus: async () => {
    const response = await api.get('/api/ai/status')
    return response.data
  },
}

// ============================================================================
// COMPLIANCE API
// ============================================================================

export const complianceAPI = {
  /**
   * Check creative compliance
   * @param {Array} elements - Canvas elements to check
   * @param {number} canvasWidth - Canvas width
   * @param {number} canvasHeight - Canvas height
   */
  check: async (elements, canvasWidth, canvasHeight) => {
    const response = await api.post('/api/compliance/check', {
      elements,
      canvas_width: canvasWidth,
      canvas_height: canvasHeight,
    })
    return response.data
  },
  
  /**
   * Get all compliance rules
   */
  getRules: async () => {
    const response = await api.get('/api/compliance/rules')
    return response.data
  },
  
  /**
   * Get compliance service status
   */
  getStatus: async () => {
    const response = await api.get('/api/compliance/status')
    return response.data
  },
}

// ============================================================================
// EXPORT API
// ============================================================================

export const exportAPI = {
  /**
   * Generate exports for multiple formats
   * @param {string} projectId - Project ID
   * @param {Array<string>} formats - Array of format names
   * @param {Object} canvasData - Canvas data
   */
  generate: async (projectId, formats, canvasData) => {
    const response = await api.post('/api/export/generate', {
      project_id: projectId,
      formats,
      canvas_data: canvasData,
    })
    return response.data
  },
  
  /**
   * Get available export formats
   */
  getFormats: async () => {
    const response = await api.get('/api/export/formats')
    return response.data
  },
  
  /**
   * Get export job status
   * @param {string} jobId - Job ID
   */
  getJobStatus: async (jobId) => {
    const response = await api.get(`/api/export/job/${jobId}`)
    return response.data
  },
  
  /**
   * Get export service status
   */
  getStatus: async () => {
    const response = await api.get('/api/export/status')
    return response.data
  },
}

// ============================================================================
// PROJECTS API
// ============================================================================

export const projectsAPI = {
  /**
   * Create a new project
   * @param {string} name - Project name
   * @param {Object} canvasData - Initial canvas data
   */
  create: async (name, canvasData = null) => {
    const response = await api.post('/api/projects', {
      name,
      canvas_data: canvasData,
    })
    return response.data
  },
  
  /**
   * Get all projects
   */
  list: async () => {
    const response = await api.get('/api/projects')
    return response.data
  },
  
  /**
   * Get a specific project
   * @param {string} projectId - Project ID
   */
  get: async (projectId) => {
    const response = await api.get(`/api/projects/${projectId}`)
    return response.data
  },
  
  /**
   * Update a project
   * @param {string} projectId - Project ID
   * @param {string} name - New name (optional)
   * @param {Object} canvasData - New canvas data (optional)
   */
  update: async (projectId, name = null, canvasData = null) => {
    const response = await api.put(`/api/projects/${projectId}`, {
      name,
      canvas_data: canvasData,
    })
    return response.data
  },
  
  /**
   * Delete a project
   * @param {string} projectId - Project ID
   */
  delete: async (projectId) => {
    const response = await api.delete(`/api/projects/${projectId}`)
    return response.data
  },
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Build full URL for uploaded assets
 * @param {string} path - Relative path (e.g., "/uploads/image.png")
 */
export const buildAssetUrl = (path) => {
  if (!path) return null
  if (path.startsWith('http')) return path
  return `${API_BASE_URL}${path}`
}

/**
 * Check if API is reachable
 */
export const checkAPIConnection = async () => {
  try {
    await healthCheck.check()
    return true
  } catch (error) {
    return false
  }
}

/**
 * Retry a function with exponential backoff
 * @param {Function} fn - Function to retry
 * @param {number} maxRetries - Maximum number of retries
 * @param {number} delay - Initial delay in ms
 */
export const retryWithBackoff = async (fn, maxRetries = 3, delay = 1000) => {
  let lastError
  
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn()
    } catch (error) {
      lastError = error
      
      if (i < maxRetries - 1) {
        await new Promise(resolve => setTimeout(resolve, delay * Math.pow(2, i)))
      }
    }
  }
  
  throw lastError
}

// Export the axios instance for custom requests
export default api