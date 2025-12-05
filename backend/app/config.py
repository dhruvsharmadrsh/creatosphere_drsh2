# backend/app/config.py
from pydantic_settings import BaseSettings
from typing import List
import os
from functools import lru_cache

class Settings(BaseSettings):
    # App Configuration
    APP_NAME: str = "Creato-Sphere"
    ENVIRONMENT: str = "development"
    SECRET_KEY: str = "your-secret-key-change-in-production"
    
    # API Keys
    REMOVE_BG_API_KEY: str = "N9ECafVPchzW63EsQbJXZD4X"
    GOOGLE_API_KEY: str = "AIzaSyC_NQ69l6wnO5neY29to8s2-PfiuRLKNT8"
    STABILITY_API_KEY: str = ""
    
    # AWS S3 Configuration (optional for development)
    AWS_ACCESS_KEY_ID: str = ""
    AWS_SECRET_ACCESS_KEY: str = ""
    AWS_BUCKET_NAME: str = "creato-sphere"
    AWS_REGION: str = "us-east-1"
    
    # Database (using SQLite for development)
    DATABASE_URL: str = "sqlite:///./creatosphere.db"
    
    # Redis (optional for development)
    REDIS_URL: str = "redis://localhost:6379/0"
    
    # CORS
    CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "https://creato-sphere.vercel.app"
    ]
    
    # File Upload Limits
    MAX_UPLOAD_SIZE: int = 10 * 1024 * 1024  # 10MB
    ALLOWED_IMAGE_TYPES: List[str] = ["image/jpeg", "image/png", "image/webp"]
    
    # Image Processing
    MAX_IMAGE_WIDTH: int = 4096
    MAX_IMAGE_HEIGHT: int = 4096
    THUMBNAIL_SIZE: tuple = (300, 300)
    
    # Export Settings
    EXPORT_FORMATS: dict = {
        "instagram_square": {"width": 1080, "height": 1080},
        "instagram_story": {"width": 1080, "height": 1920},
        "facebook_post": {"width": 1200, "height": 630},
        "facebook_story": {"width": 1080, "height": 1920},
        "banner": {"width": 1200, "height": 300},
        "leaderboard": {"width": 728, "height": 90},
        "in_store_poster": {"width": 2400, "height": 3600}
    }
    
    # Compliance Rules
    MIN_LOGO_SIZE_PERCENT: float = 2.0
    MAX_LOGO_SIZE_PERCENT: float = 8.0
    MIN_FONT_SIZE: int = 16
    MIN_CONTRAST_RATIO: float = 4.5
    SAFE_ZONE_MARGIN: float = 0.05
    
    FORBIDDEN_WORDS: List[str] = [
        "50% OFF", "FREE", "GUARANTEED", "MONEY BACK",
        "LIMITED OFFER", "ECO-FRIENDLY", "BEST PRICE",
        "LOWEST PRICE", "CLEARANCE", "LIQUIDATION"
    ]
    
    # AI Generation Settings
    SDXL_STEPS: int = 30
    SDXL_CFG_SCALE: float = 7.5
    SDXL_WIDTH: int = 1024
    SDXL_HEIGHT: int = 1024
    
    # Celery Configuration
    CELERY_BROKER_URL: str = "redis://localhost:6379/0"
    CELERY_RESULT_BACKEND: str = "redis://localhost:6379/0"
    
    class Config:
        env_file = ".env"
        case_sensitive = True
        extra = "allow"

@lru_cache()
def get_settings() -> Settings:
    return Settings()

settings = get_settings()

