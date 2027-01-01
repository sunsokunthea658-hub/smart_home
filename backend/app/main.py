import logging
import os

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.exc import SQLAlchemyError

from app.config.database import Base, engine
from app.models.device import Device
from app.models.room import Room
from app.models.sensor import SensorReading
from app.models.user import User
from app.routes import devices, health, rooms, sensors, auth
from fastapi.middleware.cors import CORSMiddleware
from app.models.notification import Notification
from app.routes.notifications import router as notification_router

logger = logging.getLogger("uvicorn.error")

# MySQL error codes: unknown column, missing table
SCHEMA_ERRORS = {1054, 1146}

# Create missing database tables (this never changes existing tables)
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="SmartHome API",
    description="Backend API for SmartHome IoT System",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Allow React frontend to connect
cors_origins = os.getenv("CORS_ORIGINS", "http://localhost:5173")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        origin.strip() for origin in cors_origins.split(",") if origin.strip()
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


# Log the full database error, and send the client a short, clear message
@app.exception_handler(SQLAlchemyError)
def database_error(request: Request, error: SQLAlchemyError):
    logger.error(
        "Database error on %s %s", request.method, request.url.path,
        exc_info=error
    )

    args = getattr(getattr(error, "orig", None), "args", None)
    code = args[0] if args else None

    if code in SCHEMA_ERRORS:
        return JSONResponse(
            status_code=500,
            content={"detail": "Database tables do not match the code. See the server log."}
        )

    return JSONResponse(
        status_code=503,
        content={"detail": "Database error. See the server log."}
    )


# Register routes
app.include_router(devices.router)
app.include_router(rooms.router)
app.include_router(sensors.router)
app.include_router(health.router)
app.include_router(auth.router)
app.include_router(notification_router)


@app.get("/")
def home():
    return {
        "message": "Welcome to SmartHome API"
    }
