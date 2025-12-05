# backend/app/routers/export_router.py
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Dict, Any
from app.config import settings

router = APIRouter()

class ExportRequest(BaseModel):
    project_id: str
    formats: List[str]
    canvas_data: Dict[str, Any]

@router.post("/generate")
async def generate_exports(request: ExportRequest):
    """
    Generate exports for multiple formats
    """
    try:
        # Validate formats
        invalid_formats = [f for f in request.formats if f not in settings.EXPORT_FORMATS]
        if invalid_formats:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid formats: {invalid_formats}"
            )
        
        # In production, this would queue a Celery task
        # For now, return placeholder response
        exports = []
        for format_name in request.formats:
            format_spec = settings.EXPORT_FORMATS[format_name]
            exports.append({
                "format": format_name,
                "width": format_spec["width"],
                "height": format_spec["height"],
                "url": f"/exports/{request.project_id}_{format_name}.png",
                "status": "queued"
            })
        
        return {
            "success": True,
            "job_id": f"job_{request.project_id}",
            "exports": exports,
            "message": "Export generation queued"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Export generation failed: {str(e)}")

@router.get("/formats")
async def get_export_formats():
    """Get available export formats"""
    return {
        "formats": [
            {
                "id": key,
                "name": key.replace("_", " ").title(),
                "width": value["width"],
                "height": value["height"],
                "aspect_ratio": f"{value['width']}:{value['height']}"
            }
            for key, value in settings.EXPORT_FORMATS.items()
        ]
    }

@router.get("/job/{job_id}")
async def get_job_status(job_id: str):
    """Get export job status"""
    # Placeholder - in production, check Celery task status
    return {
        "job_id": job_id,
        "status": "completed",
        "progress": 100,
        "message": "Export completed"
    }

@router.get("/status")
async def export_status():
    """Check export service status"""
    return {
        "status": "operational",
        "available_formats": len(settings.EXPORT_FORMATS)
    }