import os
import uuid
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from app import models, schemas, auth
from app.database import get_db
from app.config import settings
from app.doc_generator import generate_legal_document

router = APIRouter(prefix="/cases/{case_id}/documents", tags=["Documents"])

@router.post("/generate", response_model=schemas.DocumentResponse, status_code=status.HTTP_201_CREATED)
def generate_document_endpoint(
    case_id: int,
    doc_in: schemas.DocumentBase,
    format_type: str = "pdf", # pdf or docx
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    # Verify case exists
    c = db.query(models.Case).filter(models.Case.id == case_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Case not found")
        
    # Get investigator name
    inv = db.query(models.User).filter(models.User.id == c.investigator_id).first()
    inv_name = inv.full_name if inv else "Unassigned"
    
    # Prepare evidence list for document generation
    evidence_list = []
    for ev in c.evidence:
        evidence_list.append({
            "name": ev.name,
            "evidence_type": ev.evidence_type,
            "collected_by": ev.collected_by
        })
        
    case_data = {
        "case_number": c.case_number,
        "title": c.title,
        "description": c.description,
        "crime_type": c.crime_type,
        "incident_date": c.incident_date,
        "investigator_name": inv_name,
        "ai_summary": c.ai_summary,
        "ai_recommendations": c.ai_recommendations,
        "ai_legal_sections": c.ai_legal_sections,
        "evidence": evidence_list
    }
    
    # Generate file paths
    file_ext = "." + format_type.lower()
    safe_title = doc_in.title.lower().replace(" ", "_")
    unique_filename = f"gen_{safe_title}_{case_id}_{uuid.uuid4().hex[:6]}{file_ext}"
    output_path = os.path.join(settings.MEDIA_DIR, unique_filename)
    
    try:
        # Generate the physical document
        generate_legal_document(
            doc_type=doc_in.doc_type,
            format_type=format_type,
            case_data=case_data,
            output_path=output_path
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to generate document: {str(e)}"
        )
        
    # Save document meta in DB
    db_doc = models.Document(
        case_id=case_id,
        title=doc_in.title,
        file_path=output_path,
        doc_type=doc_in.doc_type,
        uploaded_by=current_user.id
    )
    db.add(db_doc)
    db.commit()
    db.refresh(db_doc)
    
    return db_doc

@router.get("/{doc_id}/download")
def download_document(
    case_id: int,
    doc_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    doc = db.query(models.Document).filter(
        models.Document.id == doc_id,
        models.Document.case_id == case_id
    ).first()
    
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
        
    if not os.path.exists(doc.file_path):
        raise HTTPException(status_code=404, detail="Physical document file missing from server.")
        
    # Return FileResponse with appropriate headers
    filename = os.path.basename(doc.file_path)
    return FileResponse(
        path=doc.file_path,
        filename=filename,
        media_type="application/octet-stream"
    )

@router.delete("/{doc_id}")
def delete_document(
    case_id: int,
    doc_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    doc = db.query(models.Document).filter(
        models.Document.id == doc_id,
        models.Document.case_id == case_id
    ).first()
    
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
        
    # Delete physical file from disk
    if os.path.exists(doc.file_path):
        try:
            os.remove(doc.file_path)
        except Exception:
            pass
            
    db.delete(doc)
    db.commit()
    return {"message": "Document deleted successfully"}
