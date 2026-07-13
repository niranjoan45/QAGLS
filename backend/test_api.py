import pytest
from fastapi.testclient import TestClient
from datetime import datetime

from app.main import app
from app.optimization.classical_cvrp import calculate_distance, ClassicalCVRPSolver
from app.optimization.quantum_qaoa import QuantumCVRPSolver
from app.ai.predictions import ai_service

client = TestClient(app)

def test_distance_calculation():
    # Coords of SF Downtown and Mission district
    loc1 = {"latitude": 37.7749, "longitude": -122.4194}
    loc2 = {"latitude": 37.7602, "longitude": -122.4842}
    
    dist = calculate_distance(loc1, loc2)
    # Check that distance is reasonable (roughly 6.0km to 8.0km)
    assert 5.0 < dist < 9.0

def test_ai_predictions():
    # Test traffic prediction
    risk, mult = ai_service.predict_traffic(hour=8, weather_risk=0.1, is_weekend=False, distance_to_center=2.0)
    assert 0.0 <= risk <= 1.0
    assert mult >= 1.0
    
    # Test eta prediction
    eta = ai_service.predict_eta(distance_km=10.0, speed_kmh=50.0, traffic_risk=risk, weather_risk=0.1, battery_level=90.0)
    assert eta > 5.0
    
    # Test failure probability prediction
    fail_prob = ai_service.predict_failure_probability(health_score=85, battery_health=95, brake_wear=15, engine_temp=85)
    assert 0.0 <= fail_prob <= 1.0

def test_classical_solver():
    warehouse = {
        "warehouseId": "WH-01",
        "location": {"latitude": 37.7749, "longitude": -122.4194}
    }
    vehicles = [
        {"vehicleId": "EV-01", "capacity": 100.0, "isEV": True},
        {"vehicleId": "TRUCK-02", "capacity": 200.0, "isEV": False}
    ]
    orders = [
        {"orderId": "ORD-01", "customerLocation": {"latitude": 37.7829, "longitude": -122.4211}, "packageDetails": {"weight": 10.0}, "priority": "Medium"},
        {"orderId": "ORD-02", "customerLocation": {"latitude": 37.7556, "longitude": -122.4047}, "packageDetails": {"weight": 15.0}, "priority": "High"}
    ]
    
    solver = ClassicalCVRPSolver(warehouse, vehicles, orders)
    res = solver.solve()
    
    assert "routeSequence" in res
    assert res["distance"] > 0
    # Both orders should be assigned since capacity is enough
    assigned_count = sum(len(oids) for oids in res["routeSequence"].values())
    assert assigned_count == 2

def test_quantum_solver():
    warehouse = {
        "warehouseId": "WH-01",
        "location": {"latitude": 37.7749, "longitude": -122.4194}
    }
    vehicles = [
        {"vehicleId": "EV-01", "capacity": 100.0, "isEV": True},
    ]
    orders = [
        {"orderId": "ORD-01", "customerLocation": {"latitude": 37.7829, "longitude": -122.4211}, "packageDetails": {"weight": 10.0}, "priority": "Medium"},
    ]
    
    solver = QuantumCVRPSolver(warehouse, vehicles, orders)
    res = solver.solve()
    
    assert "routeSequence" in res
    assert res["distance"] > 0
    assert "improvement" in res

def test_auth_endpoints_response():
    # Verify register payload validation
    res = client.post("/api/v1/auth/register", json={
        "name": "Test User",
        "email": "invalid_email_format",
        "role": "Driver",
        "password": "pass"
    })
    # Should fail validation (422 Unprocessable Entity)
    assert res.status_code == 422
