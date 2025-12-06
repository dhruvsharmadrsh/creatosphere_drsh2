import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { 
  Sparkles, Save, Download, Undo, Redo, ZoomIn, ZoomOut, 
  Type, Square, Circle, Trash2, Copy, Settings, Layout, 
  Wand2, ArrowLeft, Loader2, CheckCircle, Image as ImageIcon,
  Eye, EyeOff, Layers, X, Grid as GridIcon,
  MousePointer, ChevronDown, Star, AlertCircle, ArrowUp, ArrowDown,
  ChevronsUp, ChevronsDown, Maximize2, Palette, RotateCcw
} from 'lucide-react';

const API_BASE_URL = 'http://127.0.0.1:8000';
const UNSPLASH_ACCESS_KEY = import.meta.env.VITE_UNSPLASH_ACCESS_KEY || null;

const Editor = () => {
  // --- IMPORTANT: support both /editor/:projectId and /editor/:id ---
  const params = useParams();
  const projectId = params.projectId || params.id;

  const canvasRef = useRef(null);
  const contextRef = useRef(null);
  
  const [projectName, setProjectName] = useState('My Creative Project');
  const [elements, setElements] = useState([]);
  const [selectedElement, setSelectedElement] = useState(null);
  const [tool, setTool] = useState('select');
  const [zoom, setZoom] = useState(1);
  const [canvasSize, setCanvasSize] = useState({ width: 1080, height: 1080 });
  const [history, setHistory] = useState([[]]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [showGrid, setShowGrid] = useState(true);
  const [activeTab, setActiveTab] = useState('properties');
  const [complianceScore, setComplianceScore] = useState(null);
  const [showExportDialog, setShowExportDialog] = useState(false);
  const [showAIDialog, setShowAIDialog] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [background, setBackground] = useState('#FFFFFF');
  const [aiError, setAiError] = useState(null);
  const [showStylePicker, setShowStylePicker] = useState(false);
  const [selectedStyle, setSelectedStyle] = useState('modern');
  const [generationHistory, setGenerationHistory] = useState([]);
  const [imageOptions, setImageOptions] = useState([]);
  const [showImagePicker, setShowImagePicker] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [showCanvasSizeDialog, setShowCanvasSizeDialog] = useState(false);
  const [customWidth, setCustomWidth] = useState(1080);
  const [customHeight, setCustomHeight] = useState(1080);
  const [showBackgroundDialog, setShowBackgroundDialog] = useState(false);
  const [savedProjects, setSavedProjects] = useState([]);
  const [showSaveDialog, setShowSaveDialog] = useState(false);

  const [projectLoading, setProjectLoading] = useState(false);
  const [projectLoaded, setProjectLoaded] = useState(false);
  
  // ---------- Styles, templates, backgrounds ----------

  const CREATIVE_STYLES = {
    modern: {
      name: 'Modern',
      colors: ['#000000', '#FFFFFF', '#8B5CF6'],
      fontSize: { headline: 42, subtext: 22 },
      fontFamily: 'Arial',
      description: 'Clean, contemporary design'
    },
    elegant: {
      name: 'Elegant',
      colors: ['#1a1a1a', '#d4af37', '#FFFFFF'],
      fontSize: { headline: 46, subtext: 24 },
      fontFamily: 'Georgia',
      description: 'Sophisticated luxury feel'
    },
    vibrant: {
      name: 'Vibrant',
      colors: ['#FF6B6B', '#4ECDC4', '#FFE66D'],
      fontSize: { headline: 48, subtext: 26 },
      fontFamily: 'Arial',
      description: 'Bold and energetic'
    },
    minimal: {
      name: 'Minimal',
      colors: ['#2c3e50', '#95a5a6', '#ecf0f1'],
      fontSize: { headline: 38, subtext: 20 },
      fontFamily: 'Arial',
      description: 'Simple and clean'
    },
    bold: {
      name: 'Bold',
      colors: ['#000000', '#FF0000', '#FFFF00'],
      fontSize: { headline: 52, subtext: 28 },
      fontFamily: 'Arial',
      description: 'High impact design'
    },
    premium: {
      name: 'Premium',
      colors: ['#1a1a2e', '#0f3460', '#e94560'],
      fontSize: { headline: 44, subtext: 24 },
      fontFamily: 'Georgia',
      description: 'Luxury and exclusivity'
    },
    playful: {
      name: 'Playful',
      colors: ['#FF6B9D', '#FEC368', '#4ECDC4'],
      fontSize: { headline: 44, subtext: 24 },
      fontFamily: 'Arial',
      description: 'Fun and energetic'
    },
    corporate: {
      name: 'Corporate',
      colors: ['#1e3a8a', '#60a5fa', '#f3f4f6'],
      fontSize: { headline: 40, subtext: 22 },
      fontFamily: 'Arial',
      description: 'Professional business'
    },
    retro: {
      name: 'Retro',
      colors: ['#f97316', '#facc15', '#06b6d4'],
      fontSize: { headline: 46, subtext: 24 },
      fontFamily: 'Georgia',
      description: 'Vintage inspired'
    },
    neon: {
      name: 'Neon',
      colors: ['#000000', '#00ff41', '#ff00ff'],
      fontSize: { headline: 48, subtext: 26 },
      fontFamily: 'Arial',
      description: 'Cyberpunk glow'
    },
    nature: {
      name: 'Nature',
      colors: ['#065f46', '#84cc16', '#fef3c7'],
      fontSize: { headline: 42, subtext: 23 },
      fontFamily: 'Georgia',
      description: 'Organic and natural'
    },
    monochrome: {
      name: 'Monochrome',
      colors: ['#000000', '#808080', '#FFFFFF'],
      fontSize: { headline: 44, subtext: 22 },
      fontFamily: 'Arial',
      description: 'Black and white'
    }
  };
  
  const TEMPLATES = {
    instagram_square: { name: "Instagram Square (Post)", width: 1080, height: 1080 },
    instagram_story: { name: "Instagram Story", width: 1080, height: 1920 },
    facebook_post: { name: "Facebook Feed Post", width: 1200, height: 630 },
    facebook_story: { name: "Facebook Story", width: 1080, height: 1920 },
    banner: { name: "Website Banner", width: 1200, height: 300 },
    linkedin_post: { name: "LinkedIn Post", width: 1200, height: 627 },
    twitter_post: { name: "Twitter/X Post", width: 1200, height: 675 },
    youtube_thumbnail: { name: "YouTube Thumbnail", width: 1280, height: 720 }
  };

  const [selectedTemplate, setSelectedTemplate] = useState('instagram_square');
  
  const BG_PRESETS = [
    { id: 'white', name: 'White', value: '#FFFFFF' },
    { id: 'light', name: 'Light Gray', value: '#F5F5F5' },
    { id: 'dark', name: 'Dark', value: '#1a1a1a' },
    { id: 'purple', name: 'Purple', value: '#8B5CF6' },
    { id: 'blue', name: 'Blue', value: '#3B82F6' },
    { id: 'red', name: 'Red', value: '#ef4444' },
    { id: 'green', name: 'Green', value: '#10b981' },
    { id: 'gradient1', name: 'Sunset', value: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' },
    { id: 'gradient2', name: 'Ocean', value: 'linear-gradient(135deg, #667eea 0%, #4facfe 100%)' },
    { id: 'gradient3', name: 'Fire', value: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)' },
    { id: 'gradient4', name: 'Forest', value: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)' },
    { id: 'gradient5', name: 'Lavender', value: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)' },
    { id: 'gradient6', name: 'Peach', value: 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)' },
    { id: 'gradient7', name: 'Mint', value: 'linear-gradient(135deg, #d299c2 0%, #fef9d7 100%)' },
    { id: 'gradient8', name: 'Berry', value: 'linear-gradient(135deg, #ee0979 0%, #ff6a00 100%)' },
    { id: 'gradient9', name: 'Aurora', value: 'linear-gradient(135deg, #00c6ff 0%, #0072ff 100%)' },
    { id: 'gradient10', name: 'Cosmic', value: 'linear-gradient(135deg, #8e2de2 0%, #4a00e0 100%)' },
    { id: 'gradient11', name: 'Paradise', value: 'linear-gradient(135deg, #1cd8d2 0%, #93edc7 100%)' },
    { id: 'gradient12', name: 'Mango', value: 'linear-gradient(135deg, #ffe259 0%, #ffa751 100%)' },
    { id: 'gradient13', name: 'Royal', value: 'linear-gradient(135deg, #141e30 0%, #243b55 100%)' },
    { id: 'gradient14', name: 'Rose', value: 'linear-gradient(135deg, #f857a6 0%, #ff5858 100%)' },
    { id: 'gradient15', name: 'Emerald', value: 'linear-gradient(135deg, #56ab2f 0%, #a8e063 100%)' }
  ];

  // ---------- helpers for dark / light detection ----------

  const getHexFromBackground = (bg) => {
    if (!bg) return '#ffffff';
    if (bg.startsWith('linear-gradient')) {
      const match = bg.match(/#[0-9a-fA-F]{6}/);
      return match ? match[0] : '#ffffff';
    }
    if (bg.startsWith('#')) return bg;
    return '#ffffff';
  };

  const normalizeHex = (hex) => {
    if (hex.length === 4) {
      const r = hex[1];
      const g = hex[2];
      const b = hex[3];
      return `#${r}${r}${g}${g}${b}${b}`;
    }
    return hex;
  };

  const getLuminance = (hex) => {
    const n = normalizeHex(hex);
    const r = parseInt(n.slice(1, 3), 16) / 255;
    const g = parseInt(n.slice(3, 5), 16) / 255;
    const b = parseInt(n.slice(5, 7), 16) / 255;

    const srgb = [r, g, b].map((c) =>
      c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
    );
    return 0.2126 * srgb[0] + 0.7152 * srgb[1] + 0.0722 * srgb[2];
  };

  const isDarkBackground = (bg) => {
    const hex = getHexFromBackground(bg);
    try {
      return getLuminance(hex) < 0.45;
    } catch {
      return false;
    }
  };

  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

  const normalizeImageUrl = (pathOrUrl) => {
    if (!pathOrUrl) return null;
    if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) {
      return pathOrUrl;
    }
    return `${API_BASE_URL}${pathOrUrl}`;
  };

  // Nicely formatted label for selected element
  const getElementLabel = (el) => {
    if (!el) return '';
    switch (el.type) {
      case 'text':
        return 'Text Block';
      case 'rectangle':
        return 'Shape: Rectangle';
      case 'circle':
        return 'Shape: Circle';
      case 'image':
        return 'Image Layer';
      default:
        return 'Element';
    }
  };

  const selectedEl = selectedElement !== null ? elements[selectedElement] : null;

  // ---------- initial canvas setup ----------

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.width = canvasSize.width;
    canvas.height = canvasSize.height;
    contextRef.current = canvas.getContext('2d');

    // Only show placeholder when there is NO projectId
    if (elements.length === 0 && !projectLoading && !projectLoaded && !projectId) {
      const placeholder = {
        type: 'text',
        content: '✨ Click "AI Generate" or add text to start',
        x: canvasSize.width / 2 - 260,
        y: canvasSize.height / 2 - 20,
        width: 520,
        height: 60,
        fontSize: 26,
        fontFamily: 'Arial',
        color: '#9CA3AF',
        opacity: 1,
        rotation: 0,
        locked: false,
        visible: true
      };
      setElements([placeholder]);
      setHistory([[placeholder]]);
      setHistoryIndex(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canvasSize]);

  // ---------- load project from backend (product image from Upload page) ----------

  useEffect(() => {
    const loadProject = async () => {
      if (!projectId) return;

      try {
        setProjectLoading(true);
        const res = await fetch(`${API_BASE_URL}/api/projects/${projectId}`);
        if (!res.ok) throw new Error('Failed to load project');

        const data = await res.json();
        const project = data.project || data;

        if (project.name) setProjectName(project.name);

        const canvasData = project.canvas_data || {};
        const productPath = canvasData.product_image;
        const productUrl = normalizeImageUrl(productPath);

        if (productUrl) {
          const img = new Image();
          img.crossOrigin = 'anonymous';

          img.onload = () => {
            const maxSize = Math.min(canvasSize.width, canvasSize.height) * 0.6;
            const scale = Math.min(maxSize / img.width, maxSize / img.height);

            const width = img.width * scale;
            const height = img.height * scale;

            const imageElement = {
              id: `el-${Date.now()}-product`,
              type: 'image',
              img,
              imageData: productUrl,
              x: (canvasSize.width - width) / 2,
              y: (canvasSize.height - height) / 2,
              width,
              height,
              opacity: 1,
              rotation: 0,
              locked: false,
              visible: true
            };

            const initialElements = [imageElement];
            setElements(initialElements);
            setHistory([JSON.parse(JSON.stringify(initialElements))]);
            setHistoryIndex(0);
            setProjectLoaded(true);
            setProjectLoading(false);
          };

          img.onerror = () => {
            console.error('Failed to load product image');
            setProjectLoaded(true);
            setProjectLoading(false);
          };

          img.src = productUrl;
        } else {
          setProjectLoaded(true);
          setProjectLoading(false);
        }
      } catch (err) {
        console.error('Project load error:', err);
        setProjectLoaded(true);
        setProjectLoading(false);
      }
    };

    loadProject();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId]);

  // ---------- render canvas whenever elements / background change ----------

  useEffect(() => {
    renderCanvas();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elements, selectedElement, showGrid, background]);

  // Load saved projects list
  useEffect(() => {
    const saved = localStorage.getItem('savedProjects');
    if (saved) {
      setSavedProjects(JSON.parse(saved));
    }
  }, []);

  // ---------- canvas rendering ----------

  const renderCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = contextRef.current;
    if (!canvas || !ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // background
    if (background.startsWith('linear-gradient')) {
      const gradientMatch = background.match(/#[0-9a-fA-F]{6}/g);
      if (gradientMatch && gradientMatch.length >= 2) {
        const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
        grad.addColorStop(0, gradientMatch[0]);
        grad.addColorStop(1, gradientMatch[1]);
        ctx.fillStyle = grad;
      } else {
        ctx.fillStyle = '#FFFFFF';
      }
    } else {
      ctx.fillStyle = background;
    }
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // grid
    if (showGrid) {
      ctx.strokeStyle = '#E5E7EB';
      ctx.lineWidth = 1;
      for (let x = 0; x < canvas.width; x += 50) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
      }
      for (let y = 0; y < canvas.height; y += 50) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
      }
    }

    elements.forEach((element, index) => {
      if (!element.visible) return;

      ctx.save();
      ctx.globalAlpha = element.opacity || 1;

      if (element.rotation) {
        const centerX = element.x + element.width / 2;
        const centerY = element.y + element.height / 2;
        ctx.translate(centerX, centerY);
        ctx.rotate((element.rotation * Math.PI) / 180);
        ctx.translate(-centerX, -centerY);
      }

      switch (element.type) {
        case 'text': {
          ctx.font = `${element.fontWeight || 'normal'} ${element.fontSize}px ${element.fontFamily || 'Arial'}`;
          ctx.fillStyle = element.color || '#000000';
          ctx.textAlign = element.textAlign || 'left';
          ctx.textBaseline = 'top';
          
          const words = element.content.split(' ');
          let line = '';
          let y = element.y;
          const lineHeight = element.fontSize * 1.2;
          const maxWidth = element.width;

          for (let n = 0; n < words.length; n++) {
            const testLine = line + words[n] + ' ';
            const metrics = ctx.measureText(testLine);
            const testWidth = metrics.width;
            
            if (testWidth > maxWidth && n > 0) {
              const xPos = element.textAlign === 'center' ? element.x + maxWidth / 2 : element.x;
              ctx.fillText(line, xPos, y);
              line = words[n] + ' ';
              y += lineHeight;
            } else {
              line = testLine;
            }
          }
          const xPos = element.textAlign === 'center' ? element.x + maxWidth / 2 : element.x;
          ctx.fillText(line, xPos, y);
          break;
        }

        case 'rectangle':
          ctx.fillStyle = element.color || '#000000';
          if (element.cornerRadius) {
            roundRect(ctx, element.x, element.y, element.width, element.height, element.cornerRadius);
            ctx.fill();
          } else {
            ctx.fillRect(element.x, element.y, element.width, element.height);
          }
          break;

        case 'circle':
          ctx.fillStyle = element.color || '#000000';
          ctx.beginPath();
          ctx.arc(
            element.x + element.width / 2,
            element.y + element.height / 2,
            element.width / 2,
            0,
            Math.PI * 2
          );
          ctx.fill();
          break;

        case 'image':
          if (element.img && element.img.complete) {
            ctx.drawImage(element.img, element.x, element.y, element.width, element.height);
          }
          break;

        default:
          break;
      }

      // selection
      if (selectedElement === index) {
        ctx.strokeStyle = '#8B5CF6';
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 4]);
        ctx.strokeRect(element.x - 4, element.y - 4, element.width + 8, element.height + 8);
        ctx.setLineDash([]);

        const handles = [
          { x: element.x + element.width, y: element.y + element.height }
        ];
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#8B5CF6';
        ctx.lineWidth = 2;
        handles.forEach(handle => {
          ctx.fillRect(handle.x - 6, handle.y - 6, 12, 12);
          ctx.strokeRect(handle.x - 6, handle.y - 6, 12, 12);
        });
      }

      ctx.restore();
    });
  };

  const roundRect = (ctx, x, y, width, height, radius) => {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  };

  // ---------- history helpers ----------

  const addToHistory = (newElements) => {
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(JSON.parse(JSON.stringify(newElements)));
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  };

  const addElement = (element) => {
    const newElement = { id: `el-${Date.now()}-${Math.random()}`, ...element };
    const newElements = [...elements, newElement];
    setElements(newElements);
    addToHistory(newElements);
    setSelectedElement(newElements.length - 1);
  };

  const undo = () => {
    if (historyIndex > 0) {
      setHistoryIndex(historyIndex - 1);
      setElements(JSON.parse(JSON.stringify(history[historyIndex - 1])));
      setSelectedElement(null);
    }
  };

  const redo = () => {
    if (historyIndex < history.length - 1) {
      setHistoryIndex(historyIndex + 1);
      setElements(JSON.parse(JSON.stringify(history[historyIndex + 1])));
      setSelectedElement(null);
    }
  };

  // ---------- basic element actions ----------

  const handleAddText = () => {
    addElement({
      type: 'text',
      content: 'Edit your headline',
      x: canvasSize.width / 2 - 150,
      y: canvasSize.height / 2 - 25,
      width: 300,
      height: 60,
      fontSize: 36,
      fontFamily: 'Arial',
      color: '#000000',
      opacity: 1,
      rotation: 0,
      locked: false,
      visible: true,
      textAlign: 'center',
      fontWeight: 'bold'
    });
  };

  const handleAddShape = (type) => {
    addElement({
      type,
      x: canvasSize.width / 2 - 75,
      y: canvasSize.height / 2 - 75,
      width: 150,
      height: 150,
      color: '#8B5CF6',
      opacity: 1,
      rotation: 0,
      locked: false,
      visible: true,
      cornerRadius: type === 'rectangle' ? 8 : 0
    });
  };

  const handleAddImage = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = (e) => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
          const img = new Image();
          img.onload = () => {
            const maxSize = 300;
            const scale = Math.min(maxSize / img.width, maxSize / img.height);
            addElement({
              type: 'image',
              img: img,
              imageData: event.target.result,
              x: canvasSize.width / 2 - (img.width * scale) / 2,
              y: canvasSize.height / 2 - (img.height * scale) / 2,
              width: img.width * scale,
              height: img.height * scale,
              opacity: 1,
              rotation: 0,
              locked: false,
              visible: true
            });
          };
          img.src = event.target.result;
        };
        reader.readAsDataURL(file);
      }
    };
    input.click();
  };

  // ---------- canvas mouse handlers ----------

  const handleCanvasMouseDown = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / zoom;
    const y = (e.clientY - rect.top) / zoom;

    let clickedIndex = -1;
    for (let i = elements.length - 1; i >= 0; i--) {
      const el = elements[i];
      if (!el.visible || el.locked) continue;

      if (selectedElement === i) {
        const handleX = el.x + el.width;
        const handleY = el.y + el.height;
        if (Math.abs(x - handleX) < 10 && Math.abs(y - handleY) < 10) {
          setIsResizing(true);
          return;
        }
      }

      if (x >= el.x && x <= el.x + el.width && y >= el.y && y <= el.y + el.height) {
        clickedIndex = i;
        break;
      }
    }

    if (clickedIndex !== -1) {
      setSelectedElement(clickedIndex);
      setIsDragging(true);
      setDragOffset({ x: x - elements[clickedIndex].x, y: y - elements[clickedIndex].y });
    } else {
      setSelectedElement(null);
    }
  };

  const handleCanvasMouseMove = (e) => {
    if (!isDragging && !isResizing) return;
    if (selectedElement === null) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / zoom;
    const y = (e.clientY - rect.top) / zoom;

    const newElements = [...elements];
    
    if (isResizing) {
      const el = newElements[selectedElement];
      newElements[selectedElement] = {
        ...el,
        width: Math.max(20, x - el.x),
        height: Math.max(20, y - el.y)
      };
    } else if (isDragging) {
      newElements[selectedElement] = {
        ...newElements[selectedElement],
        x: x - dragOffset.x,
        y: y - dragOffset.y
      };
    }
    
    setElements(newElements);
  };

  const handleCanvasMouseUp = () => {
    if (isDragging || isResizing) {
      addToHistory(elements);
    }
    setIsDragging(false);
    setIsResizing(false);
  };

  // ---------- element updates / alignment ----------

  const updateElement = (property, value) => {
    if (selectedElement === null) return;
    const newElements = [...elements];
    newElements[selectedElement] = {
      ...newElements[selectedElement],
      [property]: value
    };
    setElements(newElements);
  };

  const deleteElement = () => {
    if (selectedElement === null) return;
    const newElements = elements.filter((_, i) => i !== selectedElement);
    setElements(newElements);
    setSelectedElement(null);
    addToHistory(newElements);
  };

  const duplicateElement = () => {
    if (selectedElement === null) return;
    const element = JSON.parse(JSON.stringify(elements[selectedElement]));
    element.id = `el-${Date.now()}-${Math.random()}`;
    element.x += 20;
    element.y += 20;
    addElement(element);
  };

  const bringToFront = () => {
    if (selectedElement === null) return;
    const newElements = [...elements];
    const element = newElements.splice(selectedElement, 1)[0];
    newElements.push(element);
    setElements(newElements);
    setSelectedElement(newElements.length - 1);
    addToHistory(newElements);
  };

  const sendToBack = () => {
    if (selectedElement === null) return;
    const newElements = [...elements];
    const element = newElements.splice(selectedElement, 1)[0];
    newElements.unshift(element);
    setElements(newElements);
    setSelectedElement(0);
    addToHistory(newElements);
  };

  const bringForward = () => {
    if (selectedElement === null || selectedElement === elements.length - 1) return;
    const newElements = [...elements];
    [newElements[selectedElement], newElements[selectedElement + 1]] = 
      [newElements[selectedElement + 1], newElements[selectedElement]];
    setElements(newElements);
    setSelectedElement(selectedElement + 1);
    addToHistory(newElements);
  };

  const sendBackward = () => {
    if (selectedElement === null || selectedElement === 0) return;
    const newElements = [...elements];
    [newElements[selectedElement], newElements[selectedElement - 1]] = 
      [newElements[selectedElement - 1], newElements[selectedElement]];
    setElements(newElements);
    setSelectedElement(selectedElement - 1);
    addToHistory(newElements);
  };

  const alignElements = (alignment) => {
    if (selectedElement === null) return;
    
    const newElements = [...elements];
    const element = newElements[selectedElement];
    
    switch(alignment) {
      case 'left':
        element.x = 50;
        break;
      case 'center':
        element.x = (canvasSize.width - element.width) / 2;
        break;
      case 'right':
        element.x = canvasSize.width - element.width - 50;
        break;
      case 'top':
        element.y = 50;
        break;
      case 'middle':
        element.y = (canvasSize.height - element.height) / 2;
        break;
      case 'bottom':
        element.y = canvasSize.height - element.height - 50;
        break;
      default:
        break;
    }
    
    setElements(newElements);
    addToHistory(newElements);
  };

  // ---------- UPDATED: applyTemplate (preserve + scale layout) ----------

  const applyTemplate = () => {
    const template = TEMPLATES[selectedTemplate];
    if (!template) return;

    const newWidth = template.width;
    const newHeight = template.height;

    const scaleX = newWidth / canvasSize.width;
    const scaleY = newHeight / canvasSize.height;
    const scale = Math.min(scaleX, scaleY);

    const scaledElements = elements.map(el => ({
      ...el,
      x: el.x * scale,
      y: el.y * scale,
      width: el.width * scale,
      height: el.height * scale
    }));

    setCanvasSize({ width: newWidth, height: newHeight });
    setElements(scaledElements);
    addToHistory(scaledElements);
    setSelectedElement(null);
  };

  // ---------- UPDATED: applyCustomCanvasSize (preserve + scale layout) ----------

  const applyCustomCanvasSize = () => {
    const newWidth = customWidth || 1080;
    const newHeight = customHeight || 1080;

    const scaleX = newWidth / canvasSize.width;
    const scaleY = newHeight / canvasSize.height;
    const scale = Math.min(scaleX, scaleY);

    const scaledElements = elements.map(el => ({
      ...el,
      x: el.x * scale,
      y: el.y * scale,
      width: el.width * scale,
      height: el.height * scale
    }));

    setCanvasSize({ width: newWidth, height: newHeight });
    setElements(scaledElements);
    addToHistory(scaledElements);
    setSelectedElement(null);
    setShowCanvasSizeDialog(false);
  };

  // ---------- compliance, export, save/load ----------

  const checkCompliance = () => {
    const checks = {
      hasLogo: elements.some(e => e.type === 'image'),
      hasText: elements.some(e => e.type === 'text'),
      textReadable: elements.filter(e => e.type === 'text').every(e => e.fontSize >= 16),
      elementsInBounds: elements.every(e => 
        e.x >= 0 && e.y >= 0 && 
        e.x + e.width <= canvasSize.width && 
        e.y + e.height <= canvasSize.height
      )
    };

    const passed = Object.values(checks).filter(v => v).length;
    const total = Object.values(checks).length;
    const score = Math.round((passed / total) * 100);

    setComplianceScore({
      score,
      passed,
      failed: total - passed,
      warnings: 0,
      details: checks
    });
  };

  const handleExport = () => {
    const canvas = canvasRef.current;
    const link = document.createElement('a');
    link.download = `${projectName.replace(/\s+/g, '_')}.png`;
    link.href = canvas.toDataURL('image/png', 1.0);
    link.click();
    setShowExportDialog(false);
  };

  const handleSave = () => {
    const projectData = {
      id: Date.now(),
      name: projectName,
      elements: elements,
      background: background,
      canvasSize: canvasSize,
      timestamp: new Date().toISOString()
    };

    const updatedProjects = [projectData, ...savedProjects.slice(0, 9)];
    setSavedProjects(updatedProjects);
    localStorage.setItem('savedProjects', JSON.stringify(updatedProjects));
    setShowSaveDialog(true);
    
    setTimeout(() => setShowSaveDialog(false), 2000);
  };

  const handleLoadProject = (e) => {
    const id = Number(e.target.value);
    if (!id) return;
    const project = savedProjects.find(p => p.id === id);
    if (!project) return;

    setProjectName(project.name);
    setElements(project.elements || []);
    setBackground(project.background || '#FFFFFF');
    setCanvasSize(project.canvasSize || { width: 1080, height: 1080 });
    setHistory([project.elements || []]);
    setHistoryIndex(0);
    setSelectedElement(null);
  };

  const handleReset = () => {
    if (window.confirm('Are you sure you want to reset? All unsaved changes will be lost.')) {
      setElements([]);
      setSelectedElement(null);
      setHistory([[]]);
      setHistoryIndex(0);
      setBackground('#FFFFFF');
      setProjectName('My Creative Project');
      setZoom(1);
    }
  };

  // ---------- Unsplash image fetch (10 suggestions) ----------

  const fetchUnsplashImages = async (query) => {
    if (!UNSPLASH_ACCESS_KEY) return [];

    try {
      const res = await fetch(
        `https://api.unsplash.com/search/photos?query=${encodeURIComponent(
          query || 'creative background'
        )}&per_page=10&orientation=landscape&client_id=${UNSPLASH_ACCESS_KEY}`
      );

      if (!res.ok) return [];
      const json = await res.json();

      return (json.results || []).map((photo) => ({
        url: photo.urls?.regular,
        thumbnail: photo.urls?.thumb,
        description: photo.alt_description || photo.description || 'Unsplash image',
        source: 'unsplash',
        authorName: photo.user?.name,
        authorLink: photo.links?.html
      }));
    } catch (err) {
      console.error('Unsplash fetch error:', err);
      return [];
    }
  };

  // ---------- UPDATED AI generation (better heading alignment + keep non-text) ----------

  const generateWithAI = async () => {
    if (!aiPrompt.trim()) {
      setAiError('Please enter a description for your creative');
      return;
    }
    setAiLoading(true);
    setAiError(null);

    try {
      const style = CREATIVE_STYLES[selectedStyle];
      
      const response = await fetch(`${API_BASE_URL}/api/ai-generation/generate-creative`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt: aiPrompt,
          style: selectedStyle,
          provider: 'gemini',
          num_images: 10,
          generate_backgrounds: true
        })
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const data = await response.json();
      
      if (!data.success) {
        console.error("AI Generation issue:", data.error);
      }

      // background from backend
      if (data.background_options && data.background_options.length > 0) {
        const bgOption = data.background_options[0];
        if (bgOption.type === 'gradient' || bgOption.type === 'pattern' || bgOption.type === 'color') {
          setBackground(bgOption.value);
        }
      }

      // images from backend + Unsplash (up to 10)
      let images = [];
      if (Array.isArray(data.image_options) && data.image_options.length > 0) {
        images = data.image_options;
      }

      const unsplashImages = await fetchUnsplashImages(aiPrompt);
      if (unsplashImages.length > 0) {
        images = [
          ...unsplashImages,
          ...images
        ].slice(0, 10);
      }

      if (images.length > 0) {
        setImageOptions(images);
        setShowImagePicker(true);
        setSelectedImageIndex(0);
      }

      const suggestions = {
        headline: data.headline || "New Creative",
        subtext: data.subtext || "Generated description",
        cta: data.cta || "Learn More"
      };
      
      setGenerationHistory(prev => [{
        id: Date.now(),
        prompt: aiPrompt,
        provider: 'gemini',
        style: selectedStyle,
        result: suggestions,
        timestamp: new Date().toISOString()
      }, ...prev.slice(0, 9)]);
      
      // keep only non-text elements (e.g., product images)
      const nonTextElements = elements.filter(e => e.type !== 'text');
      const newElements = [...nonTextElements];
      
      const colors = style.colors;
      const fullWidth = canvasSize.width;
      const sidePadding = Math.round(fullWidth * 0.1);
      const textMaxWidth = fullWidth - sidePadding * 2;
      const topMargin = Math.round(canvasSize.height * 0.18);
      const safeMargin = 80;
      const lineGap = 16;

      // auto-contrast based on background
      const darkBg = isDarkBackground(background);
      const headlineColor = darkBg ? '#FFFFFF' : colors[0];
      const subtextColor = darkBg ? '#F9FAFB' : (colors[1] || colors[0]);
      const ctaBgColor = darkBg ? '#FBBF24' : (colors[2] || colors[0]);
      const ctaTextColor = darkBg ? '#111827' : '#FFFFFF';

      let currentY = topMargin;

      // HEADLINE - full width, centered
      if (suggestions.headline) {
        const headlineFontSize = style.fontSize.headline;
        const headlineHeight = headlineFontSize * 1.4 * 2; // approx 2 lines

        newElements.push({
          id: `el-${Date.now()}-headline`,
          type: 'text',
          content: suggestions.headline,
          x: 0,
          y: currentY,
          width: fullWidth,
          height: headlineHeight,
          fontSize: headlineFontSize,
          fontFamily: style.fontFamily,
          color: headlineColor,
          opacity: 1,
          rotation: 0,
          locked: false,
          visible: true,
          fontWeight: 'bold',
          textAlign: 'center'
        });

        currentY += headlineHeight + lineGap;
      }
      
      // SUBTEXT - centered, narrower width
      if (suggestions.subtext) {
        const subFontSize = style.fontSize.subtext;
        const subtextHeight = subFontSize * 1.4 * 3; // approx 3 lines

        newElements.push({
          id: `el-${Date.now()}-subtext`,
          type: 'text',
          content: suggestions.subtext,
          x: sidePadding,
          y: currentY,
          width: textMaxWidth,
          height: subtextHeight,
          fontSize: subFontSize,
          fontFamily: style.fontFamily,
          color: subtextColor,
          opacity: 1,
          rotation: 0,
          locked: false,
          visible: true,
          textAlign: 'center'
        });

        currentY += subtextHeight + 24;
      }
      
      // CTA - centered button near the bottom
      if (suggestions.cta) {
        const ctaWidth = 300;
        const ctaHeight = 60;

        const minY = Math.max(currentY + 20, canvasSize.height * 0.55);
        const maxY = canvasSize.height - ctaHeight - safeMargin;
        const idealY = canvasSize.height * 0.75;
        const ctaY = clamp(idealY, minY, maxY);
        
        newElements.push({
          id: `el-${Date.now()}-cta-bg`,
          type: 'rectangle',
          x: (canvasSize.width - ctaWidth) / 2,
          y: ctaY,
          width: ctaWidth,
          height: ctaHeight,
          color: ctaBgColor,
          opacity: 1,
          rotation: 0,
          locked: false,
          visible: true,
          cornerRadius: 30
        });

        newElements.push({
          id: `el-${Date.now()}-cta-text`,
          type: 'text',
          content: suggestions.cta,
          x: (canvasSize.width - ctaWidth) / 2,
          y: ctaY + 16,
          width: ctaWidth,
          height: 28,
          fontSize: 24,
          fontFamily: style.fontFamily,
          color: ctaTextColor,
          opacity: 1,
          rotation: 0,
          locked: false,
          visible: true,
          fontWeight: 'bold',
          textAlign: 'center'
        });
      }

      setElements(newElements);
      addToHistory(newElements);
      
      if (images.length === 0) {
        setShowAIDialog(false);
        setAiPrompt('');
      }
      
    } catch (error) {
      console.error('AI generation error:', error);
      setAiError(error.message || 'Failed to generate content. Please try again.');
    } finally {
      setAiLoading(false);
    }
  };

  // ---------- apply selected background image (cover canvas) ----------

  const applySelectedImage = async () => {
    if (!imageOptions[selectedImageIndex]) return;
    const selectedImage = imageOptions[selectedImageIndex];
    const img = new Image();
    img.crossOrigin = "anonymous";

    try {
      await new Promise((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = (e) => reject(e);
        img.src = selectedImage.url;
      });

      // cover canvas: keep aspect ratio, center crop
      const scale = Math.max(
        canvasSize.width / img.width,
        canvasSize.height / img.height
      );
      const drawWidth = img.width * scale;
      const drawHeight = img.height * scale;
      const offsetX = (canvasSize.width - drawWidth) / 2;
      const offsetY = (canvasSize.height - drawHeight) / 2;

      const newElements = [...elements];
      newElements.unshift({
        id: `el-${Date.now()}-bg`,
        type: 'image',
        img: img,
        imageData: selectedImage.url,
        x: offsetX,
        y: offsetY,
        width: drawWidth,
        height: drawHeight,
        opacity: 0.75,
        rotation: 0,
        locked: false,
        visible: true
      });

      setElements(newElements);
      addToHistory(newElements);
      setShowImagePicker(false);
      setShowAIDialog(false);
      setAiPrompt('');
      setImageOptions([]);
    } catch (error) {
      console.error('Failed to load selected image:', error);
      alert('Failed to load image. Please try another option.');
    }
  };

  // ---------- keyboard shortcuts + arrow-key nudging ----------

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Delete' && selectedElement !== null) {
        deleteElement();
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        duplicateElement();
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      }

      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        redo();
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === ']') {
        e.preventDefault();
        bringForward();
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === '[') {
        e.preventDefault();
        sendBackward();
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSave();
      }

      // Arrow keys to move selected element
      if (selectedElement !== null && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const newElements = [...elements];
        const el = newElements[selectedElement];
        if (!el) return;

        if (e.key === 'ArrowUp') el.y -= step;
        if (e.key === 'ArrowDown') el.y += step;
        if (e.key === 'ArrowLeft') el.x -= step;
        if (e.key === 'ArrowRight') el.x += step;

        // keep within some extended bounds
        el.x = clamp(el.x, -canvasSize.width, canvasSize.width * 2);
        el.y = clamp(el.y, -canvasSize.height, canvasSize.height * 2);

        setElements(newElements);
        addToHistory(newElements);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedElement, elements, canvasSize, savedProjects]);

  // ---------- JSX ----------

  return (
    <div className="h-screen bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 flex flex-col">
      {/* Save Success Toast */}
      {showSaveDialog && (
        <div className="fixed top-4 right-4 z-50 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg flex items-center space-x-2 animate-fade-in">
          <CheckCircle className="w-5 h-5" />
          <span className="font-medium">Project saved successfully!</span>
        </div>
      )}

      {/* HEADER - UPDATED FOR RESPONSIVENESS + DARK MODE */}
      <header className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 px-3 sm:px-4 py-2 flex-shrink-0">
        <div className="flex flex-col gap-3 w-full">
          {/* Top row: brand + minimal info */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center space-x-3">
              <button
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg"
                title="Back"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="flex items-center space-x-2">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 flex items-center justify-center shadow-md">
                  <Sparkles className="w-5 h-5 text-white" />
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wide text-purple-600">
                    CreatoSphere Studio
                  </span>
                  <div className="flex items-center">
                    <input
                      type="text"
                      value={projectName}
                      onChange={(e) => setProjectName(e.target.value)}
                      className="font-semibold bg-transparent border-none focus:outline-none focus:ring-2 focus:ring-purple-200 dark:focus:ring-purple-500 rounded px-1 text-sm md:text-base"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Canvas info + Load project (hidden on very small screens) */}
            <div className="hidden sm:flex items-center space-x-2">
              <div className="hidden md:flex flex-col items-end mr-2 text-[11px] text-gray-500 dark:text-gray-400">
                <span className="font-medium">
                  Canvas: {canvasSize.width} × {canvasSize.height}px
                </span>
                <span className="flex items-center space-x-1">
                  <Layout className="w-3 h-3" />
                  <span>
                    {TEMPLATES[selectedTemplate]?.name || 'Custom Size'}
                  </span>
                </span>
              </div>

              {savedProjects.length > 0 && (
                <select
                  defaultValue=""
                  onChange={handleLoadProject}
                  className="px-2 py-1 border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 rounded-lg text-xs md:text-sm"
                >
                  <option value="">Load project…</option>
                  {savedProjects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* Bottom row: ALL ACTION BUTTONS (now wrap nicely on all screens) */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {/* Undo / Redo */}
            <button
              onClick={undo}
              disabled={historyIndex <= 0}
              className="px-2 py-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-30 flex items-center"
              title="Undo (Ctrl+Z)"
            >
              <Undo className="w-4 h-4" />
              <span className="hidden sm:inline text-xs md:text-sm ml-1">Undo</span>
            </button>
            <button
              onClick={redo}
              disabled={historyIndex >= history.length - 1}
              className="px-2 py-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-30 flex items-center"
              title="Redo (Ctrl+Shift+Z)"
            >
              <Redo className="w-4 h-4" />
              <span className="hidden sm:inline text-xs md:text-sm ml-1">Redo</span>
            </button>

            <div className="hidden sm:block w-px h-6 bg-gray-300 dark:bg-gray-700 mx-1" />

            {/* Zoom */}
            <button
              onClick={() => setZoom(Math.max(0.25, zoom - 0.1))}
              className="px-2 py-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
              title="Zoom Out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="text-xs sm:text-sm min-w-[48px] text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              onClick={() => setZoom(Math.min(2, zoom + 0.1))}
              className="px-2 py-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
              title="Zoom In"
            >
              <ZoomIn className="w-4 h-4" />
            </button>

            <div className="hidden sm:block w-px h-6 bg-gray-300 dark:bg-gray-700 mx-1" />

            {/* Grid / Canvas / Background / Reset */}
            <button
              onClick={() => setShowGrid(!showGrid)}
              className={`px-2 py-1 rounded-lg flex items-center ${
                showGrid
                  ? 'bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300'
                  : 'hover:bg-gray-100 dark:hover:bg-gray-800'
              }`}
              title="Toggle Grid"
            >
              <GridIcon className="w-4 h-4" />
              <span className="hidden md:inline text-xs ml-1">Grid</span>
            </button>
            <button
              onClick={() => setShowCanvasSizeDialog(true)}
              className="px-2 py-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 flex items-center"
              title="Resize Canvas"
            >
              <Maximize2 className="w-4 h-4" />
              <span className="hidden md:inline text-xs ml-1">Size</span>
            </button>
            <button
              onClick={() => setShowBackgroundDialog(true)}
              className="px-2 py-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 flex items-center"
              title="Change Background"
            >
              <Palette className="w-4 h-4" />
              <span className="hidden md:inline text-xs ml-1">BG</span>
            </button>
            <button
              onClick={handleReset}
              className="px-2 py-1 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/40 text-red-600 dark:text-red-400 flex items-center"
              title="Reset Canvas"
            >
              <RotateCcw className="w-4 h-4" />
              <span className="hidden md:inline text-xs ml-1">Reset</span>
            </button>

            {/* Spacer pushes primary actions to right on bigger screens, but allows wrap */}
            <div className="flex-1 min-w-[8px]" />

            {/* AI Generate, Save, Export (always visible, responsive) */}
            <button
              onClick={() => setShowAIDialog(true)}
              className="px-3 sm:px-4 py-1.5 sm:py-2 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg hover:opacity-90 flex items-center space-x-1.5 shadow-sm text-xs sm:text-sm"
            >
              <Sparkles className="w-4 h-4" />
              <span>AI Generate</span>
            </button>
            <button
              onClick={handleSave}
              className="px-3 sm:px-4 py-1.5 sm:py-2 border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 flex items-center space-x-1.5 text-xs sm:text-sm"
              title="Save (Ctrl+S)"
            >
              <Save className="w-4 h-4" />
              <span>Save</span>
            </button>
            <button
              onClick={() => setShowExportDialog(true)}
              className="px-3 sm:px-4 py-1.5 sm:py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center space-x-1.5 text-xs sm:text-sm"
            >
              <Download className="w-4 h-4" />
              <span>Export</span>
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Toolbar */}
        <aside className="w-16 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 flex flex-col items-center py-4 space-y-2">
          <button
            onClick={() => setTool('select')}
            className={`w-12 h-12 flex items-center justify-center rounded-lg ${
              tool === 'select' ? 'bg-purple-100 dark:bg-purple-900/40' : 'hover:bg-gray-100 dark:hover:bg-gray-800'
            }`}
            title="Select (Move)"
          >
            <MousePointer className="w-5 h-5" />
          </button>
          <button
            onClick={handleAddText}
            className="w-12 h-12 flex items-center justify-center rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
            title="Add Text"
          >
            <Type className="w-5 h-5" />
          </button>
          <button
            onClick={() => handleAddShape('rectangle')}
            className="w-12 h-12 flex items-center justify-center rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
            title="Add Rectangle"
          >
            <Square className="w-5 h-5" />
          </button>
          <button
            onClick={() => handleAddShape('circle')}
            className="w-12 h-12 flex items-center justify-center rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
            title="Add Circle"
          >
            <Circle className="w-5 h-5" />
          </button>
          <button
            onClick={handleAddImage}
            className="w-12 h-12 flex items-center justify-center rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
            title="Upload Image"
          >
            <ImageIcon className="w-5 h-5" />
          </button>
          <div className="w-10 h-px bg-gray-200 dark:bg-gray-700 my-2" />
          <button
            onClick={duplicateElement}
            disabled={selectedElement === null}
            className="w-12 h-12 flex items-center justify-center rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-30"
            title="Duplicate (Ctrl+D)"
          >
            <Copy className="w-5 h-5" />
          </button>
          <button
            onClick={deleteElement}
            disabled={selectedElement === null}
            className="w-12 h-12 flex items-center justify-center rounded-lg hover:bg-red-50 dark:hover:bg-red-900/40 text-red-600 dark:text-red-400 disabled:opacity-30"
            title="Delete (Del)"
          >
            <Trash2 className="w-5 h-5" />
          </button>
        </aside>

        {/* Canvas */}
        <main className="flex-1 bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-900 dark:to-gray-950 p-4 sm:p-8 flex items-center justify-center overflow-auto">
          <div style={{ transform: `scale(${zoom})`, transformOrigin: 'center' }}>
            <canvas
              ref={canvasRef}
              onMouseDown={handleCanvasMouseDown}
              onMouseMove={handleCanvasMouseMove}
              onMouseUp={handleCanvasMouseUp}
              onMouseLeave={handleCanvasMouseUp}
              className="shadow-2xl rounded-lg cursor-crosshair bg-white"
            />
          </div>
        </main>

{/* Properties Panel */}
<aside className="w-80 bg-white dark:bg-gray-900 border-l border-gray-200 dark:border-gray-800 overflow-y-auto">
  {/* Tabs header */}
  <div className="border-b border-gray-200 dark:border-gray-800">
    <div className="flex">
      {['properties', 'templates', 'layers'].map((tab) => (
        <button
          key={tab}
          onClick={() => setActiveTab(tab)}
          className={`flex-1 px-4 py-3 text-xs sm:text-sm font-medium ${
            activeTab === tab
              ? 'border-b-2 border-purple-600 text-purple-600'
              : 'text-gray-600 dark:text-gray-300'
          }`}
        >
          {tab === 'properties' && (
            <Settings className="w-4 h-4 inline mr-2" />
          )}
          {tab === 'templates' && (
            <Layout className="w-4 h-4 inline mr-2" />
          )}
          {tab === 'layers' && (
            <Layers className="w-4 h-4 inline mr-2" />
          )}
          {tab === 'properties' && 'Element & Design'}
          {tab === 'templates' && 'Canvas Presets'}
          {tab === 'layers' && 'Layers'}
        </button>
      ))}
    </div>
  </div>

  {/* Tab content */}
  <div className="p-4 space-y-4">
    {/* ---------- PROPERTIES TAB ---------- */}
    {activeTab === 'properties' && (
      <>
        {selectedElement !== null && elements[selectedElement] ? (
          <>
            <div className="mb-2">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400 dark:text-gray-500">
                Selected Element
              </p>
              <div className="flex items-center justify-between mt-1">
                <div className="flex items-center space-x-2">
                  {selectedEl?.type === 'text' && (
                    <Type className="w-4 h-4 text-purple-500" />
                  )}
                  {selectedEl?.type === 'rectangle' && (
                    <Square className="w-4 h-4 text-purple-500" />
                  )}
                  {selectedEl?.type === 'circle' && (
                    <Circle className="w-4 h-4 text-purple-500" />
                  )}
                  {selectedEl?.type === 'image' && (
                    <ImageIcon className="w-4 h-4 text-purple-500" />
                  )}
                  <span className="font-semibold text-sm">
                    {getElementLabel(selectedEl)}
                  </span>
                </div>
                <span className="text-xs text-gray-400 dark:text-gray-500">
                  x: {Math.round(selectedEl.x)}, y:{' '}
                  {Math.round(selectedEl.y)}
                </span>
              </div>
            </div>

            {elements[selectedElement].type === 'text' && (
              <>
                <div className="mt-2">
                  <label className="block text-xs font-semibold mb-1 text-gray-600 dark:text-gray-300">
                    Text Content
                  </label>
                  <textarea
                    value={elements[selectedElement].content}
                    onChange={(e) =>
                      updateElement('content', e.target.value)
                    }
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
                    rows="3"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1 text-gray-600 dark:text-gray-300">
                    Font Size
                  </label>
                  <input
                    type="range"
                    min="12"
                    max="120"
                    value={elements[selectedElement].fontSize}
                    onChange={(e) =>
                      updateElement(
                        'fontSize',
                        parseInt(e.target.value)
                      )
                    }
                    className="w-full"
                  />
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {elements[selectedElement].fontSize}px
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1 text-gray-600 dark:text-gray-300">
                    Font Weight
                  </label>
                  <select
                    value={elements[selectedElement].fontWeight || 'normal'}
                    onChange={(e) =>
                      updateElement('fontWeight', e.target.value)
                    }
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
                  >
                    <option value="normal">Normal</option>
                    <option value="bold">Bold</option>
                    <option value="lighter">Light</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1 text-gray-600 dark:text-gray-300">
                    Text Align
                  </label>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => updateElement('textAlign', 'left')}
                      className={`flex-1 px-3 py-2 border rounded text-xs ${
                        elements[selectedElement].textAlign === 'left'
                          ? 'bg-purple-100 dark:bg-purple-900/40 border-purple-600'
                          : 'border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'
                      }`}
                    >
                      Left
                    </button>
                    <button
                      onClick={() => updateElement('textAlign', 'center')}
                      className={`flex-1 px-3 py-2 border rounded text-xs ${
                        elements[selectedElement].textAlign === 'center'
                          ? 'bg-purple-100 dark:bg-purple-900/40 border-purple-600'
                          : 'border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'
                      }`}
                    >
                      Center
                    </button>
                    <button
                      onClick={() => updateElement('textAlign', 'right')}
                      className={`flex-1 px-3 py-2 border rounded text-xs ${
                        elements[selectedElement].textAlign === 'right'
                          ? 'bg-purple-100 dark:bg-purple-900/40 border-purple-600'
                          : 'border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'
                      }`}
                    >
                      Right
                    </button>
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold mb-1 text-gray-600 dark:text-gray-300">
                Color
              </label>
              <input
                type="color"
                value={elements[selectedElement].color || '#000000'}
                onChange={(e) => updateElement('color', e.target.value)}
                className="w-full h-10 rounded-lg cursor-pointer bg-transparent border border-gray-300 dark:border-gray-700"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1 text-gray-600 dark:text-gray-300">
                Opacity:{' '}
                {Math.round(
                  (elements[selectedElement].opacity ?? 1) * 100
                )}
                %
              </label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={elements[selectedElement].opacity ?? 1}
                onChange={(e) =>
                  updateElement('opacity', parseFloat(e.target.value))
                }
                className="w-full"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1 text-gray-600 dark:text-gray-300">
                Rotation: {elements[selectedElement].rotation ?? 0}°
              </label>
              <input
                type="range"
                min="0"
                max="360"
                value={elements[selectedElement].rotation ?? 0}
                onChange={(e) =>
                  updateElement('rotation', parseInt(e.target.value))
                }
                className="w-full"
              />
            </div>

            {elements[selectedElement].type === 'rectangle' && (
              <div>
                <label className="block text-xs font-semibold mb-1 text-gray-600 dark:text-gray-300">
                  Corner Radius
                </label>
                <input
                  type="range"
                  min="0"
                  max="50"
                  value={elements[selectedElement].cornerRadius || 0}
                  onChange={(e) =>
                    updateElement(
                      'cornerRadius',
                      parseInt(e.target.value)
                    )
                  }
                  className="w-full"
                />
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {elements[selectedElement].cornerRadius || 0}px
                </span>
              </div>
            )}

            <div className="pt-4 border-t border-gray-200 dark:border-gray-800">
              <label className="block text-xs font-semibold mb-2 text-gray-600 dark:text-gray-300">
                Layer Order
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={bringToFront}
                  disabled={selectedElement === elements.length - 1}
                  className="p-2 border border-gray-300 dark:border-gray-700 rounded hover:bg-gray-50 dark:hover:bg-gray-800 text-[11px] flex items-center justify-center space-x-1 disabled:opacity-30"
                >
                  <ChevronsUp className="w-3 h-3" />
                  <span>To Front</span>
                </button>
                <button
                  onClick={sendToBack}
                  disabled={selectedElement === 0}
                  className="p-2 border border-gray-300 dark:border-gray-700 rounded hover:bg-gray-50 dark:hover:bg-gray-800 text-[11px] flex items-center justify-center space-x-1 disabled:opacity-30"
                >
                  <ChevronsDown className="w-3 h-3" />
                  <span>To Back</span>
                </button>
                <button
                  onClick={bringForward}
                  disabled={selectedElement === elements.length - 1}
                  className="p-2 border border-gray-300 dark:border-gray-700 rounded hover:bg-gray-50 dark:hover:bg-gray-800 text-[11px] flex items-center justify-center space-x-1 disabled:opacity-30"
                >
                  <ArrowUp className="w-3 h-3" />
                  <span>Forward</span>
                </button>
                <button
                  onClick={sendBackward}
                  disabled={selectedElement === 0}
                  className="p-2 border border-gray-300 dark:border-gray-700 rounded hover:bg-gray-50 dark:hover:bg-gray-800 text-[11px] flex items-center justify-center space-x-1 disabled:opacity-30"
                >
                  <ArrowDown className="w-3 h-3" />
                  <span>Backward</span>
                </button>
              </div>
            </div>

            <div className="pt-4 border-t border-gray-200 dark:border-gray-800">
              <label className="block text-xs font-semibold mb-2 text-gray-600 dark:text-gray-300">
                Alignment
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={() => alignElements('left')}
                  className="p-2 border border-gray-300 dark:border-gray-700 rounded hover:bg-gray-50 dark:hover:bg-gray-800 text-[11px]"
                >
                  Left
                </button>
                <button
                  onClick={() => alignElements('center')}
                  className="p-2 border border-gray-300 dark:border-gray-700 rounded hover:bg-gray-50 dark:hover:bg-gray-800 text-[11px]"
                >
                  Center
                </button>
                <button
                  onClick={() => alignElements('right')}
                  className="p-2 border border-gray-300 dark:border-gray-700 rounded hover:bg-gray-50 dark:hover:bg-gray-800 text-[11px]"
                >
                  Right
                </button>
                <button
                  onClick={() => alignElements('top')}
                  className="p-2 border border-gray-300 dark:border-gray-700 rounded hover:bg-gray-50 dark:hover:bg-gray-800 text-[11px]"
                >
                  Top
                </button>
                <button
                  onClick={() => alignElements('middle')}
                  className="p-2 border border-gray-300 dark:border-gray-700 rounded hover:bg-gray-50 dark:hover:bg-gray-800 text-[11px]"
                >
                  Middle
                </button>
                <button
                  onClick={() => alignElements('bottom')}
                  className="p-2 border border-gray-300 dark:border-gray-700 rounded hover:bg-gray-50 dark:hover:bg-gray-800 text-[11px]"
                >
                  Bottom
                </button>
              </div>
            </div>

            <div className="pt-4 border-t border-gray-200 dark:border-gray-800">
              <button
                onClick={checkCompliance}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 flex items-center justify-center space-x-2 text-sm"
              >
                <CheckCircle className="w-4 h-4" />
                <span>Check Design Health</span>
              </button>

              {complianceScore && (
                <div className="mt-4 p-4 border border-gray-200 dark:border-gray-800 rounded-lg bg-gray-50 dark:bg-gray-800/60">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                      Overall Score
                    </span>
                    <span
                      className={`px-2 py-1 rounded text-xs font-bold ${
                        complianceScore.score >= 80
                          ? 'bg-green-100 text-green-800'
                          : 'bg-yellow-100 text-yellow-800'
                      }`}
                    >
                      {complianceScore.score}%
                    </span>
                  </div>
                  <div className="space-y-2 text-xs text-gray-700 dark:text-gray-200">
                    <div className="flex justify-between">
                      <span>Checks Passed:</span>
                      <span className="font-medium text-green-600">
                        {complianceScore.passed}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Checks Failed:</span>
                      <span className="font-medium text-red-600">
                        {complianceScore.failed}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="text-center text-gray-400 dark:text-gray-500 py-10 space-y-4">
            <div>
              <Settings className="w-16 h-16 mx-auto mb-2 opacity-20" />
              <p className="text-sm font-medium text-gray-500 dark:text-gray-300">
                No element selected
              </p>
              <p className="text-xs text-gray-400 dark:text-gray-500">
                Click on any text, shape, or image on the canvas to edit
                its properties.
              </p>
            </div>

            <div className="text-left text-xs bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3 space-y-1">
              <p className="font-semibold text-gray-700 dark:text-gray-200 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-purple-500" />
                Quick Tips & Shortcuts
              </p>
              <ul className="list-disc list-inside text-gray-500 dark:text-gray-300 space-y-0.5">
                <li>
                  <span className="font-semibold">Ctrl + Z</span> /{' '}
                  <span className="font-semibold">Ctrl + Shift + Z</span> — Undo / Redo
                </li>
                <li>
                  <span className="font-semibold">Ctrl + D</span> — Duplicate selected element
                </li>
                <li>
                  <span className="font-semibold">Arrow keys</span> — Nudge element (Shift for bigger steps)
                </li>
                <li>
                  <span className="font-semibold">Ctrl + S</span> — Quick save project
                </li>
                <li>
                  Use <span className="font-semibold">AI Generate</span> to auto-create layout + text
                </li>
              </ul>
            </div>
          </div>
        )}
      </>
    )}

    {/* ---------- TEMPLATES TAB ---------- */}
    {activeTab === 'templates' && (
      <>
        <h3 className="font-semibold text-sm text-gray-700 dark:text-gray-200 mb-1">
          Canvas Presets & Social Sizes
        </h3>
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
          Pick a social media size or keep using your current custom
          dimensions.
        </p>

        <select
          value={selectedTemplate}
          onChange={(e) => setSelectedTemplate(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
        >
          {Object.entries(TEMPLATES).map(([key, template]) => (
            <option key={key} value={key}>
              {template.name}
            </option>
          ))}
        </select>

        <button
          onClick={applyTemplate}
          className="w-full px-4 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center justify-center space-x-2 mt-3 text-sm"
        >
          <Wand2 className="w-5 h-5" />
          <span>Apply Template Size</span>
        </button>

        <div className="mt-4 p-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-xs text-gray-600 dark:text-gray-300">
          <p className="font-semibold mb-1">Current Canvas</p>
          <p>
            {canvasSize.width} × {canvasSize.height}px
          </p>
          <p className="mt-1">
            Preset:{' '}
            <span className="font-medium">
              {TEMPLATES[selectedTemplate]?.name || 'Custom'}
            </span>
          </p>
        </div>

        <div className="space-y-2 pt-4 border-t border-gray-200 dark:border-gray-800 mt-4">
          {Object.entries(TEMPLATES).map(([key, template]) => (
            <div
              key={key}
              onClick={() => setSelectedTemplate(key)}
              className={`p-4 border rounded-lg cursor-pointer ${
                selectedTemplate === key
                  ? 'border-purple-600 bg-purple-50 dark:bg-purple-900/30'
                  : 'border-gray-200 dark:border-gray-700 hover:border-purple-300'
              }`}
            >
              <div className="flex justify-between items-center">
                <div>
                  <p className="font-medium text-sm text-gray-800 dark:text-gray-100">
                    {template.name}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {template.width} × {template.height}px
                  </p>
                </div>
                {selectedTemplate === key && (
                  <CheckCircle className="w-5 h-5 text-purple-600" />
                )}
              </div>
            </div>
          ))}
        </div>
      </>
    )}

    {/* ---------- LAYERS TAB ---------- */}
    {activeTab === 'layers' && (
      <>
        <div className="flex items-center justify-between mb-1">
          <h3 className="font-semibold text-sm text-gray-700 dark:text-gray-200">
            Layers & Order
          </h3>
          <span className="text-xs text-gray-500 dark:text-gray-400">
            {elements.length} layers
          </span>
        </div>

        <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
          Click any layer to select it. Use the arrows to change its
          order from the Properties tab.
        </p>

        {elements.length === 0 ? (
          <div className="text-center text-gray-400 dark:text-gray-500 py-12">
            <Layers className="w-16 h-16 mx-auto mb-4 opacity-20" />
            <p className="text-sm">No layers yet</p>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
              Add text, shapes, or images to see them here.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {elements.map((element, index) => (
              <div
                key={element.id}
                onClick={() => setSelectedElement(index)}
                className={`p-3 border rounded-lg cursor-pointer ${
                  selectedElement === index
                    ? 'border-purple-600 bg-purple-50 dark:bg-purple-900/30'
                    : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-500'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    {element.type === 'text' && (
                      <Type className="w-4 h-4" />
                    )}
                    {element.type === 'rectangle' && (
                      <Square className="w-4 h-4" />
                    )}
                    {element.type === 'circle' && (
                      <Circle className="w-4 h-4" />
                    )}
                    {element.type === 'image' && (
                      <ImageIcon className="w-4 h-4" />
                    )}
                    <div>
                      <p className="text-sm font-medium text-gray-800 dark:text-gray-100">
                        {element.type === 'text'
                          ? (element.content || '').substring(0, 15) +
                            ((element.content || '').length > 15 ? '…' : '')
                          : getElementLabel(element)}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {Math.round(element.x)}, {Math.round(element.y)}
                      </p>
                    </div>
                  </div>
                  <div className="flex space-x-1">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (selectedElement !== index) {
                          setSelectedElement(index);
                        }
                        updateElement('visible', !element.visible);
                      }}
                      className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
                    >
                      {element.visible ? (
                        <Eye className="w-3 h-3" />
                      ) : (
                        <EyeOff className="w-3 h-3" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </>
    )}
  </div>
</aside>

      </div>

      {/* Background Dialog */}
      {showBackgroundDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-900 rounded-lg p-6 max-w-3xl w-full mx-4 max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                  Background & Theme
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Choose a solid color, gradient, or set a custom color for your
                  canvas.
                </p>
              </div>
              <button
                onClick={() => setShowBackgroundDialog(false)}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2 text-gray-800 dark:text-gray-200">
                  Preset Backgrounds
                </label>
                <div className="grid grid-cols-5 gap-3">
                  {BG_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      onClick={() => {
                        setBackground(preset.value);
                        setShowBackgroundDialog(false);
                      }}
                      className={`h-20 rounded-lg border-2 transition-all relative overflow-hidden ${
                        background === preset.value
                          ? 'border-purple-600 ring-2 ring-purple-200'
                          : 'border-gray-200 dark:border-gray-700 hover:border-purple-300'
                      }`}
                      style={{ background: preset.value }}
                      title={preset.name}
                    >
                      <div className="absolute bottom-1 left-1 text-[11px] font-medium text-white drop-shadow-lg bg-black bg-opacity-40 px-2 py-0.5 rounded">
                        {preset.name}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2 text-gray-800 dark:text-gray-200">
                  Custom Solid Color
                </label>
                <input
                  type="color"
                  value={
                    background.startsWith('#') ? background : '#FFFFFF'
                  }
                  onChange={(e) => setBackground(e.target.value)}
                  className="w-full h-12 rounded-lg cursor-pointer border-2 border-gray-300 dark:border-gray-700 bg-transparent"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Canvas Size Dialog */}
      {showCanvasSizeDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-900 rounded-lg p-6 max-w-md w-full mx-4 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                  Resize Canvas (Pixels)
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Adjust the width and height of your design. Templates will
                  also set these values.
                </p>
              </div>
              <button
                onClick={() => setShowCanvasSizeDialog(false)}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2 text-gray-800 dark:text-gray-200">
                  Width (px)
                </label>
                <input
                  type="number"
                  value={customWidth}
                  onChange={(e) =>
                    setCustomWidth(parseInt(e.target.value) || 1080)
                  }
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
                  min="100"
                  max="4000"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2 text-gray-800 dark:text-gray-200">
                  Height (px)
                </label>
                <input
                  type="number"
                  value={customHeight}
                  onChange={(e) =>
                    setCustomHeight(parseInt(e.target.value) || 1080)
                  }
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
                  min="100"
                  max="4000"
                />
              </div>
              <div className="p-3 bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 rounded-lg text-xs text-blue-900 dark:text-blue-100">
                <p>
                  Current:{' '}
                  <span className="font-semibold">
                    {canvasSize.width} × {canvasSize.height}px
                  </span>
                </p>
              </div>
            </div>
            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => setShowCanvasSizeDialog(false)}
                className="px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-800 dark:text-gray-100"
              >
                Cancel
              </button>
              <button
                onClick={applyCustomCanvasSize}
                className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
              >
                Apply Size
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AI Dialog */}
      {showAIDialog && !showImagePicker && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 max-w-4xl w-full mx-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 rounded-full bg-gradient-to-r from-purple-600 to-blue-600 flex items-center justify-center">
                  <Sparkles className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                    AI Creative Studio
                  </h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Generate smart layouts, copy, and curated background images
                    with one prompt.
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowAIDialog(false);
                  setAiError(null);
                }}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mb-6">
              <label className="block text-sm font-semibold mb-3 text-gray-800 dark:text-gray-200">
                Creative Style
              </label>
              <div className="grid grid-cols-4 gap-3 max-h-64 overflow-y-auto">
                {Object.entries(CREATIVE_STYLES).map(([key, style]) => (
                  <button
                    key={key}
                    onClick={() => setSelectedStyle(key)}
                    className={`p-3 rounded-lg border-2 transition-all text-left ${
                      selectedStyle === key
                        ? 'border-purple-600 bg-purple-50 dark:bg-purple-900/30 shadow-md'
                        : 'border-gray-200 dark:border-gray-700 hover:border-purple-300'
                    }`}
                  >
                    <div className="flex space-x-1 mb-2">
                      {style.colors.slice(0, 3).map((color, i) => (
                        <div
                          key={i}
                          className="w-5 h-5 rounded"
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                    <p className="text-xs font-medium text-gray-800 dark:text-gray-100">
                      {style.name}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      {style.description}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-semibold mb-2 text-gray-800 dark:text-gray-200">
                Describe Your Creative
              </label>
              <textarea
                value={aiPrompt}
                onChange={(e) => {
                  setAiPrompt(e.target.value);
                  setAiError(null);
                }}
                placeholder='Example: Sustainable eco-friendly products, green theme, modern look, CTA "Shop Now"'
                className="w-full px-4 py-3 border-2 border-gray-200 dark:border-gray-700 rounded-lg focus:border-purple-600 focus:outline-none transition-colors resize-none text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
                rows="4"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                💡 Tip: Mention product, audience, tone, and any keywords you
                want in the headline.
              </p>
            </div>

            {aiError && (
              <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg flex items-start space-x-2">
                <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm text-red-600 dark:text-red-300">
                    {aiError}
                  </p>
                </div>
              </div>
            )}

            <div className="mb-6 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <p className="text-sm font-medium mb-2 text-gray-800 dark:text-gray-200">
                Quick Example Prompts
              </p>
              <div className="flex flex-wrap gap-2">
                {[
                  'Premium coffee beans, artisan quality, warm and inviting',
                  'Tech gadget sale, modern and sleek, early adopters',
                  'Eco-friendly products, sustainable living, green conscious',
                  'Luxury skincare, sophisticated elegance, premium feel',
                  'Fitness program, energetic and motivating, active lifestyle',
                ].map((example, i) => (
                  <button
                    key={i}
                    onClick={() => setAiPrompt(example)}
                    className="text-xs px-3 py-1.5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-full hover:border-purple-300 hover:bg-purple-50 dark:hover:bg-purple-900/30 transition-colors text-gray-700 dark:text-gray-200"
                  >
                    {example}
                  </button>
                ))}
              </div>
            </div>

            {generationHistory.length > 0 && (
              <div className="mb-6">
                <button
                  onClick={() => setShowStylePicker(!showStylePicker)}
                  className="flex items-center space-x-2 text-sm font-medium text-gray-700 dark:text-gray-200 hover:text-purple-600 dark:hover:text-purple-400"
                >
                  <span>
                    Recent Generations ({generationHistory.length})
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform ${
                      showStylePicker ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {showStylePicker && (
                  <div className="mt-2 space-y-2 max-h-40 overflow-y-auto">
                    {generationHistory.map((gen) => (
                      <div
                        key={gen.id}
                        onClick={() => {
                          setAiPrompt(gen.prompt);
                          setSelectedStyle(gen.style);
                        }}
                        className="p-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg cursor-pointer hover:border-purple-300 dark:hover:border-purple-500"
                      >
                        <p className="text-xs text-gray-600 dark:text-gray-300 mb-1">
                          {gen.prompt}
                        </p>
                        <div className="flex items-center space-x-2">
                          <span className="text-xs text-purple-600">🔮</span>
                          <span className="text-xs text-gray-500 dark:text-gray-400">
                            {CREATIVE_STYLES[gen.style].name}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowAIDialog(false);
                  setAiError(null);
                }}
                className="px-6 py-3 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors font-medium text-sm text-gray-800 dark:text-gray-100"
              >
                Cancel
              </button>
              <button
                onClick={generateWithAI}
                disabled={aiLoading || !aiPrompt.trim()}
                className="px-8 py-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity font-medium flex items-center space-x-2 shadow-lg text-sm"
              >
                {aiLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Generating layout…</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5" />
                    <span>Generate Creative</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Image Picker Dialog */}
      {showImagePicker && imageOptions.length > 0 && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 max-w-5xl w-full mx-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  Choose Background Image
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  {imageOptions.length} curated options generated for your
                  prompt.
                </p>
              </div>
              <button
                onClick={() => {
                  setShowImagePicker(false);
                  setShowAIDialog(false);
                  setImageOptions([]);
                }}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mb-6">
              <div className="relative rounded-xl overflow-hidden border-4 border-purple-600 shadow-2xl bg-gray-100 dark:bg-gray-800">
                <img
                  src={imageOptions[selectedImageIndex].url}
                  alt="Preview"
                  className="w-full h-full object-cover"
                  crossOrigin="anonymous"
                />
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4">
                  <div className="flex items-center justify-between text-white">
                    <div>
                      <p className="text-sm font-medium">
                        {imageOptions[selectedImageIndex].source ===
                          'unsplash' && '📷 Unsplash Photo'}
                        {imageOptions[selectedImageIndex].source ===
                          'pollinations' && '🎨 AI Generated'}
                        {imageOptions[selectedImageIndex].source === 'google' &&
                          '🤖 Google AI'}
                      </p>
                      {imageOptions[selectedImageIndex].description && (
                        <p className="text-xs opacity-75 mt-1">
                          {imageOptions[selectedImageIndex].description}
                        </p>
                      )}
                    </div>
                    <div className="text-sm">
                      {selectedImageIndex + 1} / {imageOptions.length}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-5 gap-3 mb-6">
              {imageOptions.map((option, index) => (
                <button
                  key={index}
                  onClick={() => setSelectedImageIndex(index)}
                  className={`relative rounded-lg overflow-hidden border-2 transition-all ${
                    selectedImageIndex === index
                      ? 'border-purple-600 ring-4 ring-purple-200 scale-105'
                      : 'border-gray-200 dark:border-gray-700 hover:border-purple-300'
                  }`}
                >
                  <img
                    src={option.thumbnail || option.url}
                    alt={`Option ${index + 1}`}
                    className="w-full h-full object-cover"
                    crossOrigin="anonymous"
                  />
                  {selectedImageIndex === index && (
                    <div className="absolute inset-0 bg-purple-600/20 flex items-center justify-center">
                      <CheckCircle className="w-8 h-8 text-white drop-shadow-lg" />
                    </div>
                  )}
                  <div className="absolute top-1 right-1 bg-black/50 text-white text-xs px-1.5 py-0.5 rounded">
                    {option.source === 'unsplash' && '📷'}
                    {option.source === 'pollinations' && '🎨'}
                    {option.source === 'google' && '🤖'}
                  </div>
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between">
              <button
                onClick={() =>
                  setSelectedImageIndex((prev) =>
                    prev > 0 ? prev - 1 : imageOptions.length - 1
                  )
                }
                className="px-4 py-2 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors font-medium flex items-center space-x-2 text-sm text-gray-800 dark:text-gray-100"
              >
                <span>← Previous</span>
              </button>

              <div className="flex space-x-3">
                <button
                  onClick={() => {
                    setShowImagePicker(false);
                    setShowAIDialog(false);
                    setImageOptions([]);
                  }}
                  className="px-6 py-3 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors font-medium text-sm text-gray-800 dark:text-gray-100"
                >
                  Skip Image
                </button>
                <button
                  onClick={applySelectedImage}
                  className="px-8 py-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg hover:opacity-90 transition-opacity font-medium flex items-center space-x-2 shadow-lg text-sm"
                >
                  <CheckCircle className="w-5 h-5" />
                  <span>Use This Image</span>
                </button>
              </div>

              <button
                onClick={() =>
                  setSelectedImageIndex((prev) =>
                    prev < imageOptions.length - 1 ? prev + 1 : 0
                  )
                }
                className="px-4 py-2 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors font-medium flex items-center space-x-2 text-sm text-gray-800 dark:text-gray-100"
              >
                <span>Next →</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Export Dialog */}
      {showExportDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-900 rounded-lg p-6 max-w-lg w-full mx-4 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                  Export Design
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Download a high-quality image of your creative for sharing or
                  publishing.
                </p>
              </div>
              <button
                onClick={() => setShowExportDialog(false)}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2 text-gray-800 dark:text-gray-200">
                  Format
                </label>
                <select className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100">
                  <option>PNG (Recommended)</option>
                  <option>JPG</option>
                  <option>WebP</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2 text-gray-800 dark:text-gray-200">
                  Quality
                </label>
                <select className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100">
                  <option>High (2x)</option>
                  <option>Medium (1x)</option>
                  <option>Web Optimized</option>
                </select>
              </div>
              <div className="p-4 bg-purple-50 dark:bg-purple-900/30 border border-purple-200 dark:border-purple-800 rounded-lg text-sm text-purple-900 dark:text-purple-100 flex items-center">
                <Star className="w-4 h-4 mr-2" />
                <p>
                  Export will be optimized for clarity and crisp text at social
                  media sizes.
                </p>
              </div>
            </div>
            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => setShowExportDialog(false)}
                className="px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 text-sm text-gray-800 dark:text-gray-100"
              >
                Cancel
              </button>
              <button
                onClick={handleExport}
                className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center space-x-2 text-sm"
              >
                <Download className="w-4 h-4" />
                <span>Download</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Editor;
