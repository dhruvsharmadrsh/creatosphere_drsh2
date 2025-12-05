# backend/app/routers/compliance.py
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
from app.config import settings

router = APIRouter()

class ComplianceCheckRequest(BaseModel):
    elements: List[Dict[str, Any]]
    canvas_width: int
    canvas_height: int

class ComplianceRule(BaseModel):
    id: str
    type: str
    status: str  # "pass", "warn", "fail"
    message: str
    auto_fix_available: bool = False
    fix_suggestion: Optional[str] = None

def calculate_luminance(r: int, g: int, b: int) -> float:
    """Calculate relative luminance for contrast ratio"""
    def srgb(c: float) -> float:
        c = c / 255.0
        return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    
    return 0.2126 * srgb(r) + 0.7152 * srgb(g) + 0.0722 * srgb(b)

def calculate_contrast(rgb1: tuple, rgb2: tuple) -> float:
    """Calculate contrast ratio between two colors"""
    l1 = calculate_luminance(*rgb1)
    l2 = calculate_luminance(*rgb2)
    lighter = max(l1, l2)
    darker = min(l1, l2)
    return (lighter + 0.05) / (darker + 0.05)

def hex_to_rgb(hex_color: str) -> tuple:
    """Convert hex color to RGB tuple"""
    hex_color = hex_color.lstrip('#')
    return tuple(int(hex_color[i:i+2], 16) for i in (0, 2, 4))

def check_logo_presence(elements: List[Dict]) -> ComplianceRule:
    """Check if logo is present"""
    has_logo = any(elem.get("type") == "logo" for elem in elements)
    
    return ComplianceRule(
        id="logo_presence",
        type="presence",
        status="pass" if has_logo else "fail",
        message="Logo is present" if has_logo else "Logo is missing",
        auto_fix_available=False
    )

def check_logo_size(elements: List[Dict], canvas_width: int, canvas_height: int) -> List[ComplianceRule]:
    """Check logo size compliance"""
    rules = []
    canvas_area = canvas_width * canvas_height
    
    for elem in elements:
        if elem.get("type") == "logo":
            logo_width = elem.get("width", 0)
            logo_height = elem.get("height", 0)
            logo_area = logo_width * logo_height
            logo_percent = (logo_area / canvas_area) * 100
            
            if logo_percent < settings.MIN_LOGO_SIZE_PERCENT:
                rules.append(ComplianceRule(
                    id="logo_too_small",
                    type="size",
                    status="fail",
                    message=f"Logo too small ({logo_percent:.1f}%). Minimum: {settings.MIN_LOGO_SIZE_PERCENT}%",
                    auto_fix_available=True,
                    fix_suggestion=f"Increase logo size to at least {settings.MIN_LOGO_SIZE_PERCENT}% of canvas"
                ))
            elif logo_percent > settings.MAX_LOGO_SIZE_PERCENT:
                rules.append(ComplianceRule(
                    id="logo_too_large",
                    type="size",
                    status="fail",
                    message=f"Logo too large ({logo_percent:.1f}%). Maximum: {settings.MAX_LOGO_SIZE_PERCENT}%",
                    auto_fix_available=True,
                    fix_suggestion=f"Reduce logo size to maximum {settings.MAX_LOGO_SIZE_PERCENT}% of canvas"
                ))
            else:
                rules.append(ComplianceRule(
                    id="logo_size_ok",
                    type="size",
                    status="pass",
                    message=f"Logo size is compliant ({logo_percent:.1f}%)"
                ))
    
    return rules

def check_safe_zones(elements: List[Dict], canvas_width: int, canvas_height: int) -> List[ComplianceRule]:
    """Check if elements are within safe zones"""
    rules = []
    margin_x = canvas_width * settings.SAFE_ZONE_MARGIN
    margin_y = canvas_height * settings.SAFE_ZONE_MARGIN
    
    for elem in elements:
        elem_type = elem.get("type", "unknown")
        x = elem.get("x", 0)
        y = elem.get("y", 0)
        width = elem.get("width", 0)
        height = elem.get("height", 0)
        
        # Check if element is outside safe zone
        if (x < margin_x or 
            y < margin_y or 
            x + width > canvas_width - margin_x or 
            y + height > canvas_height - margin_y):
            
            rules.append(ComplianceRule(
                id=f"safe_zone_{elem_type}",
                type="position",
                status="warn",
                message=f"{elem_type.capitalize()} is too close to edges",
                auto_fix_available=True,
                fix_suggestion=f"Move {elem_type} to safe zone ({settings.SAFE_ZONE_MARGIN*100}% margin)"
            ))
    
    return rules

def check_text_size(elements: List[Dict]) -> List[ComplianceRule]:
    """Check minimum text size"""
    rules = []
    
    for elem in elements:
        if elem.get("type") in ["text", "headline", "subtext", "cta"]:
            font_size = elem.get("fontSize", 0)
            
            if font_size < settings.MIN_FONT_SIZE:
                rules.append(ComplianceRule(
                    id=f"font_size_{elem.get('id', 'unknown')}",
                    type="accessibility",
                    status="fail",
                    message=f"Text too small ({font_size}px). Minimum: {settings.MIN_FONT_SIZE}px",
                    auto_fix_available=True,
                    fix_suggestion=f"Increase font size to at least {settings.MIN_FONT_SIZE}px"
                ))
    
    return rules

