
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text

from app.config.database import get_db

router = APIRouter(
    prefix="/api",
    tags=["System"]
)

@router.get("/health")
def check_health(db: Session = Depends(get_db)):

    try:
        # Test MySQL connection
        db.execute(text("SELECT 1"))

        return {
            "status": "success",
            "message": "SmartHome API is running",
            "database": "Connected"
        }

    except Exception as error:
        raise HTTPException(
            status_code=503,
            detail={
                "message": "Database connection failed",
                "error": str(error)
            }
        )