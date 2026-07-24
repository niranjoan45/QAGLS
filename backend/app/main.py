import logging
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from datetime import datetime
import json

from app.config.config import settings
from app.database.mongodb import db_manager, get_db
from app.utils.security import get_password_hash
from app.utils.websocket_manager import manager

# Import routers
from app.routers import auth, orders, vehicles, optimize, simulation, ai, sustainability
from app.services.dynamic_qubo_service import dynamic_qubo_service

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("qagls.main")

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Backend API for Quantum Autonomous Green Logistics System",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For demo / hackathon purposes
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount endpoints
app.include_router(auth.router, prefix=settings.API_V1_STR)
app.include_router(orders.router, prefix=settings.API_V1_STR)
app.include_router(vehicles.router, prefix=settings.API_V1_STR)
app.include_router(optimize.router, prefix=settings.API_V1_STR)
app.include_router(simulation.router, prefix=settings.API_V1_STR)
app.include_router(ai.router, prefix=settings.API_V1_STR)
app.include_router(sustainability.router, prefix=settings.API_V1_STR)

# Warehouses endpoint
from fastapi import APIRouter as _APIRouter
_wh_router = _APIRouter(prefix="/api/v1/warehouses", tags=["Warehouses"])

@_wh_router.get("/")
async def list_warehouses():
    db = get_db()
    cursor = db["warehouses"].find({})
    return await cursor.to_list(100)

app.include_router(_wh_router)

