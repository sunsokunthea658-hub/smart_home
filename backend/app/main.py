from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config.database import Base, engine
from app.models.device import Device
from app.models.room import Room
from app.routes import devices, rooms

# Create database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="SmartHome API",
    description="Backend API for SmartHome IoT System",
    version="1.0.0"
)

# Allow React frontend to connect
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

# Register routes
app.include_router(devices.router)
app.include_router(rooms.router)


@app.get("/")
def home():
    return {
        "message": "Welcome to SmartHome API"
    }