# Background generation templates
BACKGROUND_TEMPLATES = {
    "minimal_white": {
        "name": "Minimal White",
        "prompt": "Clean white background with subtle gradient, soft studio lighting, minimal shadows, product photography, 4k, high resolution",
        "negative_prompt": "people, text, watermark, logo, cluttered, busy, dark"
    },
    "marble_premium": {
        "name": "Marble Premium",
        "prompt": "Luxury marble texture background, elegant and sophisticated, soft natural lighting, subtle veining, neutral tones, high-end product photography, 4k",
        "negative_prompt": "people, text, watermark, bright colors, cheap"
    },
    "studio_light": {
        "name": "Studio Light",
        "prompt": "Professional photography studio background with soft diffused lighting, clean backdrop, subtle shadows, modern and clean, 4k",
        "negative_prompt": "people, text, outdoor, cluttered"
    },
    "outdoor_nature": {
        "name": "Outdoor Nature",
        "prompt": "Natural outdoor environment background, soft bokeh, warm natural lighting, blurred greenery, fresh and organic feel, 4k",
        "negative_prompt": "people, text, indoor, artificial, concrete"
    },
    "festive_colors": {
        "name": "Festive Colors",
        "prompt": "Vibrant festive background with warm colors, celebratory atmosphere, soft bokeh lights, joyful and energetic, 4k",
        "negative_prompt": "people, text, dark, gloomy, monochrome"
    },
    "luxury_dark": {
        "name": "Luxury Dark",
        "prompt": "Premium dark background with gold accents, sophisticated and elegant, dramatic lighting, luxury product photography, 4k",
        "negative_prompt": "people, text, cheap, bright, casual"
    },
    "kitchen_scene": {
        "name": "Kitchen Scene",
        "prompt": "Modern bright kitchen environment background, natural window light, warm tones, clean countertop, blurred appliances, homely atmosphere, 4k",
        "negative_prompt": "people, text, messy, dark, outdoor"
    },
    "wood_tabletop": {
        "name": "Wood Tabletop",
        "prompt": "Natural wood table surface background, warm lighting, rustic texture, product photography setup, clean and organized, 4k",
        "negative_prompt": "people, text, plastic, metal, cold"
    }
}

# Layout templates
LAYOUT_TEMPLATES = {
    "product_centered": {
        "name": "Product Centered",
        "description": "Classic centered product layout",
        "elements": [
            {"type": "product", "x": 0.5, "y": 0.5, "scale": 0.6, "anchor": "center"},
            {"type": "logo", "x": 0.1, "y": 0.1, "maxWidth": 0.15},
            {"type": "headline", "x": 0.5, "y": 0.85, "fontSize": 48, "align": "center"},
            {"type": "cta", "x": 0.5, "y": 0.95, "width": 0.3, "height": 0.06}
        ]
    },
    "product_left": {
        "name": "Product Left",
        "description": "Product on left, text on right",
        "elements": [
            {"type": "product", "x": 0.25, "y": 0.5, "scale": 0.7, "anchor": "center"},
            {"type": "logo", "x": 0.65, "y": 0.15, "maxWidth": 0.2},
            {"type": "headline", "x": 0.75, "y": 0.4, "fontSize": 42, "align": "left"},
            {"type": "subtext", "x": 0.75, "y": 0.55, "fontSize": 24, "align": "left"},
            {"type": "cta", "x": 0.75, "y": 0.75, "width": 0.25, "height": 0.06}
        ]
    },
    "hero_banner": {
        "name": "Hero Banner",
        "description": "Large hero-style banner layout",
        "elements": [
            {"type": "product", "x": 0.7, "y": 0.5, "scale": 0.8, "anchor": "center"},
            {"type": "logo", "x": 0.05, "y": 0.05, "maxWidth": 0.12},
            {"type": "headline", "x": 0.25, "y": 0.3, "fontSize": 64, "align": "left"},
            {"type": "subtext", "x": 0.25, "y": 0.5, "fontSize": 28, "align": "left"},
            {"type": "cta", "x": 0.25, "y": 0.7, "width": 0.2, "height": 0.08}
        ]
    },
    "minimal_top": {
        "name": "Minimal Top",
        "description": "Product at top, info below",
        "elements": [
            {"type": "product", "x": 0.5, "y": 0.3, "scale": 0.5, "anchor": "center"},
            {"type": "logo", "x": 0.5, "y": 0.65, "maxWidth": 0.2},
            {"type": "headline", "x": 0.5, "y": 0.75, "fontSize": 36, "align": "center"},
            {"type": "cta", "x": 0.5, "y": 0.88, "width": 0.35, "height": 0.07}
        ]
    },
    "story_vertical": {
        "name": "Story Vertical",
        "description": "Optimized for vertical story formats",
        "elements": [
            {"type": "product", "x": 0.5, "y": 0.45, "scale": 0.65, "anchor": "center"},
            {"type": "logo", "x": 0.5, "y": 0.08, "maxWidth": 0.25},
            {"type": "headline", "x": 0.5, "y": 0.8, "fontSize": 52, "align": "center"},
            {"type": "cta", "x": 0.5, "y": 0.92, "width": 0.7, "height": 0.06}
        ]
    }
}