from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from typing import List, Dict, Any
from app.database.mongodb import get_db
from app.models.models import IncidentResponse, Location
from app.routers.auth import get_current_user, require_role, UserRole
from app.services.simulation_service import simulation_service
from app.utils.websocket_manager import manager

router = APIRouter(prefix="/simulation", tags=["Simulation & Healing Control"])

# Run simulations as background tasks so they don't block the HTTP request
async def run_breakdown_task(vehicle_id: str):
    await simulation_service.inject_vehicle_breakdown(vehicle_id)

async def run_road_closure_task(location: Location):
    await simulation_service.inject_road_closure(location)

async def run_demand_surge_task():
    await simulation_service.inject_demand_surge()

@router.post("/simulate/breakdown")
async def simulate_breakdown(
    vehicle_id: str, 
    background_tasks: BackgroundTasks,
    current_user: dict = Depends(require_role([UserRole.ADMIN, UserRole.FLEET_MANAGER, UserRole.OPERATIONS_MANAGER]))
) -> dict:
    background_tasks.add_task(run_breakdown_task, vehicle_id)
    return {"status": "success", "message": f"Simulation initiated. Vehicle breakdown injected for {vehicle_id}."}

@router.post("/simulate/road-closure")
async def simulate_road_closure(
    location: Location, 
    background_tasks: BackgroundTasks,
    current_user: dict = Depends(require_role([UserRole.ADMIN, UserRole.OPERATIONS_MANAGER]))
) -> dict:
    background_tasks.add_task(run_road_closure_task, location)
    return {"status": "success", "message": "Simulation initiated. Road closure boundary injected."}

@router.post("/simulate/demand-surge")
async def simulate_demand_surge(
    background_tasks: BackgroundTasks,
    current_user: dict = Depends(require_role([UserRole.ADMIN, UserRole.OPERATIONS_MANAGER, UserRole.FLEET_MANAGER]))
) -> dict:
    background_tasks.add_task(run_demand_surge_task)
    return {"status": "success", "message": "Simulation initiated. Regional demand surge injected."}

@router.post("/disaster-mode")
async def toggle_disaster_mode(
    active: bool, 
    disaster_type: str = "Flood",
    current_user: dict = Depends(require_role([UserRole.ADMIN, UserRole.OPERATIONS_MANAGER]))
) -> dict:
    db = get_db()
    
    # Save settings key
    await db["settings"].update_one(
        {"key": "disaster_mode"},
        {"$set": {"value": active}},
        upsert=True
    )
    
    if active:
        # 1. Update all pending/assigned orders containing "medicine", "medical", "food", or "emergency" to EMERGENCY priority
        await db["orders"].update_many(
            {
                "status": {"$in": ["Pending", "Assigned"]},
                "$or": [
                    {"customerName": {"$regex": "med|food|hospital|care", "$options": "i"}},
                    {"priority": "High"}
                ]
            },
            {"$set": {"priority": "Emergency"}}
        )
        
        # 2. Mark coordinates of disaster zone (center near active warehouse)
        primary_wh = await db["warehouses"].find_one({"warehouseId": "WH-01"})
        wh_lat = primary_wh["location"]["latitude"] if primary_wh else 13.0827
        wh_lng = primary_wh["location"]["longitude"] if primary_wh else 80.2707
        
        disaster_zone = {"latitude": wh_lat + 0.01, "longitude": wh_lng + 0.01, "radiusKm": 1.5}
        
        await manager.broadcast({
            "type": "DISASTER_MODE",
            "active": True,
            "disasterType": disaster_type,
            "zone": disaster_zone,
            "log": f"⚠️ [DISASTER] Global Emergency Mode ENABLED: {disaster_type.upper()} Alert! Prioritizing medical supplies and food deliveries. Recalculating routes to bypass hazard corridor."
        })
    else:
        # Revert emergency orders to standard priorities
        await db["orders"].update_many(
            {"priority": "Emergency"},
            {"$set": {"priority": "Medium"}}
        )
        
        await manager.broadcast({
            "type": "DISASTER_MODE",
            "active": False,
            "log": "✅ [DISASTER] Global Emergency Mode DISABLED. Standard operational procedures restored."
        })
        
    return {"status": "success", "disasterModeActive": active}

@router.get("/incidents")
async def list_incidents(current_user: dict = Depends(get_current_user)) -> list:
    db = get_db()
    cursor = db["incidents"].find().sort("createdAt", -1)
    raw = await cursor.to_list(100)
    # Normalize: ensure every doc has required fields
    result = []
    for inc in raw:
        inc.setdefault("ordersReassigned", [])
        inc.setdefault("delayAvoidedMinutes", 0.0)
        inc.setdefault("severity", "High")
        inc.setdefault("status", "Recovered")
        inc.setdefault("recoveryActions", [])
        inc.setdefault("location", {"latitude": 13.0827, "longitude": 80.2707})
        # Ensure incidentId exists
        if "incidentId" not in inc:
            inc["incidentId"] = str(inc.get("_id", "INC-unknown"))
        result.append(inc)
    return result

