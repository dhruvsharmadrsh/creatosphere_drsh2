# backend/app/routers/project.py
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
from datetime import datetime
import uuid

router = APIRouter()

# In-memory storage for development (replace with database in production)
PROJECTS = {}

class Project(BaseModel):
    id: str
    name: str
    status: str = "draft"  # ⭐ ADD THIS LINE
    compliance_score: Optional[int] = None  # ⭐ ADD THIS LINE
    canvas_data: Optional[Dict[str, Any]] = None
    created_at: datetime
    updated_at: datetime

class CreateProjectRequest(BaseModel):
    name: str
    canvas_data: Optional[Dict[str, Any]] = None

class UpdateProjectRequest(BaseModel):
    name: Optional[str] = None
    status: Optional[str] = None  # ⭐ ADD THIS LINE
    compliance_score: Optional[int] = None  # ⭐ ADD THIS LINE
    canvas_data: Optional[Dict[str, Any]] = None

@router.post("")
async def create_project(request: CreateProjectRequest):
    """Create a new project"""
    try:
        project_id = str(uuid.uuid4())
        now = datetime.now()
        
        project = Project(
            id=project_id,
            name=request.name,
            canvas_data=request.canvas_data,
            created_at=now,
            updated_at=now
        )
        
        PROJECTS[project_id] = project
        
        return {
            "success": True,
            "project": project.dict()
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Project creation failed: {str(e)}")

@router.get("")
async def list_projects():
    """Get all projects"""
    return {
        "success": True,
        "projects": [p.dict() for p in PROJECTS.values()]
    }

@router.get("/{project_id}")
async def get_project(project_id: str):
    """Get a specific project"""
    if project_id not in PROJECTS:
        raise HTTPException(status_code=404, detail="Project not found")
    
    return {
        "success": True,
        "project": PROJECTS[project_id].dict()
    }

@router.put("/{project_id}")
async def update_project(project_id: str, request: UpdateProjectRequest):
    """Update a project"""
    if project_id not in PROJECTS:
        raise HTTPException(status_code=404, detail="Project not found")
    
    project = PROJECTS[project_id]
    
    if request.name:
        project.name = request.name
    if request.status:  # ⭐ ADD THIS
        project.status = request.status
    if request.compliance_score is not None:  # ⭐ ADD THIS
        project.compliance_score = request.compliance_score
    if request.canvas_data:
        project.canvas_data = request.canvas_data
    
    project.updated_at = datetime.now()
    
    return {
        "success": True,
        "project": project.dict()
    }

@router.delete("/{project_id}")
async def delete_project(project_id: str):
    """Delete a project"""
    if project_id not in PROJECTS:
        raise HTTPException(status_code=404, detail="Project not found")
    
    del PROJECTS[project_id]
    
    return {
        "success": True,
        "message": "Project deleted"
    }

@router.get("/status")
async def project_status():
    """Check project service status"""
    return {
        "status": "operational",
        "total_projects": len(PROJECTS)
    }