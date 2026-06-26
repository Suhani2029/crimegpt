import random
from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from app import models, schemas, auth
from app.database import get_db
from app.ai_agent import analyze_case_with_gemini

router = APIRouter(prefix="/cases", tags=["Cases Management"])

@router.get("/stats", response_model=schemas.DashboardStats)
def get_stats(db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    # Basic counts
    total = db.query(models.Case).count()
    open_c = db.query(models.Case).filter(models.Case.status == "Open").count()
    closed_c = db.query(models.Case).filter(models.Case.status == "Closed").count()
    under_inv = db.query(models.Case).filter(models.Case.status == "Under Investigation").count()
    
    # Crime Type Breakdown
    crime_types = db.query(
        models.Case.crime_type, 
        func.count(models.Case.id).label("count")
    ).group_by(models.Case.crime_type).all()
    by_crime_type = [schemas.CrimeTypeStat(crime_type=ct, count=cnt) for ct, cnt in crime_types]
    
    # Status Breakdown
    statuses = db.query(
        models.Case.status, 
        func.count(models.Case.id).label("count")
    ).group_by(models.Case.status).all()
    by_status = [schemas.StatusStat(status=st, count=cnt) for st, cnt in statuses]
    
    # Priority Breakdown
    priorities = db.query(
        models.Case.priority, 
        func.count(models.Case.id).label("count")
    ).group_by(models.Case.priority).all()
    by_priority = [schemas.PriorityStat(priority=pr, count=cnt) for pr, cnt in priorities]
    
    # Recent Activities (Case Diary entries)
    recent_diaries = db.query(models.CaseDiary).order_by(models.CaseDiary.created_at.desc()).limit(5).all()
    recent_activities = []
    for entry in recent_diaries:
        # Fetch case info
        c = db.query(models.Case).filter(models.Case.id == entry.case_id).first()
        # Fetch author info
        u = db.query(models.User).filter(models.User.id == entry.author_id).first()
        
        recent_activities.append(
            schemas.RecentActivity(
                id=entry.id,
                case_id=entry.case_id,
                case_title=c.title if c else "Unknown Case",
                description=entry.description,
                author_name=u.full_name if u else "Unknown Author",
                created_at=entry.created_at
            )
        )
        
    return schemas.DashboardStats(
        total_cases=total,
        open_cases=open_c,
        closed_cases=closed_c,
        under_investigation=under_inv,
        by_crime_type=by_crime_type,
        by_status=by_status,
        by_priority=by_priority,
        recent_activities=recent_activities
    )

@router.get("/", response_model=List[schemas.CaseResponse])
def list_cases(
    search: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    crime_type: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    query = db.query(models.Case)
    
    if search:
        query = query.filter(
            (models.Case.title.ilike(f"%{search}%")) |
            (models.Case.description.ilike(f"%{search}%")) |
            (models.Case.case_number.ilike(f"%{search}%"))
        )
    if status:
        query = query.filter(models.Case.status == status)
    if priority:
        query = query.filter(models.Case.priority == priority)
    if crime_type:
        query = query.filter(models.Case.crime_type == crime_type)
        
    cases = query.order_by(models.Case.created_at.desc()).all()
    
    # Map investigator names dynamically
    response_cases = []
    for c in cases:
        inv = db.query(models.User).filter(models.User.id == c.investigator_id).first()
        inv_name = inv.full_name if inv else "Unassigned"
        
        # Serialize to schema structure
        c_dict = c.__dict__.copy()
        c_dict["investigator_name"] = inv_name
        response_cases.append(schemas.CaseResponse.model_validate(c_dict))
        
    return response_cases

@router.post("/", response_model=schemas.CaseResponse, status_code=status.HTTP_201_CREATED)
def create_case(
    case_in: schemas.CaseCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    # Generate unique case number
    year = datetime.utcnow().year
    random_id = random.randint(1000, 9999)
    case_number = f"CGPT-{year}-{random_id}"
    
    # Ensure uniqueness
    while db.query(models.Case).filter(models.Case.case_number == case_number).first():
        random_id = random.randint(1000, 9999)
        case_number = f"CGPT-{year}-{random_id}"
        
    db_case = models.Case(
        case_number=case_number,
        title=case_in.title,
        description=case_in.description,
        status=case_in.status,
        priority=case_in.priority,
        crime_type=case_in.crime_type,
        incident_date=case_in.incident_date,
        investigator_id=current_user.id
    )
    db.add(db_case)
    db.commit()
    db.refresh(db_case)
    
    # Append investigator name
    c_dict = db_case.__dict__.copy()
    c_dict["investigator_name"] = current_user.full_name
    return schemas.CaseResponse.model_validate(c_dict)

@router.get("/{id}", response_model=schemas.CaseDetailResponse)
def get_case(id: int, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    c = db.query(models.Case).filter(models.Case.id == id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Case not found")
        
    inv = db.query(models.User).filter(models.User.id == c.investigator_id).first()
    inv_name = inv.full_name if inv else "Unassigned"
    
    # Nesting collections
    evidence_list = []
    for ev in c.evidence:
        evidence_list.append(schemas.EvidenceResponse.model_validate(ev))
        
    diary_list = []
    for entry in c.diary_entries:
        author = db.query(models.User).filter(models.User.id == entry.author_id).first()
        author_name = author.full_name if author else "Unknown"
        
        d_dict = entry.__dict__.copy()
        d_dict["author_name"] = author_name
        diary_list.append(schemas.CaseDiaryResponse.model_validate(d_dict))
        
    documents_list = []
    for doc in c.documents:
        documents_list.append(schemas.DocumentResponse.model_validate(doc))
        
    c_dict = c.__dict__.copy()
    c_dict["investigator_name"] = inv_name
    c_dict["evidence"] = evidence_list
    c_dict["diary_entries"] = diary_list
    c_dict["documents"] = documents_list
    
    return schemas.CaseDetailResponse.model_validate(c_dict)

@router.put("/{id}", response_model=schemas.CaseResponse)
def update_case(
    id: int,
    case_in: schemas.CaseUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    db_case = db.query(models.Case).filter(models.Case.id == id).first()
    if not db_case:
        raise HTTPException(status_code=404, detail="Case not found")
        
    # Update fields
    update_data = case_in.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_case, key, value)
        
    db_case.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(db_case)
    
    inv = db.query(models.User).filter(models.User.id == db_case.investigator_id).first()
    inv_name = inv.full_name if inv else "Unassigned"
    
    c_dict = db_case.__dict__.copy()
    c_dict["investigator_name"] = inv_name
    return schemas.CaseResponse.model_validate(c_dict)

@router.delete("/{id}")
def delete_case(id: int, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    db_case = db.query(models.Case).filter(models.Case.id == id).first()
    if not db_case:
        raise HTTPException(status_code=404, detail="Case not found")
        
    db.delete(db_case)
    db.commit()
    return {"message": "Case deleted successfully"}

@router.post("/{id}/analyze", response_model=schemas.AIAnalysisResponse)
def analyze_case(
    id: int,
    req: schemas.AIAnalysisRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    db_case = db.query(models.Case).filter(models.Case.id == id).first()
    if not db_case:
        raise HTTPException(status_code=404, detail="Case not found")
        
    # If already analyzed and force_refresh is False, return cached values
    if db_case.ai_summary and not req.force_refresh:
        return schemas.AIAnalysisResponse(
            ai_summary=db_case.ai_summary,
            ai_recommendations=db_case.ai_recommendations or "",
            ai_legal_sections=db_case.ai_legal_sections or ""
        )
        
    # Otherwise call Gemini API
    ai_data = analyze_case_with_gemini(
        title=db_case.title,
        description=db_case.description,
        crime_type=db_case.crime_type
    )
    
    # Serialize results back to strings
    db_case.ai_summary = ai_data.get("summary", "N/A")
    db_case.ai_recommendations = "\n".join([f"- {rec}" for rec in ai_data.get("recommendations", [])])
    
    sections_text = ""
    for sec in ai_data.get("sections", []):
        sections_text += f"**{sec.get('act')} - {sec.get('section')}**\n"
        sections_text += f"Detail: {sec.get('description')}\n"
        sections_text += f"Confidence: {sec.get('confidence')} | Notes: {sec.get('notes')}\n\n"
        
    db_case.ai_legal_sections = sections_text.strip()
    
    # Inject disclaimer if it's there
    disclaimer = ai_data.get("disclaimer", "")
    if disclaimer:
        db_case.ai_legal_sections = f"{disclaimer}\n\n{db_case.ai_legal_sections}"
        
    db.commit()
    db.refresh(db_case)
    
    return schemas.AIAnalysisResponse(
        ai_summary=db_case.ai_summary,
        ai_recommendations=db_case.ai_recommendations,
        ai_legal_sections=db_case.ai_legal_sections
    )
