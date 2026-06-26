from datetime import datetime
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app import models, schemas, auth
from app.database import get_db

router = APIRouter(prefix="/cases/{case_id}/diary", tags=["Case Diary"])

@router.post("/", response_model=schemas.CaseDiaryResponse, status_code=status.HTTP_201_CREATED)
def create_diary_entry(
    case_id: int,
    entry_in: schemas.CaseDiaryCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    # Verify case exists
    case = db.query(models.Case).filter(models.Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
        
    entry_dt = entry_in.entry_date or datetime.utcnow()
    
    db_entry = models.CaseDiary(
        case_id=case_id,
        entry_date=entry_dt,
        description=entry_in.description,
        author_id=current_user.id
    )
    
    db.add(db_entry)
    db.commit()
    db.refresh(db_entry)
    
    # Append author name for response model
    d_dict = db_entry.__dict__.copy()
    d_dict["author_name"] = current_user.full_name
    return schemas.CaseDiaryResponse.model_validate(d_dict)

@router.delete("/{diary_id}")
def delete_diary_entry(
    case_id: int,
    diary_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    entry = db.query(models.CaseDiary).filter(
        models.CaseDiary.id == diary_id,
        models.CaseDiary.case_id == case_id
    ).first()
    
    if not entry:
        raise HTTPException(status_code=404, detail="Case Diary entry not found")
        
    db.delete(entry)
    db.commit()
    return {"message": "Case Diary entry deleted successfully"}