# Seeding function
async def seed_database():
    db = get_db()
    
    # 1. Seed default settings
    await db["settings"].update_one(
        {"key": "disaster_mode"},
        {"$set": {"value": False}},
        upsert=True
    )
    
    # 2. Seed Users
    users_count = await db["users"].count_documents({})
    if users_count == 0:
        logger.info("Seeding default users...")
        default_users = [
            {
                "_id": "admin@qagls.com",
                "email": "admin@qagls.com",
                "name": "Super Admin",
                "role": "Admin",
                "password": get_password_hash("admin123"),
                "createdAt": datetime.utcnow()
            },
            {
                "_id": "fleet@qagls.com",
                "email": "fleet@qagls.com",
                "name": "Fleet Manager",
                "role": "Fleet Manager",
                "password": get_password_hash("fleet123"),
                "createdAt": datetime.utcnow()
            },
            {
                "_id": "ops@qagls.com",
                "email": "ops@qagls.com",
                "name": "Ops Manager",
                "role": "Operations Manager",
                "password": get_password_hash("ops123"),
                "createdAt": datetime.utcnow()
            },
            {
                "_id": "executive@qagls.com",
                "email": "executive@qagls.com",
                "name": "Executive Officer",
                "role": "Executive",
                "password": get_password_hash("exec123"),
                "createdAt": datetime.utcnow()
            }
        ]
        await db["users"].insert_many(default_users)

    # 3. Seed Warehouses
    wh_count = await db["warehouses"].count_documents({})
    if wh_count == 0:
        logger.info("Seeding default warehouses...")
        default_wh = [
            {
                "_id": "WH-01",
                "warehouseId": "WH-01",
                "name": "Chennai Central Hub",
                "location": {"latitude": 13.0827, "longitude": 80.2707, "address": "Chennai Central Depot, Tamil Nadu"},
                "inventoryLevel": 64.5,
                "status": "Active"
            },
            {
                "_id": "WH-02",
                "warehouseId": "WH-02",
                "name": "Coimbatore Regional Terminal",
                "location": {"latitude": 11.0168, "longitude": 76.9558, "address": "Coimbatore Industrial Hub, Tamil Nadu"},
                "inventoryLevel": 88.2,
                "status": "Active"
            }
        ]
        await db["warehouses"].insert_many(default_wh)

    # 4. Seed Vehicles
    v_count = await db["vehicles"].count_documents({})
    if v_count == 0:
        logger.info("Seeding default fleet vehicles...")
        default_v = [
            {
                "_id": "EV-01",
                "vehicleId": "EV-01",
                "driverName": "Alice Vance",
                "capacity": 300.0,
                "currentLoad": 0.0,
                "batteryLevel": 88.0,
                "healthScore": 97.0,
                "status": "Idle",
                "location": {"latitude": 13.0827, "longitude": 80.2707, "address": "Chennai, Tamil Nadu"},
                "assignedOrders": [],
                "isEV": True,
                "remainingRangeKm": 281.0,
                "sensors": {"engineTemperature": 63.0, "vibrationLevel": 0.014, "batteryHealth": 97.5, "coolantLevel": 95.0, "brakeWear": 4.0},
                "lastUpdated": datetime.utcnow()
            },
            {
                "_id": "EV-02",
                "vehicleId": "EV-02",
                "driverName": "Bob Miller",
                "capacity": 400.0,
                "currentLoad": 0.0,
                "batteryLevel": 91.0,
                "healthScore": 95.0,
                "status": "Idle",
                "location": {"latitude": 11.0168, "longitude": 76.9558, "address": "Coimbatore, Tamil Nadu"},
                "assignedOrders": [],
                "isEV": True,
                "remainingRangeKm": 291.0,
                "sensors": {"engineTemperature": 66.0, "vibrationLevel": 0.020, "batteryHealth": 96.5, "coolantLevel": 93.0, "brakeWear": 7.0},
                "lastUpdated": datetime.utcnow()
            },
            {
                "_id": "TRUCK-01",
                "vehicleId": "TRUCK-01",
                "driverName": "Charlie Day",
                "capacity": 800.0,
                "currentLoad": 0.0,
                "batteryLevel": 100.0,
                "fuelLevel": 90.0,
                "healthScore": 85.0,
                "status": "Idle",
                "location": {"latitude": 9.9252, "longitude": 78.1198, "address": "Madurai, Tamil Nadu"},
                "assignedOrders": [],
                "isEV": False,
                "remainingRangeKm": 450.0,
                "sensors": {"engineTemperature": 84.0, "vibrationLevel": 0.060, "batteryHealth": 91.0, "coolantLevel": 80.0, "brakeWear": 20.0},
                "lastUpdated": datetime.utcnow()
            },
            {
                "_id": "TRUCK-02",
                "vehicleId": "TRUCK-02",
                "driverName": "Diana Ross",
                "capacity": 1000.0,
                "currentLoad": 0.0,
                "batteryLevel": 100.0,
                "fuelLevel": 78.0,
                "healthScore": 80.0,
                "status": "Idle",
                "location": {"latitude": 10.7905, "longitude": 78.7047, "address": "Trichy, Tamil Nadu"},
                "assignedOrders": [],
                "isEV": False,
                "remainingRangeKm": 390.0,
                "sensors": {"engineTemperature": 88.0, "vibrationLevel": 0.072, "batteryHealth": 89.0, "coolantLevel": 76.0, "brakeWear": 28.0},
                "lastUpdated": datetime.utcnow()
            },
        ]
        await db["vehicles"].insert_many(default_v)

    # 5. Seed Orders
    orders_count = await db["orders"].count_documents({})
    if orders_count == 0:
        logger.info("Seeding default orders...")
        default_orders = [
            {
                "_id": "ORD-1001",
                "orderId": "ORD-1001",
                "customerName": "Salem Government Hospital",
                "customerLocation": {"latitude": 11.6643, "longitude": 78.1460, "address": "Salem, Tamil Nadu"},
                "packageDetails": {"weight": 35.0, "width": 45, "height": 30, "length": 40},
                "priority": "High",
                "status": "Pending",
                "assignedVehicle": None,
                "predictedETA": 24.0,
                "createdAt": datetime.utcnow()
            },
            {
                "_id": "ORD-1002",
                "orderId": "ORD-1002",
                "customerName": "Vellore Community Food Bank",
                "customerLocation": {"latitude": 12.9165, "longitude": 79.1325, "address": "Vellore, Tamil Nadu"},
                "packageDetails": {"weight": 220.0, "width": 100, "height": 80, "length": 100},
                "priority": "Medium",
                "status": "Pending",
                "assignedVehicle": None,
                "predictedETA": 16.0,
                "createdAt": datetime.utcnow()
            },
            {
                "_id": "ORD-1003",
                "orderId": "ORD-1003",
                "customerName": "Tirunelveli Biotech Labs",
                "customerLocation": {"latitude": 8.7139, "longitude": 77.7567, "address": "Tirunelveli, Tamil Nadu"},
                "packageDetails": {"weight": 5.4, "width": 15, "height": 10, "length": 15},
                "priority": "High",
                "status": "Pending",
                "assignedVehicle": None,
                "predictedETA": 22.0,
                "createdAt": datetime.utcnow()
            },
            {
                "_id": "ORD-1004",
                "orderId": "ORD-1004",
                "customerName": "Trichy District Grocers",
                "customerLocation": {"latitude": 10.7905, "longitude": 78.7047, "address": "Tiruchirappalli, Tamil Nadu"},
                "packageDetails": {"weight": 140.0, "width": 80, "height": 60, "length": 80},
                "priority": "Medium",
                "status": "Pending",
                "assignedVehicle": None,
                "predictedETA": 32.0,
                "createdAt": datetime.utcnow()
            },
        ]
        await db["orders"].insert_many(default_orders)

@app.on_event("startup")
async def startup_event():
    await db_manager.connect()
    await seed_database()
    dynamic_qubo_service.start_monitor()

@app.on_event("shutdown")
async def shutdown_event():
    dynamic_qubo_service.stop_monitor()
    await db_manager.disconnect()

# WebSocket Route
@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            # Maintain connection and listen for simple keep-alives or incoming messages
            data = await websocket.receive_text()
            # If clients send messages, we can echo or log them
            logger.info(f"WS received: {data}")
    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception as e:
        logger.error(f"WS error: {e}")
        manager.disconnect(websocket)
