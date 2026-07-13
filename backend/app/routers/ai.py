from fastapi import APIRouter, Depends, HTTPException
from app.models.models import PredictionResponse, PredictionRequest, Location
from app.routers.auth import get_current_user
from app.ai.predictions import ai_service
from app.optimization.classical_cvrp import calculate_distance
from app.database.mongodb import get_db

router = APIRouter(prefix="/predict", tags=["AI Predictive Analysis"])

@router.post("/traffic")
async def predict_traffic(origin: Location, destination: Location, current_user: dict = Depends(get_current_user)) -> dict:
    dist = calculate_distance(origin.dict(), destination.dict())
    import datetime
    hour = datetime.datetime.utcnow().hour
    
    risk, speed_mult = ai_service.predict_traffic(hour, 0.1, False, dist)
    return {
        "distanceKm": round(dist, 2),
        "trafficRisk": round(risk, 2),
        "speedMultiplier": round(speed_mult, 2),
        "congestionLevel": "High" if risk > 0.7 else "Medium" if risk > 0.3 else "Low"
    }

@router.post("/eta")
async def predict_eta(req: PredictionRequest, current_user: dict = Depends(get_current_user)) -> dict:
    db = get_db()
    dist = calculate_distance(req.origin.dict(), req.destination.dict())
    
    battery_level = 100.0
    if req.vehicleId:
        vehicle = await db["vehicles"].find_one({"vehicleId": req.vehicleId})
        if vehicle:
            battery_level = vehicle.get("batteryLevel", 100.0)

    hour = req.departureTime.hour
    traffic_risk, _ = ai_service.predict_traffic(hour, 0.15, False, dist)
    weather_risk = 0.1  # default mock
    
    predicted_duration = ai_service.predict_eta(dist, 50.0, traffic_risk, weather_risk, battery_level)
    
    return {
        "distanceKm": round(dist, 2),
        "predictedEtaMinutes": round(predicted_duration, 1),
        "trafficRiskFactor": round(traffic_risk, 2),
        "weatherRiskFactor": weather_risk
    }

@router.post("/failure")
async def predict_failure(vehicle_id: str, current_user: dict = Depends(get_current_user)) -> dict:
    db = get_db()
    vehicle = await db["vehicles"].find_one({"vehicleId": vehicle_id})
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found.")
        
    sensors = vehicle.get("sensors", {})
    health = vehicle.get("healthScore", 100.0)
    
    prob = ai_service.predict_failure_probability(
        health, 
        sensors.get("batteryHealth", 98.0), 
        sensors.get("brakeWear", 5.0), 
        sensors.get("engineTemperature", 75.0)
    )
    
    return {
        "vehicleId": vehicle_id,
        "failureProbability": round(prob, 3),
        "criticalWarning": prob > 0.40,
        "recommendedAction": "Immediate Service Required" if prob > 0.40 else "Routine Inspection" if prob > 0.15 else "None"
    }


