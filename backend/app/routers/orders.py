from fastapi import APIRouter, Depends, HTTPException, Query, status
from datetime import datetime
from typing import List, Optional
import random

from app.database.mongodb import get_db
from app.models.models import OrderCreate, OrderResponse, OrderStatus, OrderPriority
from app.routers.auth import get_current_user, require_role, UserRole
from app.ai.predictions import ai_service
from app.optimization.classical_cvrp import calculate_distance

router = APIRouter(prefix="/orders", tags=["Order Management"])

@router.post("/", response_model=OrderResponse, status_code=status.HTTP_201_CREATED)
async def create_order(order_in: OrderCreate, current_user: dict = Depends(get_current_user)) -> dict:
    db = get_db()
    
    # Generate unique ID
    order_id = f"ORD-{random.randint(100000, 999999)}"
    
    # Calculate mock distance from a default warehouse (e.g. WH-01 coordinates)
    warehouse = await db["warehouses"].find_one({"status": "Active"})
    depot_loc = warehouse["location"] if warehouse else {"latitude": 37.7749, "longitude": -122.4194}
    
    dist = calculate_distance(depot_loc, order_in.customerLocation.dict())
    
    # Use AI service to predict initial ETA
    traffic_risk, _ = ai_service.predict_traffic(datetime.utcnow().hour, 0.1, False, dist)
    eta = ai_service.predict_eta(dist, 50.0, traffic_risk, 0.1, 100.0)

    order_dict = {
        "_id": order_id,
        "orderId": order_id,
        "customerName": order_in.customerName,
        "customerLocation": order_in.customerLocation.dict(),
        "packageDetails": order_in.packageDetails.dict(),
        "priority": order_in.priority.value,
        "status": order_in.status.value,
        "assignedVehicle": None,
        "predictedETA": eta,
        "createdAt": datetime.utcnow()
    }
    
    await db["orders"].insert_one(order_dict)
    return order_dict

@router.get("/", response_model=List[OrderResponse])
async def list_orders(
    status: Optional[OrderStatus] = None,
    priority: Optional[OrderPriority] = None,
    search: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
) -> List[dict]:
    db = get_db()
    query = {}
    
    if status:
        query["status"] = status.value
    if priority:
        query["priority"] = priority.value
    if search:
        query["$or"] = [
            {"customerName": {"$regex": search, "$options": "i"}},
            {"orderId": {"$regex": search, "$options": "i"}}
        ]
        
    cursor = db["orders"].find(query)
    # Sort by creation date descending
    results = await cursor.to_list(100)
    return results

@router.get("/{order_id}", response_model=OrderResponse)
async def get_order(order_id: str, current_user: dict = Depends(get_current_user)) -> dict:
    db = get_db()
    order = await db["orders"].find_one({"orderId": order_id})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found.")
    return order

@router.put("/{order_id}", response_model=OrderResponse)
async def update_order(
    order_id: str, 
    order_in: OrderCreate, 
    current_user: dict = Depends(require_role([UserRole.ADMIN, UserRole.FLEET_MANAGER, UserRole.OPERATIONS_MANAGER]))
) -> dict:
    db = get_db()
    order = await db["orders"].find_one({"orderId": order_id})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found.")
        
    update_data = order_in.dict()
    update_data["customerLocation"] = order_in.customerLocation.dict()
    update_data["packageDetails"] = order_in.packageDetails.dict()
    
    await db["orders"].update_one({"orderId": order_id}, {"$set": update_data})
    
    updated_order = await db["orders"].find_one({"orderId": order_id})
    return updated_order

@router.delete("/{order_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_order(
    order_id: str, 
    current_user: dict = Depends(require_role([UserRole.ADMIN, UserRole.OPERATIONS_MANAGER]))
):
    db = get_db()
    order = await db["orders"].find_one({"orderId": order_id})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found.")
        
    await db["orders"].delete_one({"orderId": order_id})
    return None

@router.get("/{order_id}/timeline")
async def get_order_timeline(order_id: str, current_user: dict = Depends(get_current_user)) -> List[dict]:
    db = get_db()
    order = await db["orders"].find_one({"orderId": order_id})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found.")
        
    # Generate timeline based on status
    timeline = []
    status_order = ["Pending", "Assigned", "In Transit", "Delivered"]
    curr_status = order["status"]
    
    time_offset = 0
    for idx, s in enumerate(status_order):
        # Determine if this step is completed
        completed = True
        if s == "Pending":
            timestamp = order["createdAt"]
        elif s == "Assigned" and curr_status in ["Assigned", "In Transit", "Delivered"]:
            timestamp = order["createdAt"] + timedelta(minutes=15)
        elif s == "In Transit" and curr_status in ["In Transit", "Delivered"]:
            timestamp = order["createdAt"] + timedelta(minutes=45)
        elif s == "Delivered" and curr_status == "Delivered":
            timestamp = order["createdAt"] + timedelta(minutes=90)
        else:
            completed = False
            timestamp = None
            
        timeline.append({
            "status": s,
            "completed": completed,
            "timestamp": timestamp,
            "details": f"Package {s.lower()} successfully."
        })
    return timeline
from datetime import timedelta
