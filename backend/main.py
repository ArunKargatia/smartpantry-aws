from fastapi import Depends, HTTPException
from sqlalchemy import text
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError

from database import get_db
from fastapi import FastAPI
from routers.pantry import router as pantry_router

app = FastAPI(
    title="SmartPantry API",
    description="Grocery and pantry inventory management API",
    version="1.0.0"
)

app.include_router(pantry_router)


@app.get("/")
def root():
    return {"message": "Welcome to SmartPantry API"}


@app.get("/health")
def health_check():
    return {"status": "healthy"}


@app.get("/health/db")
def database_health(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1"))

        return {
            "status": "healthy",
            "database": "connected"
        }

    except SQLAlchemyError:
        raise HTTPException(
            status_code=503,
            detail="Database unavailable"
        )
