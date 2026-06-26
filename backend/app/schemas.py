from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, EmailStr, Field

# User Schemas
class UserBase(BaseModel):
    email: EmailStr
    full_name: str
    role: str = "Investigator"

class UserCreate(UserBase):
    password: str

class UserResponse(UserBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

# Token Schemas
class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse

class TokenData(BaseModel):
    email: Optional[str] = None
    user_id: Optional[int] = None

# Case Diary Schemas
class CaseDiaryBase(BaseModel):
    description: str
    entry_date: Optional[datetime] = None

class CaseDiaryCreate(CaseDiaryBase):
    pass

class CaseDiaryResponse(CaseDiaryBase):
    id: int
    case_id: int
    author_id: int
    author_name: str
    created_at: datetime

    class Config:
        from_attributes = True

# Evidence Schemas
class EvidenceBase(BaseModel):
    name: str
    description: Optional[str] = None
    evidence_type: str  # Physical, Digital, Documentary, Witness Statement
    collected_by: str
    collected_at: Optional[datetime] = None

class EvidenceCreate(EvidenceBase):
    notes: Optional[str] = None

class EvidenceResponse(EvidenceBase):
    id: int
    case_id: int
    file_path: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

# Document Schemas
class DocumentBase(BaseModel):
    title: str
    doc_type: str  # Chargesheet, Remand Letter, Medical Exam Request, Seizure Receipt, Other

class DocumentResponse(DocumentBase):
    id: int
    case_id: int
    file_path: str
    uploaded_by: int
    created_at: datetime

    class Config:
        from_attributes = True

# Case Schemas
class CaseBase(BaseModel):
    title: str
    description: str
    status: str = "Open"  # Open, Closed, Under Investigation
    priority: str = "Medium"  # Low, Medium, High
    crime_type: str
    incident_date: datetime

class CaseCreate(CaseBase):
    pass

class CaseUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None
    priority: Optional[str] = None
    crime_type: Optional[str] = None
    incident_date: Optional[datetime] = None

class CaseResponse(CaseBase):
    id: int
    case_number: str
    investigator_id: int
    investigator_name: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

# Complete Case Details (Nested lists)
class CaseDetailResponse(CaseResponse):
    ai_summary: Optional[str] = None
    ai_recommendations: Optional[str] = None
    ai_legal_sections: Optional[str] = None
    evidence: List[EvidenceResponse] = []
    diary_entries: List[CaseDiaryResponse] = []
    documents: List[DocumentResponse] = []

    class Config:
        from_attributes = True

# Dashboard Stat Schemas
class CrimeTypeStat(BaseModel):
    crime_type: str
    count: int

class StatusStat(BaseModel):
    status: str
    count: int

class PriorityStat(BaseModel):
    priority: str
    count: int

class RecentActivity(BaseModel):
    id: int
    case_id: int
    case_title: str
    description: str
    author_name: str
    created_at: datetime

class DashboardStats(BaseModel):
    total_cases: int
    open_cases: int
    closed_cases: int
    under_investigation: int
    by_crime_type: List[CrimeTypeStat]
    by_status: List[StatusStat]
    by_priority: List[PriorityStat]
    recent_activities: List[RecentActivity]

# AI Analysis Schema
class AIAnalysisRequest(BaseModel):
    force_refresh: bool = False

class AIAnalysisResponse(BaseModel):
    ai_summary: str
    ai_recommendations: str
    ai_legal_sections: str
