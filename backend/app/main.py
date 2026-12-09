"""
Main FastAPI application entrypoint.
"""
from datetime import datetime
from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.core.config import settings
from app.db.database import engine, Base
from app.api.routers import ingestion, complaints, analysis, execution, outcomes
import app.models.domain
from app.schemas.api_schemas import HealthResponse

# Create database tables
# In production, use Alembic migrations instead of create_all
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.PROJECT_NAME,
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    description="Civic Pulse API - Infrastructure failure intelligence platform",
    version="1.0.0",
)

from fastapi.responses import JSONResponse
import traceback
import sys

@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal Server Error", "traceback": "".join(traceback.format_exception(type(exc), exc, exc.__traceback__))}
    )

# Set all CORS enabled origins
if settings.CORS_ORIGINS:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list,
        allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$|^https://.*\.vercel\.app$",
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

@app.get("/", tags=["root"])
def root():
    """Root endpoint for status check and navigation."""
    return {
        "message": "CivicPulse API is running",
        "status": "online",
        "docs": "/docs",
        "health": "/health",
        "version": "1.0.0",
    }

@app.get("/metrics", tags=["root"])
def metrics():
    """Basic service health and metrics endpoint."""
    return {
        "status": "healthy",
        "version": "1.0.0",
        "timestamp": datetime.utcnow(),
    }

@app.get("/health", response_model=HealthResponse, tags=["health"])
def health_check():
    """System health check endpoint."""
    return {
        "status": "ok",
        "version": "1.0.0",
        "database": "sqlite" if settings.USE_SQLITE else "postgres",
        "timestamp": datetime.utcnow(),
    }

@app.get("/seed-demo", tags=["demo"])
@app.post("/seed-demo", tags=["demo"])
def seed_demo():
    """Seed or reset the database with full prototype demo data."""
    try:
        from seed_db import reset_demo_data
        reset_demo_data()
        return {
            "status": "success",
            "message": "Demo data populated successfully!",
            "timestamp": datetime.utcnow()
        }
    except Exception as e:
        return {
            "status": "error",
            "message": str(e)
        }

# Include routers (mount under /api/v1 and root for frontend compatibility)
for pfx in [settings.API_V1_STR, ""]:
    app.include_router(ingestion.router, prefix=pfx)
    app.include_router(complaints.router, prefix=pfx)
    app.include_router(analysis.router, prefix=pfx)
    app.include_router(execution.router, prefix=pfx)
    app.include_router(outcomes.router, prefix=pfx)

uploads_dir = Path(__file__).resolve().parents[1] / "uploads"
uploads_dir.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(uploads_dir)), name="uploads")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
