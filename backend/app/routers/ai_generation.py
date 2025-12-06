# backend/app/routers/ai_generation.py
from fastapi import APIRouter
from pydantic import BaseModel
from typing import Optional, List
import google.generativeai as genai
from google.generativeai.types import HarmCategory, HarmBlockThreshold
import json
import re
import logging
import base64
import httpx 
import urllib.parse
from app.config import settings

# Configure Logging
logger = logging.getLogger(__name__)

router = APIRouter()

# 1. Configure Google Gemini
GOOGLE_API_KEY = settings.GOOGLE_API_KEY
if GOOGLE_API_KEY:
    genai.configure(api_key=GOOGLE_API_KEY)

# 2. Configure Unsplash
UNSPLASH_ACCESS_KEY = "7f47KkezLp3DDWJoTIkyn5rlUQ7C6Rk-FU1hBxoZE_0"

class ImageOption(BaseModel):
    url: str
    thumbnail: str
    source: str  # 'unsplash', 'pollinations', 'google'
    description: Optional[str] = None

class AIGenerationRequest(BaseModel):
    prompt: str
    style: str = "modern"
    provider: str = "gemini"

class AIGenerationResponse(BaseModel):
    success: bool
    headline: str
    subtext: str
    cta: str
    image_prompt: Optional[str] = None
    image_options: List[ImageOption] = []  # Multiple image choices
    provider: str
    error: Optional[str] = None

CREATIVE_STYLES = {
    "modern": {
        "description": "Clean, contemporary design, minimalist", 
        "tone": "professional, sleek",
        "headline_color": "#000000",
        "subtext_color": "#FFFFFF",
        "text_shadow": True
    },
    "elegant": {
        "description": "Sophisticated luxury feel, refined details", 
        "tone": "premium, exclusive",
        "headline_color": "#1a1a1a",
        "subtext_color": "#d4af37",
        "text_shadow": True
    },
    "vibrant": {
        "description": "Bold and energetic, high saturation", 
        "tone": "exciting, youthful",
        "headline_color": "#FF6B6B",
        "subtext_color": "#FFFFFF",
        "text_shadow": True
    },
    "minimal": {
        "description": "Simple, clean, focus on whitespace", 
        "tone": "calm, focused",
        "headline_color": "#2c3e50",
        "subtext_color": "#95a5a6",
        "text_shadow": False
    },
    "bold": {
        "description": "High impact, strong contrast", 
        "tone": "powerful, confident",
        "headline_color": "#000000",
        "subtext_color": "#FFFFFF",
        "text_shadow": True
    },
    "premium": {
        "description": "Luxury, gold/black accents, high-end", 
        "tone": "luxurious, prestigious",
        "headline_color": "#1a1a2e",
        "subtext_color": "#e94560",
        "text_shadow": True
    }
}

def extract_json_from_text(text: str) -> dict:
    """Robust JSON extraction"""
    try:
        if not text: return None
        text = re.sub(r'```(?:json)?', '', text).strip().rstrip('`').strip()
        start_idx = text.find('{')
        if start_idx == -1: return None
        
        balance = 0
        end_idx = -1
        for i in range(start_idx, len(text)):
            char = text[i]
            if char == '{': balance += 1
            elif char == '}': 
                balance -= 1
                if balance == 0:
                    end_idx = i
                    break
        
        if end_idx != -1:
            return json.loads(text[start_idx:end_idx+1])
        return json.loads(text[start_idx:])
    except Exception as e:
        logger.error(f"JSON Parse Error: {str(e)}")
        return None

def extract_keywords(prompt: str) -> str:
    """Extract main keywords from prompt for better image search"""
    # Remove common filler words
    stop_words = {'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 
                  'of', 'with', 'by', 'from', 'about', 'as', 'into', 'through', 'during'}
    
    words = re.sub(r'[^\w\s]', '', prompt.lower()).split()
    keywords = [w for w in words if w not in stop_words and len(w) > 3]
    
    # Return first 2-3 most meaningful words
    return " ".join(keywords[:3]) if keywords else prompt.split()[0]

async def fetch_unsplash_images(prompt: str, count: int = 4) -> List[ImageOption]:
    """Fetch multiple Unsplash images"""
    try:
        logger.info("📸 Fetching Unsplash images...")
        
        # Better keyword extraction
        search_term = extract_keywords(prompt)
        logger.info(f"🔍 Searching Unsplash for: {search_term}")
        
        url = "https://api.unsplash.com/search/photos"
        params = {
            "query": search_term,
            "per_page": count,
            "orientation": "landscape",
            "content_filter": "high"
        }
        headers = {"Authorization": f"Client-ID {UNSPLASH_ACCESS_KEY}"}
        
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(url, params=params, headers=headers)
            
            if response.status_code == 200:
                data = response.json()
                images = []
                
                if data.get('results'):
                    for photo in data['results'][:count]:
                        images.append(ImageOption(
                            url=photo['urls']['regular'],
                            thumbnail=photo['urls']['thumb'],
                            source='unsplash',
                            description=photo.get('description') or photo.get('alt_description')
                        ))
                    
                    logger.info(f"✅ Found {len(images)} Unsplash images")
                    return images
                else:
                    logger.warning("No Unsplash results found")
            else:
                logger.warning(f"Unsplash API Error: {response.status_code}")
                
    except Exception as e:
        logger.error(f"Unsplash Failed: {str(e)}")
    return []

