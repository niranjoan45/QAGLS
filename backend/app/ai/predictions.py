import numpy as np
import logging
from datetime import datetime
from typing import Tuple

logger = logging.getLogger("qagls.ai")

# Fallback imports in case scikit-learn is missing, although it should be installed
try:
    from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
    from sklearn.linear_model import LinearRegression
    HAS_SKLEARN = True
except ImportError:
    HAS_SKLEARN = False
    logger.warning("Scikit-learn not available. Falling back to rule-based AI simulation.")

class AIService:
    def __init__(self):
        self.traffic_model = None
        self.eta_model = None
        self.failure_model = None
        self.bottleneck_model = None
        self.initialize_models()

    def initialize_models(self):
        if not HAS_SKLEARN:
            return
            
        try:
            logger.info("Initializing and training placeholder machine learning models...")
            
            # 1. Traffic Prediction Model (Random Forest Classifier)
            # Features: hour_of_day, weather_risk, is_weekend, distance_to_city_center
            # Target: 0 (Low), 1 (Medium), 2 (High traffic)
            X_traffic = np.random.rand(1000, 4)
            X_traffic[:, 0] = X_traffic[:, 0] * 24  # hour
            X_traffic[:, 1] = X_traffic[:, 1]       # weather
            X_traffic[:, 2] = np.random.randint(0, 2, 1000) # weekend
            X_traffic[:, 3] = X_traffic[:, 3] * 15  # distance
            
            # Simple rule to generate target
            y_traffic = np.zeros(1000)
            for i in range(1000):
                score = (X_traffic[i, 0] in [8, 9, 17, 18]) * 1.5 + X_traffic[i, 1] * 0.8 + (X_traffic[i, 3] < 5) * 1.2
                if score > 2.2:
                    y_traffic[i] = 2
                elif score > 1.0:
                    y_traffic[i] = 1
                    
            self.traffic_model = RandomForestClassifier(n_estimators=10)
            self.traffic_model.fit(X_traffic, y_traffic)

            # 2. ETA Prediction Model (Linear Regression)
            # Features: distance (km), average_speed (km/h), traffic_delay_factor (0-2), battery_charge (0-1)
            # Target: actual_duration (minutes)
            X_eta = np.random.rand(1000, 4)
            X_eta[:, 0] = X_eta[:, 0] * 50 + 5       # distance 5-55km
            X_eta[:, 1] = X_eta[:, 1] * 40 + 30      # speed 30-70kmh
            X_eta[:, 2] = X_eta[:, 2] * 2            # traffic factor
            X_eta[:, 3] = X_eta[:, 3]                # battery
            
            y_eta = (X_eta[:, 0] / X_eta[:, 1] * 60) * (1.0 + 0.2 * X_eta[:, 2]) + (X_eta[:, 3] < 0.2) * 10
            
            self.eta_model = RandomForestRegressor(n_estimators=10)
            self.eta_model.fit(X_eta, y_eta)

            # 3. Vehicle Failure Probability (Random Forest Classifier)
            # Features: health_score, coolant_level, engine_temp, brake_wear
            # Target: 0 (No Failure), 1 (Failure/Warning)
            X_fail = np.random.rand(1000, 4)
            X_fail[:, 0] = X_fail[:, 0] * 50 + 50     # health 50-100
            X_fail[:, 1] = X_fail[:, 1] * 50 + 50     # coolant 50-100
            X_fail[:, 2] = X_fail[:, 2] * 50 + 60     # temp 60-110 C
            X_fail[:, 3] = X_fail[:, 3] * 50          # brake wear 0-50%
            
            y_fail = np.zeros(1000)
            for i in range(1000):
                score = (100 - X_fail[i, 0]) * 0.4 + (100 - X_fail[i, 1]) * 0.2 + (X_fail[i, 2] > 95) * 2.0 + (X_fail[i, 3] > 40) * 1.0
                if score > 20.0:
                    y_fail[i] = 1
                    
            self.failure_model = RandomForestClassifier(n_estimators=10)
            self.failure_model.fit(X_fail, y_fail)
            
            logger.info("Machine learning models trained successfully!")
        except Exception as e:
            logger.error(f"Error training ML models: {e}. Reverting to rule-based heuristics.")
            self.traffic_model = None

    def predict_traffic(self, hour: int, weather_risk: float, is_weekend: bool, distance_to_center: float) -> Tuple[float, float]:
        """Returns traffic risk score (0 to 1) and traffic speed multiplier"""
        if HAS_SKLEARN and self.traffic_model:
            try:
                features = np.array([[hour, weather_risk, int(is_weekend), distance_to_center]])
                pred_class = self.traffic_model.predict(features)[0]
                probs = self.traffic_model.predict_proba(features)[0]
                # High traffic probability + Medium traffic probability
                risk = float(probs[2] * 1.0 + probs[1] * 0.5)
                multiplier = 1.0 + risk * 0.6  # slows speed by up to 60%
                return risk, multiplier
            except Exception:
                pass
                
        # Heuristics Fallback
        is_rush_hour = hour in [8, 9, 17, 18, 19]
        base_risk = 0.7 if is_rush_hour else 0.2
        if distance_to_center < 5:
            base_risk += 0.2
        risk = min(max(base_risk + weather_risk * 0.2, 0.0), 1.0)
        multiplier = 1.0 + risk * 0.5
        return risk, multiplier

    def predict_eta(self, distance_km: float, speed_kmh: float, traffic_risk: float, weather_risk: float, battery_level: float) -> float:
        """Predicts delivery completion time in minutes"""
        # Feature vector: distance (km), average_speed (km/h), traffic_delay_factor (0-2), battery_charge (0-1)
        traffic_delay = traffic_risk * 2.0
        battery_charge = battery_level / 100.0
        
        if HAS_SKLEARN and self.eta_model:
            try:
                features = np.array([[distance_km, speed_kmh, traffic_delay, battery_charge]])
                eta = float(self.eta_model.predict(features)[0])
                return max(eta, 2.0)
            except Exception:
                pass
                
        # Heuristics Fallback
        effective_speed = speed_kmh / (1.0 + traffic_risk * 0.5 + weather_risk * 0.3)
        base_time = (distance_km / max(effective_speed, 10.0)) * 60.0
        # If battery is low, add charging delay overhead
        battery_overhead = 25.0 if battery_level < 20.0 else 0.0
        return round(base_time + battery_overhead, 2)

    def predict_failure_probability(self, health_score: float, battery_health: float, brake_wear: float, engine_temp: float) -> float:
        """Predicts probability of vehicle breakdown (0.0 to 1.0)"""
        if HAS_SKLEARN and self.failure_model:
            try:
                features = np.array([[health_score, battery_health, engine_temp, brake_wear]])
                probs = self.failure_model.predict_proba(features)[0]
                return float(probs[1])
            except Exception:
                pass
                
        # Heuristics Fallback
        score = (100 - health_score) * 0.01
        score += (100 - battery_health) * 0.005
        if engine_temp > 95:
            score += 0.4
        if brake_wear > 40:
            score += 0.2
        return min(max(score, 0.01), 0.99)

    def predict_warehouse_bottleneck(self, inventory_level: float) -> float:
        """Predicts the likelihood of a warehouse processing bottleneck (0 to 1)"""
        # Bottleneck rises heavily if inventory is > 85% (cluttered) or < 10% (understocked)
        if inventory_level > 85.0:
            return min(0.3 + (inventory_level - 85.0) * 0.04, 0.95)
        elif inventory_level < 15.0:
            return min(0.1 + (15.0 - inventory_level) * 0.02, 0.7)
        return 0.05

ai_service = AIService()