def check_color_contrast(elements: List[Dict]) -> List[ComplianceRule]:
    """Check color contrast for accessibility"""
    rules = []
    
    for elem in elements:
        if elem.get("type") in ["text", "headline", "subtext", "cta"]:
            text_color = elem.get("fill", "#000000")
            bg_color = elem.get("backgroundColor", "#FFFFFF")
            
            try:
                text_rgb = hex_to_rgb(text_color)
                bg_rgb = hex_to_rgb(bg_color)
                contrast = calculate_contrast(text_rgb, bg_rgb)
                
                if contrast < settings.MIN_CONTRAST_RATIO:
                    rules.append(ComplianceRule(
                        id=f"contrast_{elem.get('id', 'unknown')}",
                        type="accessibility",
                        status="fail",
                        message=f"Insufficient contrast ({contrast:.1f}:1). Minimum: {settings.MIN_CONTRAST_RATIO}:1",
                        auto_fix_available=True,
                        fix_suggestion="Adjust text or background color for better contrast"
                    ))
                else:
                    rules.append(ComplianceRule(
                        id=f"contrast_ok_{elem.get('id', 'unknown')}",
                        type="accessibility",
                        status="pass",
                        message=f"Contrast ratio is good ({contrast:.1f}:1)"
                    ))
            except:
                pass
    
    return rules

def check_forbidden_words(elements: List[Dict]) -> List[ComplianceRule]:
    """Check for forbidden words in text"""
    rules = []
    
    for elem in elements:
        if elem.get("type") in ["text", "headline", "subtext", "cta"]:
            text = elem.get("text", "").upper()
            
            found_forbidden = [word for word in settings.FORBIDDEN_WORDS if word in text]
            
            if found_forbidden:
                rules.append(ComplianceRule(
                    id=f"forbidden_words_{elem.get('id', 'unknown')}",
                    type="content",
                    status="fail",
                    message=f"Contains forbidden words: {', '.join(found_forbidden)}",
                    auto_fix_available=True,
                    fix_suggestion="Remove or replace forbidden promotional claims"
                ))
    
    return rules

@router.post("/check")
async def check_compliance(request: ComplianceCheckRequest):
    """
    Run comprehensive compliance check on creative elements
    """
    try:
        all_rules = []
        
        # Run all compliance checks
        all_rules.append(check_logo_presence(request.elements))
        all_rules.extend(check_logo_size(request.elements, request.canvas_width, request.canvas_height))
        all_rules.extend(check_safe_zones(request.elements, request.canvas_width, request.canvas_height))
        all_rules.extend(check_text_size(request.elements))
        all_rules.extend(check_color_contrast(request.elements))
        all_rules.extend(check_forbidden_words(request.elements))
        
        # Calculate compliance score
        total_rules = len(all_rules)
        passed = sum(1 for rule in all_rules if rule.status == "pass")
        failed = sum(1 for rule in all_rules if rule.status == "fail")
        warned = sum(1 for rule in all_rules if rule.status == "warn")
        
        compliance_score = (passed / total_rules * 100) if total_rules > 0 else 0
        
        return {
            "success": True,
            "compliance_score": round(compliance_score, 1),
            "summary": {
                "total_checks": total_rules,
                "passed": passed,
                "failed": failed,
                "warnings": warned
            },
            "rules": [rule.dict() for rule in all_rules],
            "is_compliant": failed == 0
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Compliance check failed: {str(e)}")

@router.get("/rules")
async def get_compliance_rules():
    """Get list of all compliance rules"""
    return {
        "rules": [
            {
                "id": "logo_presence",
                "name": "Logo Presence",
                "description": "Creative must include brand logo",
                "type": "presence",
                "severity": "critical"
            },
            {
                "id": "logo_size",
                "name": "Logo Size",
                "description": f"Logo must be between {settings.MIN_LOGO_SIZE_PERCENT}% and {settings.MAX_LOGO_SIZE_PERCENT}% of canvas",
                "type": "size",
                "severity": "critical"
            },
            {
                "id": "safe_zones",
                "name": "Safe Zones",
                "description": f"Elements must be {settings.SAFE_ZONE_MARGIN*100}% away from edges",
                "type": "position",
                "severity": "warning"
            },
            {
                "id": "text_size",
                "name": "Minimum Text Size",
                "description": f"Text must be at least {settings.MIN_FONT_SIZE}px",
                "type": "accessibility",
                "severity": "critical"
            },
            {
                "id": "contrast",
                "name": "Color Contrast",
                "description": f"Text must have {settings.MIN_CONTRAST_RATIO}:1 contrast ratio",
                "type": "accessibility",
                "severity": "critical"
            },
            {
                "id": "forbidden_words",
                "name": "Forbidden Words",
                "description": "Must not contain prohibited promotional claims",
                "type": "content",
                "severity": "critical"
            }
        ]
    }

@router.get("/status")
async def compliance_status():
    """Check compliance service status"""
    return {
        "status": "operational",
        "total_rules": 6
    }