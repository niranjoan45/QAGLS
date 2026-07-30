from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Dict, Any
from datetime import datetime
from enum import Enum

# --- ENUMS ---
class UserRole(str, Enum):
    ADMIN = "Admin"
    FLEET_MANAGER = "Fleet Manager"
    OPERATIONS_MANAGER = "Operations Manager"
    DRIVER = "Driver"
    EXECUTIVE = "Executive"

class OrderStatus(str, Enum):
    PENDING = "Pending"
    ASSIGNED = "Assigned"
    IN_TRANSIT = "In Transit"
    DELIVERED = "Delivered"
    CANCELLED = "Cancelled"

class OrderPriority(str, Enum):
    LOW = "Low"
    MEDIUM = "Medium"
    HIGH = "High"
    EMERGENCY = "Emergency"  # Used during disaster mode

class VehicleStatus(str, Enum):
    IDLE = "Idle"
    EN_ROUTE = "En Route"
    CHARGING = "Charging"
    MAINTENANCE = "Maintenance"
    BREAKDOWN = "Breakdown"

class IncidentSeverity(str, Enum):
    LOW = "Low"
    MEDIUM = "Medium"
    HIGH = "High"
    CRITICAL = "Critical"

class IncidentStatus(str, Enum):
    DETECTED = "Detected"
    NEGOTIATING = "Negotiating"
    OPTIMIZING = "Optimizing"
    REASSIGNING = "Reassigning"
    RECOVERED = "Recovered"

# --- LOCATION SCHEMA ---
class Location(BaseModel):
    latitude: float
    longitude: float
    address: Optional[str] = None

# --- USER SCHEMAS ---
class UserBase(BaseModel):
    name: str
    email: EmailStr
    role: UserRole

class UserCreate(UserBase):
    password: str

class UserResponse(UserBase):
    id: str = Field(alias="_id")
    createdAt: datetime

    class Config:
        populate_by_name = True
        json_encoders = {datetime: lambda v: v.isoformat()}

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    role: str
    name: str

class TokenData(BaseModel):
    email: Optional[str] = None
    role: Optional[str] = None

# --- ORDER SCHEMAS ---
class PackageDetails(BaseModel):
    weight: float  # kg
    width: float   # cm
    height: float  # cm
    length: float  # cm

class OrderCreate(BaseModel):
    customerName: str
    customerLocation: Location
    packageDetails: PackageDetails
    priority: OrderPriority = OrderPriority.MEDIUM
    status: OrderStatus = OrderStatus.PENDING

class OrderResponse(OrderCreate):
    id: str = Field(alias="_id")
    orderId: str
    assignedVehicle: Optional[str] = None
    predictedETA: Optional[float] = None  # in minutes
    createdAt: datetime

    class Config:
        populate_by_name = True

# --- VEHICLE SCHEMAS ---
class VehicleIoTSensors(BaseModel):
    engineTemperature: float = 75.0
    vibrationLevel: float = 0.05
    batteryHealth: float = 98.0  # percentage
    coolantLevel: float = 90.0
    brakeWear: float = 5.0

class VehicleCreate(BaseModel):
    vehicleId: str
    driverName: str
    capacity: float  # max weight capacity in kg
    currentLoad: float = 0.0
    batteryLevel: float = 100.0  # 0 to 100
    fuelLevel: Optional[float] = 100.0  # Optional (for hybrids/classics)
    healthScore: float = 100.0  # overall health rating
    status: VehicleStatus = VehicleStatus.IDLE
    location: Location
    assignedOrders: List[str] = []
    isEV: bool = True
    remainingRangeKm: float = 300.0

class VehicleResponse(VehicleCreate):
    id: str = Field(alias="_id")
    sensors: VehicleIoTSensors = Field(default_factory=VehicleIoTSensors)
    lastUpdated: datetime

    class Config:
        populate_by_name = True

# --- WAREHOUSE SCHEMAS ---
class WarehouseCreate(BaseModel):
    warehouseId: str
    name: str
    location: Location
    inventoryLevel: float  # percentage

class WarehouseResponse(WarehouseCreate):
    id: str = Field(alias="_id")
    status: str = "Active"

    class Config:
        populate_by_name = True

# --- OPTIMIZATION SCHEMAS ---
class OptimizationRunCreate(BaseModel):
    algorithm: str  # Classical OR-Tools or Quantum QAOA
    distance: float  # total distance in km
    fuel: float  # liters
    carbon: float  # kg of CO2
    executionTime: float  # in ms
    improvement: float  # % improvement over previous state
    routeSequence: Dict[str, List[str]] = {}  # vehicleId -> list of orderIds

class OptimizationRunResponse(OptimizationRunCreate):
    id: str = Field(alias="_id")
    runId: str
    createdAt: datetime
    quantumTraining: Optional[Dict[str, Any]] = None
    adaptiveDecision: Optional[Dict[str, Any]] = None
    triggerEvent: Optional[Dict[str, Any]] = None

    class Config:
        populate_by_name = True

# --- INCIDENT SCHEMAS ---
class IncidentCreate(BaseModel):
    incidentType: str  # "Truck Breakdown", "Driver Unavailable", "Road Closure", "Warehouse Failure"
    vehicleId: Optional[str] = None
    warehouseId: Optional[str] = None
    location: Location
    severity: IncidentSeverity
    status: IncidentStatus = IncidentStatus.DETECTED
    recoveryActions: List[str] = []

class IncidentResponse(IncidentCreate):
    id: str = Field(alias="_id")
    createdAt: datetime
    delayAvoidedMinutes: float = 0.0
    ordersReassigned: List[str] = []

    class Config:
        populate_by_name = True

# --- PREDICTION SCHEMAS ---
class PredictionRequest(BaseModel):
    origin: Location
    destination: Location
    vehicleId: Optional[str] = None
    departureTime: datetime = Field(default_factory=datetime.utcnow)

class PredictionResponse(BaseModel):
    trafficRisk: float  # 0.0 to 1.0
    weatherRisk: float  # 0.0 to 1.0
    etaPrediction: float  # minutes
    failureProbability: float  # 0.0 to 1.0

# --- SUSTAINABILITY SCHEMAS ---
class SustainabilityResponse(BaseModel):
    totalFuel: float  # liters
    totalCarbon: float  # kg of CO2
    carbonSaved: float  # kg of CO2 saved
    treesEquivalent: int  # equivalent trees planted
    sustainabilityScore: float  # 0 to 100
    evUtilizationRate: float  # % of orders delivered by EV
