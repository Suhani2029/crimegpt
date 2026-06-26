import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.config import settings
from app.database import engine, Base, SessionLocal
from app import models, auth
from app.routers import auth as auth_router, cases, evidence, diary, documents

# Create database tables
Base.metadata.create_all(bind=engine)

# Seed initial user if database is empty
def seed_initial_user():
    db = SessionLocal()
    try:
        if db.query(models.User).count() == 0:
            hashed_pwd = auth.get_password_hash("admin123")
            admin_user = models.User(
                email="investigator@crimegpt.in",
                hashed_password=hashed_pwd,
                full_name="Inspector Rajesh Kumar",
                role="Investigator"
            )
            db.add(admin_user)
            db.commit()
            print("Successfully seeded default investigator account: investigator@crimegpt.in / admin123")
    except Exception as e:
        print(f"Error seeding user: {str(e)}")
    finally:
        db.close()

seed_initial_user()

app = FastAPI(
    title="CrimeGPT API",
    description="Backend API for CrimeGPT - Indian Criminal Case Management & AI Legal Assistant",
    version="1.0.0"
)

# Set CORS middleware
# In development, allow frontend origin to make requests
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, restrict to frontend domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve media folder files statically under /media
os.makedirs(settings.MEDIA_DIR, exist_ok=True)
app.mount("/media", StaticFiles(directory=settings.MEDIA_DIR), name="media")

# Include Routers
app.include_router(auth_router.router, prefix="/api")
app.include_router(cases.router, prefix="/api")
app.include_router(evidence.router, prefix="/api")
app.include_router(diary.router, prefix="/api")
app.include_router(documents.router, prefix="/api")

@app.get("/")
def read_root():
    return {"message": "Welcome to CrimeGPT Legal Intelligence & Case Management API"}
