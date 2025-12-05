# backend/app/routers/upload.py
from fastapi import APIRouter, UploadFile, File, HTTPException
from fastapi.responses import JSONResponse
import os
import uuid
from pathlib import Path
from PIL import Image
import io
from app.config import settings

router = APIRouter()

# Create uploads directory if it doesn't exist
UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)

@router.post("/file")
async def upload_file(file: UploadFile = File(...)):
    """
    Upload a product image
    Returns: file URL and metadata
    """
    try:
        # Validate file type
        if file.content_type not in settings.ALLOWED_IMAGE_TYPES:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid file type. Allowed types: {settings.ALLOWED_IMAGE_TYPES}"
            )
        
        # Read file content
        contents = await file.read()
        
        # Validate file size
        if len(contents) > settings.MAX_UPLOAD_SIZE:
            raise HTTPException(
                status_code=400,
                detail=f"File too large. Maximum size: {settings.MAX_UPLOAD_SIZE / 1024 / 1024}MB"
            )
        
        # Validate image
        try:
            image = Image.open(io.BytesIO(contents))
            width, height = image.size
            
            # Check dimensions
            if width > settings.MAX_IMAGE_WIDTH or height > settings.MAX_IMAGE_HEIGHT:
                raise HTTPException(
                    status_code=400,
                    detail=f"Image dimensions too large. Maximum: {settings.MAX_IMAGE_WIDTH}x{settings.MAX_IMAGE_HEIGHT}"
                )
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Invalid image file: {str(e)}")
        
        # Generate unique filename
        file_extension = os.path.splitext(file.filename)[1]
        unique_filename = f"{uuid.uuid4()}{file_extension}"
        file_path = UPLOAD_DIR / unique_filename
        
        # Save file
        with open(file_path, "wb") as f:
            f.write(contents)
        
        # Create thumbnail
        thumbnail_path = UPLOAD_DIR / f"thumb_{unique_filename}"
        image.thumbnail(settings.THUMBNAIL_SIZE)
        image.save(thumbnail_path, quality=85, optimize=True)
        
        return JSONResponse(content={
            "success": True,
            "file": {
                "id": str(uuid.uuid4()),
                "filename": file.filename,
                "url": f"/uploads/{unique_filename}",
                "thumbnail_url": f"/uploads/thumb_{unique_filename}",
                "size": len(contents),
                "width": width,
                "height": height,
                "content_type": file.content_type
            }
        })
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Upload failed: {str(e)}")

@router.get("/status")
async def upload_status():
    """Check upload service status"""
    return {
        "status": "operational",
        "max_size_mb": settings.MAX_UPLOAD_SIZE / 1024 / 1024,
        "allowed_types": settings.ALLOWED_IMAGE_TYPES
    }