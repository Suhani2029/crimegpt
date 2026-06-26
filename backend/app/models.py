from datetime import datetime
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from app.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    full_name = Column(String, nullable=False)
    role = Column(String, default="Investigator")  # Investigator, Officer, Admin
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    cases = relationship("Case", back_populates="investigator")
    diary_entries = relationship("CaseDiary", back_populates="author")
    documents_uploaded = relationship("Document", back_populates="uploader")


class Case(Base):
    __tablename__ = "cases"

    id = Column(Integer, primary_key=True, index=True)
    case_number = Column(String, unique=True, index=True, nullable=False)
    title = Column(String, nullable=False)
    description = Column(Text, nullable=False)
    status = Column(String, default="Open")  # Open, Closed, Under Investigation
    priority = Column(String, default="Medium")  # Low, Medium, High
    crime_type = Column(String, nullable=False)  # Theft, Assault, Homicide, Fraud, Cybercrime, etc.
    incident_date = Column(DateTime, nullable=False)
    
    # AI cached suggestions
    ai_summary = Column(Text, nullable=True)
    ai_recommendations = Column(Text, nullable=True)
    ai_legal_sections = Column(Text, nullable=True)

    investigator_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    investigator = relationship("User", back_populates="cases")
    evidence = relationship("Evidence", back_populates="case", cascade="all, delete-orphan")
    diary_entries = relationship("CaseDiary", back_populates="case", cascade="all, delete-orphan")
    documents = relationship("Document", back_populates="case", cascade="all, delete-orphan")


class Evidence(Base):
    __tablename__ = "evidence"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    name = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    evidence_type = Column(String, nullable=False)  # Physical, Digital, Documentary, Witness Statement
    file_path = Column(String, nullable=True)  # File path to uploaded image/pdf
    notes = Column(Text, nullable=True)  # Notes, can store OCR text
    collected_by = Column(String, nullable=False)
    collected_at = Column(DateTime, default=datetime.utcnow)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    case = relationship("Case", back_populates="evidence")


class CaseDiary(Base):
    __tablename__ = "case_diaries"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    entry_date = Column(DateTime, default=datetime.utcnow)
    description = Column(Text, nullable=False)
    author_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    case = relationship("Case", back_populates="diary_entries")
    author = relationship("User", back_populates="diary_entries")


class Document(Base):
    __tablename__ = "documents"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    title = Column(String, nullable=False)
    file_path = Column(String, nullable=False)  # Path to stored PDF/DOCX
    doc_type = Column(String, nullable=False)  # Chargesheet, Remand Letter, Medical Exam Request, Seizure Receipt, Other
    uploaded_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    case = relationship("Case", back_populates="documents")
    uploader = relationship("User", back_populates="documents_uploaded")