async def generate_pollinations_images(prompt: str, count: int = 3) -> List[ImageOption]:
    """Generate multiple AI images from Pollinations"""
    try:
        logger.info("🎨 Generating Pollinations images...")
        
        clean_prompt = re.sub(r'[^\w\s]', '', prompt).strip()
        encoded_prompt = urllib.parse.quote(clean_prompt[:200])
        
        images = []
        # Generate with different seeds for variety
        for seed in [42, 123, 456]:
            url = f"https://image.pollinations.ai/prompt/{encoded_prompt}"
            params = {
                "width": 1024,
                "height": 1024,
                "nologo": "true",
                "seed": seed,
                "model": "flux"
            }
            
            # Store URL with params
            full_url = f"{url}?{'&'.join([f'{k}={v}' for k, v in params.items()])}"
            images.append(ImageOption(
                url=full_url,
                thumbnail=full_url,
                source='pollinations',
                description=f"AI-generated: {prompt[:50]}"
            ))
            
            if len(images) >= count:
                break
        
        logger.info(f"✅ Generated {len(images)} Pollinations images")
        return images
        
    except Exception as e:
        logger.error(f"Pollinations Failed: {str(e)}")
    return []

async def get_visual_options(prompt: str) -> List[ImageOption]:
    """Get multiple image options from different sources"""
    all_images = []
    
    # 1. Try Google Gemini first (if available)
    try:
        candidate_models = ['gemini-2.0-flash-exp-image-generation', 'imagen-3.0-generate-001']
        available = [m.name.replace('models/', '') for m in genai.list_models()]
        model_name = next((m for m in candidate_models if m in available), None)

        if model_name:
            logger.info(f"🎨 Attempting Google Image Model: {model_name}")
            model = genai.GenerativeModel(model_name)
            response = model.generate_content(prompt)
            
            if response.parts and response.parts[0].inline_data:
                img_data = response.parts[0].inline_data.data
                b64_img = base64.b64encode(img_data).decode('utf-8')
                data_url = f"data:{response.parts[0].inline_data.mime_type};base64,{b64_img}"
                
                all_images.append(ImageOption(
                    url=data_url,
                    thumbnail=data_url,
                    source='google',
                    description="Google AI generated"
                ))
                logger.info("✅ Google image added")
    except Exception as e:
        if "429" not in str(e) and "Quota" not in str(e):
            logger.warning(f"Google Image Gen: {str(e)}")
    
    # 2. Fetch Unsplash photos (4 options)
    unsplash_images = await fetch_unsplash_images(prompt, count=4)
    all_images.extend(unsplash_images)
    
    # 3. Generate AI images from Pollinations (3 options)
    if len(all_images) < 3:  # Only if we need more
        pollinations_images = await generate_pollinations_images(prompt, count=3)
        all_images.extend(pollinations_images)
    
    return all_images[:6]  # Return max 6 options

@router.post("/generate-creative", response_model=AIGenerationResponse)
async def generate_creative_content(request: AIGenerationRequest):
    """Generate text copy AND multiple image options"""
    try:
        style_info = CREATIVE_STYLES.get(request.style, CREATIVE_STYLES["modern"])
        text_model = 'gemini-2.0-flash'
        logger.info(f"📝 Text Generation Model: {text_model}")

        system_prompt = f"""
        You are a creative director.
        Product: "{request.prompt}"
        Style: {request.style.upper()} ({style_info['description']})
        
        Return JSON ONLY with these keys:
        1. "headline": Ad headline (max 50 chars, punchy and engaging)
        2. "subtext": Ad body text (max 100 chars, compelling benefits)
        3. "cta": Button text (max 20 chars, action-oriented)
        4. "image_prompt": A detailed visual description focusing on the MAIN SUBJECT. 
           Examples: "premium coffee beans", "smartphone", "running shoes", "pizza"
           Be SPECIFIC about the product, not generic scenes.
        """

        safety = {
            HarmCategory.HARM_CATEGORY_HARASSMENT: HarmBlockThreshold.BLOCK_NONE,
            HarmCategory.HARM_CATEGORY_HATE_SPEECH: HarmBlockThreshold.BLOCK_NONE,
            HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT: HarmBlockThreshold.BLOCK_NONE,
            HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT: HarmBlockThreshold.BLOCK_NONE,
        }

        model = genai.GenerativeModel(text_model)
        response = model.generate_content(
            system_prompt, 
            safety_settings=safety, 
            generation_config={'response_mime_type': 'application/json'}
        )
        
        result = extract_json_from_text(response.text)
        if not result: 
            raise Exception("Failed to generate valid JSON")

        # Generate multiple image options
        image_options = []
        if "image_prompt" in result and result["image_prompt"]:
            image_options = await get_visual_options(result["image_prompt"])

        return AIGenerationResponse(
            success=True,
            headline=result.get('headline', 'Amazing Product'),
            subtext=result.get('subtext', 'Experience quality'),
            cta=result.get('cta', 'Shop Now'),
            image_prompt=result.get('image_prompt'),
            image_options=image_options,
            provider=text_model
        )

    except Exception as e:
        logger.error(f"Generation Error: {str(e)}")
        return AIGenerationResponse(
            success=False,
            headline="Creative Studio",
            subtext="AI service temporarily unavailable",
            cta="Retry",
            provider="error",
            error=str(e),
            image_options=[]
        )

@router.get("/test-ai")
async def test_ai():
    return {"status": "ok", "message": "Service Running"}