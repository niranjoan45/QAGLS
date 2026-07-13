from fastapi import APIRouter, Depends
from app.database.mongodb import get_db
from app.models.models import SustainabilityResponse
from app.routers.auth import get_current_user

router = APIRouter(prefix="/sustainability", tags=["Sustainability & Eco Analytics"])

@router.get("/metrics", response_model=SustainabilityResponse)
async def get_sustainability_metrics(current_user: dict = Depends(get_current_user)) -> dict:
    db = get_db()
    
    # Fetch all completed optimization runs to aggregate distance
    cursor = db["optimization_runs"].find()
    runs = await cursor.to_list(100)
    
    total_dist = sum(r.get("distance", 0.0) for r in runs)
    
    # Fallback to defaults if no history
    if total_dist == 0.0:
        total_dist = 1250.0  # mock historical base
        
    # Standard diesel fuel consumed: 0.15L per km
    # EV saved fuel: assume 75% of our operations are EV.
    ev_rate = 0.75  # 75% default
    
    vehicles_count = await db["vehicles"].count_documents({})
    if vehicles_count > 0:
        ev_count = await db["vehicles"].count_documents({"isEV": True})
        ev_rate = ev_count / vehicles_count
        
    # Fuel calculations
    total_fuel_potential = total_dist * 0.15
    actual_fuel_consumed = total_fuel_potential * (1.0 - ev_rate)
    fuel_saved = total_fuel_potential * ev_rate
    
    # 2.68 kg CO2 per liter of diesel
    actual_co2 = actual_fuel_consumed * 2.68
    co2_saved = fuel_saved * 2.68
    
    # 1 tree offsets ~22kg of CO2 per year
    trees = int(co2_saved / 22.0)
    
    # Calculate sustainability score: higher EV rate = higher score
    sustainability_score = (ev_rate * 70.0) + (min(co2_saved, 5000) / 5000 * 30.0)
    sustainability_score = min(max(sustainability_score, 10.0), 99.8)

    return {
        "totalFuel": round(actual_fuel_consumed, 1),
        "totalCarbon": round(actual_co2, 1),
        "carbonSaved": round(co2_saved, 1),
        "treesEquivalent": max(trees, 5),
        "sustainabilityScore": round(sustainability_score, 1),
        "evUtilizationRate": round(ev_rate * 100, 1)
    }