@router.post("/reseed")
async def reseed_coordinates(
    lat: float, 
    lng: float, 
    current_user: dict = Depends(get_current_user)
) -> dict:
    import random
    from datetime import datetime
    db = get_db()
    
    # 1. Clear existing database collections
    await db["warehouses"].delete_many({})
    await db["vehicles"].delete_many({})
    await db["orders"].delete_many({})
    await db["incidents"].delete_many({})
    await db["optimization_runs"].delete_many({})
    
    # 2. Seed Warehouses around new coordinates
    new_wh = [
        {
            "_id": "WH-01",
            "warehouseId": "WH-01",
            "name": "Local Hub Alpha",
            "location": {"latitude": lat, "longitude": lng, "address": "Primary Local Depot"},
            "inventoryLevel": 68.4,
            "status": "Active"
        },
        {
            "_id": "WH-02",
            "warehouseId": "WH-02",
            "name": "Sub-Hub Beta",
            "location": {"latitude": lat + 0.03, "longitude": lng + 0.03, "address": "East Boundary Depot"},
            "inventoryLevel": 52.1,
            "status": "Active"
        }
    ]
    for wh in new_wh:
        await db["warehouses"].replace_one({"_id": wh["_id"]}, wh, upsert=True)
    
    # 3. Seed Vehicles within 5-10km radius of user
    drivers = ["Alice Vance", "Bob Miller", "Charlie Day", "Diana Ross", "Ethan Hunt"]
    new_vehicles = []
    for idx, name in enumerate(drivers):
        vid = f"EV-0{idx+1}" if idx < 4 else "TRUCK-05"
        is_ev = idx < 4
        # Add random coordinate jitter
        v_lat = lat + (random.random() - 0.5) * 0.05
        v_lng = lng + (random.random() - 0.5) * 0.05
        new_vehicles.append({
            "_id": vid,
            "vehicleId": vid,
            "driverName": name,
            "capacity": 300.0 if is_ev else 800.0,
            "currentLoad": 0.0,
            "batteryLevel": 90.0,
            "fuelLevel": 100.0,
            "healthScore": 100.0,
            "status": "Idle",
            "location": {"latitude": v_lat, "longitude": v_lng},
            "assignedOrders": [],
            "isEV": is_ev,
            "remainingRangeKm": 280.0 if is_ev else 450.0,
            "sensors": {"engineTemperature": 65.0, "vibrationLevel": 0.02, "batteryHealth": 98.0, "coolantLevel": 95.0, "brakeWear": 4.0},
            "lastUpdated": datetime.utcnow()
        })
    for v in new_vehicles:
        await db["vehicles"].replace_one({"_id": v["_id"]}, v, upsert=True)
    
    # 4. Seed Orders within 10-15km radius
    customers = [
        "Local Medical Supply",
        "Primary Care Clinic",
        "Regional Food Distribution",
        "BioLabs Vaccine Center",
        "Community Pharmacy Hub"
    ]
    new_orders = []
    for idx, cust in enumerate(customers):
        oid = f"ORD-100{idx+1}"
        o_lat = lat + (random.random() - 0.5) * 0.07
        o_lng = lng + (random.random() - 0.5) * 0.07
        new_orders.append({
            "_id": oid,
            "orderId": oid,
            "customerName": cust,
            "customerLocation": {"latitude": o_lat, "longitude": o_lng, "address": f"Delivery Pt {idx+1}"},
            "packageDetails": {"weight": 10.0 + random.random() * 40.0, "width": 30, "height": 30, "length": 30},
            "priority": "High" if idx in [1, 3] else "Medium",
            "status": "Pending",
            "assignedVehicle": None,
            "predictedETA": 15.0 + random.random() * 20.0,
            "createdAt": datetime.utcnow()
        })
    for o in new_orders:
        await db["orders"].replace_one({"_id": o["_id"]}, o, upsert=True)

    # 5. Broadcast dynamic reseed event
    await manager.broadcast({
        "type": "INCIDENT_UPDATE",
        "phase": "Recover",
        "log": f"🌐 [NETWORK] Operator geolocated. Reseeded node grid coordinates around Lat {lat:.4f}, Lng {lng:.4f}."
    })
    
    return {"status": "success", "message": "Logistics network successfully seeded around operator coordinates."}

