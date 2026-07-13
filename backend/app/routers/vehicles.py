from fastapi import APIRouter, Depends, HTTPException, status
from datetime import datetime
from typing import List, Optional
import random

from app.database.mongodb import get_db
from app.models.models import VehicleCreate, VehicleResponse, VehicleStatus
from app.routers.auth import get_current_user, require_role, UserRole

router = APIRouter(prefix="/vehicles", tags=["Fleet Management"])

@router.post("/", response_model=VehicleResponse, status_code=status.HTTP_201_CREATED)
async def create_vehicle(vehicle_in: VehicleCreate, current_user: dict = Depends(get_current_user)) -> dict:
    db = get_db()
    
    existing = await db["vehicles"].find_one({"vehicleId": vehicle_in.vehicleId})
    if existing:
        raise HTTPException(status_code=400, detail="Vehicle ID already registered.")
        
    sensors_dict = {
        "engineTemperature": 65.0 + random.random() * 15,
        "vibrationLevel": 0.02 + random.random() * 0.05,
        "batteryHealth": 95.0 + random.random() * 5,
        "coolantLevel": 85.0 + random.random() * 10,
        "brakeWear": random.random() * 15
    }
    
    # Calculate range: EV gets 3.2km per battery %, hybrid gets 5km per fuel %
    range_km = vehicle_in.batteryLevel * 3.2 if vehicle_in.isEV else (vehicle_in.fuelLevel or 100.0) * 5.0

    vehicle_dict = {
        "_id": vehicle_in.vehicleId,
        "vehicleId": vehicle_in.vehicleId,
        "driverName": vehicle_in.driverName,
        "capacity": vehicle_in.capacity,
        "currentLoad": vehicle_in.currentLoad,
        "batteryLevel": vehicle_in.batteryLevel,
        "fuelLevel": vehicle_in.fuelLevel,
        "healthScore": vehicle_in.healthScore,
        "status": vehicle_in.status.value,
        "location": vehicle_in.location.dict(),
        "assignedOrders": vehicle_in.assignedOrders,
        "isEV": vehicle_in.isEV,
        "remainingRangeKm": range_km,
        "sensors": sensors_dict,
        "lastUpdated": datetime.utcnow()
    }
    
    await db["vehicles"].insert_one(vehicle_dict)
    return vehicle_dict

@router.get("/", response_model=List[VehicleResponse])
async def list_vehicles(
    status: Optional[VehicleStatus] = None,
    current_user: dict = Depends(get_current_user)
) -> List[dict]:
    db = get_db()
    query = {}
    if status:
        query["status"] = status.value
        
    cursor = db["vehicles"].find(query)
    results = await cursor.to_list(100)
    return results

@router.get("/{vehicle_id}", response_model=VehicleResponse)
async def get_vehicle(vehicle_id: str, current_user: dict = Depends(get_current_user)) -> dict:
    db = get_db()
    vehicle = await db["vehicles"].find_one({"vehicleId": vehicle_id})
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found.")
    return vehicle

@router.get("/{vehicle_id}/sensors")
async def get_vehicle_sensors(vehicle_id: str, current_user: dict = Depends(get_current_user)) -> dict:
    db = get_db()
    vehicle = await db["vehicles"].find_one({"vehicleId": vehicle_id})
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found.")
        
    # Simulate dynamic sensor fluctuations for live graphs
    s = vehicle.get("sensors", {})
    fluctuated = {
        "engineTemperature": round(s.get("engineTemperature", 75.0) + (random.random() - 0.5) * 2, 1),
        "vibrationLevel": round(max(0.01, s.get("vibrationLevel", 0.05) + (random.random() - 0.5) * 0.01), 3),
        "batteryHealth": round(s.get("batteryHealth", 98.0), 1),
        "coolantLevel": round(max(0.0, s.get("coolantLevel", 90.0) + (random.random() - 0.5) * 0.2), 1),
        "brakeWear": round(s.get("brakeWear", 5.0) + random.random() * 0.005, 3)
    }
    
    # Save back updated values
    await db["vehicles"].update_one(
        {"vehicleId": vehicle_id},
        {"$set": {"sensors": fluctuated, "lastUpdated": datetime.utcnow()}}
    )
    
    return fluctuated

@router.post("/{vehicle_id}/maintenance")
async def trigger_maintenance(
    vehicle_id: str, 
    current_user: dict = Depends(require_role([UserRole.ADMIN, UserRole.FLEET_MANAGER]))
) -> dict:
    db = get_db()
    vehicle = await db["vehicles"].find_one({"vehicleId": vehicle_id})
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found.")
        
    # Restore health and status
    await db["vehicles"].update_one(
        {"vehicleId": vehicle_id},
        {"$set": {
            "status": "Idle",
            "healthScore": 100.0,
            "batteryLevel": 100.0,
            "sensors.engineTemperature": 68.0,
            "sensors.vibrationLevel": 0.01,
            "sensors.coolantLevel": 98.0
        }}
    )
    
    return {"status": "success", "message": f"Vehicle {vehicle_id} fully serviced. Diagnostics reset."}
