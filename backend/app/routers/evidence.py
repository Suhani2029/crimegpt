import os
import shutil
import uuid
from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from sqlalchemy.orm import Session
from app import models, schemas, auth
from app.database import get_db
from app.config import settings
from app.ocr import extract_evidence_text

router = APIRouter(prefix="/cases/{case_id}/evidence", tags=["Evidence"])

@router.post("/", response_model=schemas.EvidenceResponse, status_code=status.HTTP_201_CREATED)
def create_evidence(
    case_id: int,
    name: str = Form(...),
    description: Optional[str] = Form(None),
    evidence_type: str = Form(...),
    collected_by: str = Form(...),
    collected_at: Optional[str] = Form(None),
    notes: Optional[str] = Form(None),
    file: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    # Check if case exists
    case = db.query(models.Case).filter(models.Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
        
    # Handle File Upload
    file_path = None
    if file:
        file_ext = os.path.splitext(file.filename)[1]
        unique_filename = f"evidence_{uuid.uuid4()}{file_ext}"
        dest_path = os.path.join(settings.MEDIA_DIR, unique_filename)
        
        # Save file to media folder
        try:
            with open(dest_path, "wb") as buffer:
                shutil.copyfileobj(file.file, buffer)
            file_path = dest_path
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Failed to save file: {str(e)}"
            )
            
    collected_dt = datetime.utcnow()
    if collected_at:
        try:
            collected_dt = datetime.fromisoformat(collected_at.replace('Z', '+00:00'))
        except ValueError:
            pass

    db_evidence = models.Evidence(
        case_id=case_id,
        name=name,
        description=description,
        evidence_type=evidence_type,
        file_path=file_path,
        notes=notes,
        collected_by=collected_by,
        collected_at=collected_dt
    )
    
    db.add(db_evidence)
    db.commit()
    db.refresh(db_evidence)
    return db_evidence

@router.delete("/{evidence_id}")
def delete_evidence(
    case_id: int,
    evidence_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    evidence = db.query(models.Evidence).filter(
        models.Evidence.id == evidence_id,
        models.Evidence.case_id == case_id
    ).first()
    
    if not evidence:
        raise HTTPException(status_code=404, detail="Evidence not found")
        
    # Delete physical file if exists
    if evidence.file_path and os.path.exists(evidence.file_path):
        try:
            os.remove(evidence.file_path)
        except Exception as e:
            # log warning but continue database deletion
            pass
            
    db.delete(evidence)
    db.commit()
    return {"message": "Evidence deleted successfully"}

@router.post("/{evidence_id}/ocr")
def run_ocr(
    case_id: int,
    evidence_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    evidence = db.query(models.Evidence).filter(
        models.Evidence.id == evidence_id,
        models.Evidence.case_id == case_id
    ).first()
    
    if not evidence:
        raise HTTPException(status_code=404, detail="Evidence not found")
        
    if not evidence.file_path:
        raise HTTPException(status_code=400, detail="No file attached to this evidence for OCR processing.")
        
    # Trigger text extraction
    ocr_result = extract_evidence_text(evidence.file_path)
    return ocr_result

@router.put("/{evidence_id}", response_model=schemas.EvidenceResponse)
def update_evidence(
    case_id: int,
    evidence_id: int,
    notes: Optional[str] = Form(None),
    name: Optional[str] = Form(None),
    description: Optional[str] = Form(None),
    evidence_type: Optional[str] = Form(None),
    collected_by: Optional[str] = Form(None),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    evidence = db.query(models.Evidence).filter(
        models.Evidence.id == evidence_id,
        models.Evidence.case_id == case_id
    ).first()
    
    if not evidence:
        raise HTTPException(status_code=404, detail="Evidence not found")
        
    if name is not None:
        evidence.name = name
    if description is not None:
        evidence.description = description
    if evidence_type is not None:
        evidence.evidence_type = evidence_type
    if collected_by is not None:
        evidence.collected_by = collected_by
    if notes is not None:
        evidence.notes = notes
        
    db.commit()
    db.refresh(evidence)
    return evidence
