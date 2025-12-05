# backend/app/routers/ai.py
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, List
import requests
import os
from pathlib import Path
import google.generativeai as genai
from app.config import settings, BACKGROUND_TEMPLATES

router = APIRouter()

# Configure Google Gemini
genai.configure(api_key=settings.GOOGLE_API_KEY)

class BackgroundRemovalRequest(BaseModel):
    image_url: str

class BackgroundGenerationRequest(BaseModel):
    preset: str
    style: Optional[str] = None
    seed: Optional[int] = None

class CopyGenerationRequest(BaseModel):
    product_name: str
    attributes: List[str] = []
    tone: str = "premium"
    count: int = 6

@router.post("/remove-bg")
async def remove_background(request: BackgroundRemovalRequest):
    """
    Remove background from image using Remove.bg API
    """
    try:
        # Check if image_url is local path
        if request.image_url.startswith("/uploads/"):
            # Convert local path to file
            file_path = Path("." + request.image_url)
            if not file_path.exists():
                raise HTTPException(status_code=404, detail="Image file not found")
            
            with open(file_path, "rb") as image_file:
                response = requests.post(
                    "https://api.remove.bg/v1.0/removebg",
                    files={"image_file": image_file},
                    data={"size": "auto"},
                    headers={"X-Api-Key": settings.REMOVE_BG_API_KEY}
                )
        else:
            # Use URL directly
            response = requests.post(
                "https://api.remove.bg/v1.0/removebg",
                data={
                    "image_url": request.image_url,
                    "size": "auto"
                },
                headers={"X-Api-Key": settings.REMOVE_BG_API_KEY}
            )
        
        if response.status_code == 200:
            # Save the result
            output_filename = f"removed_{os.path.basename(request.image_url)}"
            output_path = Path("uploads") / output_filename
            
            with open(output_path, "wb") as out_file:
                out_file.write(response.content)
            
            return {
                "success": True,
                "masked_url": f"/uploads/{output_filename}",
                "message": "Background removed successfully"
            }
        else:
            error_data = response.json()
            raise HTTPException(
                status_code=response.status_code,
                detail=error_data.get("errors", [{"title": "Unknown error"}])[0].get("title")
            )
            
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Background removal failed: {str(e)}")

@router.post("/generate-bg")
async def generate_background(request: BackgroundGenerationRequest):
    """
    Generate AI background using Stable Diffusion
    Note: This is a placeholder - in production, you would integrate with Stability AI
    or use a local Stable Diffusion instance
    """
    try:
        # Get template
        if request.preset not in BACKGROUND_TEMPLATES:
            raise HTTPException(status_code=400, detail="Invalid preset")
        
        template = BACKGROUND_TEMPLATES[request.preset]
        
        # For now, return placeholder response
        # In production, you would call Stability AI API here
        return {
            "success": True,
            "backgrounds": [
                {
                    "id": f"bg_{i}",
                    "url": f"/placeholder/background_{request.preset}_{i}.jpg",
                    "prompt": template["prompt"],
                    "seed": request.seed or 12345 + i
                }
                for i in range(3)
            ],
            "message": "Background generation queued. This is a placeholder response.",
            "note": "To enable real generation, configure Stability AI API key"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Background generation failed: {str(e)}")

@router.post("/generate-copy")
async def generate_copy(request: CopyGenerationRequest):
    """
    Generate ad copy using Google Gemini
    """
    try:
        model = genai.GenerativeModel('gemini-pro')
        
        # Create prompt
        prompt = f"""
You are a creative advertising copywriter. 

Product: "{request.product_name}"
Attributes: {', '.join(request.attributes) if request.attributes else 'Not specified'}
Tone: {request.tone}

Generate {request.count} short, compelling ad headlines (maximum 8 words each).
Also generate {request.count} short Call-to-Action phrases (maximum 3 words each).

Format your response as JSON:
{{
  "headlines": ["headline 1", "headline 2", ...],
  "ctas": ["cta 1", "cta 2", ...]
}}

Make them punchy, memorable, and avoid overused clichés. Do not use forbidden words like "FREE", "GUARANTEED", "50% OFF", etc.
"""
        
        response = model.generate_content(prompt)
        
        # Parse response (basic parsing - in production, use more robust method)
        import json
        try:
            # Try to extract JSON from response
            text = response.text
            # Find JSON in the text
            start = text.find('{')
            end = text.rfind('}') + 1
            if start != -1 and end != 0:
                json_str = text[start:end]
                result = json.loads(json_str)
            else:
                # Fallback
                result = {
                    "headlines": [f"Discover {request.product_name}" for _ in range(request.count)],
                    "ctas": ["Shop Now", "Learn More", "Buy Today"][:request.count]
                }
        except:
            result = {
                "headlines": [f"Discover {request.product_name}" for _ in range(request.count)],
                "ctas": ["Shop Now", "Learn More", "Buy Today"][:request.count]
            }
        
        return {
            "success": True,
            "copy": result,
            "model": "gemini-pro"
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Copy generation failed: {str(e)}")

@router.get("/presets")
async def get_background_presets():
    """Get available background generation presets"""
    return {
        "presets": [
            {
                "id": key,
                "name": value["name"],
                "preview": f"/previews/{key}.jpg"
            }
            for key, value in BACKGROUND_TEMPLATES.items()
        ]
    }

@router.get("/status")
async def ai_service_status():
    """Check AI services status"""
    return {
        "status": "operational",
        "services": {
            "remove_bg": bool(settings.REMOVE_BG_API_KEY),
            "gemini": bool(settings.GOOGLE_API_KEY),
            "stability": bool(settings.STABILITY_API_KEY)
        }
    }