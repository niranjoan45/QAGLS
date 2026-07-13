import math
import logging
from typing import List, Dict, Any, Tuple

logger = logging.getLogger("qagls.optimization.classical")

def calculate_distance(loc1: Dict[str, float], loc2: Dict[str, float]) -> float:
    # Haversine formula to get actual distance in km between two GPS coordinates
    lat1, lon1 = loc1["latitude"], loc1["longitude"]
    lat2, lon2 = loc2["latitude"], loc2["longitude"]
    
    R = 6371.0 # Earth radius in km
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    
    a = math.sin(dlat / 2)**2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2)**2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c

class ClassicalCVRPSolver:
    def __init__(self, warehouse: Dict[str, Any], vehicles: List[Dict[str, Any]], orders: List[Dict[str, Any]], blocked_roads: List[Dict[str, float]] = None):
        self.warehouse = warehouse
        self.vehicles = vehicles
        self.orders = orders
        self.blocked_roads = blocked_roads or []

    def is_route_blocked(self, loc1: Dict[str, float], loc2: Dict[str, float]) -> bool:
        # Check if the path between loc1 and loc2 intersects any blocked road zones (within 1km)
        for block in self.blocked_roads:
            # Check midpoint
            midpoint = {
                "latitude": (loc1["latitude"] + loc2["latitude"]) / 2,
                "longitude": (loc1["longitude"] + loc2["longitude"]) / 2
            }
            if calculate_distance(midpoint, block) < 1.5:
                return True
        return False

    def solve(self) -> Dict[str, Any]:
        """
        Runs the Clarke-Wright Savings Heuristic for CVRP.
        Returns:
            - routeSequence: Dict[vehicleId, List[orderId]]
            - distance: float (total distance in km)
            - fuel: float (total fuel in liters, assumed 0.15L per km for standard, 0.0 for EV)
            - carbon: float (total CO2 in kg, assumed 0.26kg per L of fuel, EV has 0)
        """
        if not self.orders or not self.vehicles:
            return {
                "routeSequence": {},
                "distance": 0.0,
                "fuel": 0.0,
                "carbon": 0.0
            }

        depot = self.warehouse["location"]
        
        # Sort orders: Emergency priority first, then High, Medium, Low
        priority_map = {"Emergency": 4, "High": 3, "Medium": 2, "Low": 1}
        sorted_orders = sorted(
            self.orders, 
            key=lambda x: priority_map.get(x.get("priority", "Medium"), 2), 
            reverse=True
        )
        
        order_dict = {o["orderId"]: o for o in sorted_orders}
        order_ids = list(order_dict.keys())
        n = len(order_ids)

        # 1. Start with single-customer routes for all orders: Depot -> Customer -> Depot
        routes = {oid: [oid] for oid in order_ids}
        
        # 2. Calculate savings for all pairs
        savings = []
        for i in range(n):
            for j in range(i + 1, n):
                id_i, id_j = order_ids[i], order_ids[j]
                loc_i = order_dict[id_i]["customerLocation"]
                loc_j = order_dict[id_j]["customerLocation"]
                
                # Check blockages
                if self.is_route_blocked(loc_i, loc_j) or self.is_route_blocked(depot, loc_i) or self.is_route_blocked(depot, loc_j):
                    continue

                d_depot_i = calculate_distance(depot, loc_i)
                d_depot_j = calculate_distance(depot, loc_j)
                d_i_j = calculate_distance(loc_i, loc_j)
                
                saving_val = d_depot_i + d_depot_j - d_i_j
                savings.append((saving_val, id_i, id_j))
                
        # Sort savings in descending order
        savings.sort(key=lambda x: x[0], reverse=True)
        
        # Helper to find route containing order
        def find_route(order_id: str) -> str:
            for rid, r_orders in routes.items():
                if order_id in r_orders:
                    return rid
            return None

        # 3. Merge routes based on savings and capacity limits
        # Find max capacity across all vehicles to monitor threshold
        max_vehicle_capacity = max(v["capacity"] for v in self.vehicles)
        
        for saving, id_i, id_j in savings:
            r_i_id = find_route(id_i)
            r_j_id = find_route(id_j)
            
            if r_i_id and r_j_id and r_i_id != r_j_id:
                r_i = routes[r_i_id]
                r_j = routes[r_j_id]
                
                # Verify that elements are at the boundaries
                is_i_end = r_i[-1] == id_i or r_i[0] == id_i
                is_j_start = r_j[0] == id_j or r_j[-1] == id_j
                
                if is_i_end and is_j_start:
                    # Calculate merged route load
                    merged_load = sum(order_dict[oid]["packageDetails"]["weight"] for oid in (r_i + r_j))
                    if merged_load <= max_vehicle_capacity:
                        # Perform merge
                        if r_i[-1] == id_i:
                            if r_j[0] == id_j:
                                new_route = r_i + r_j
                            else:
                                new_route = r_i + list(reversed(r_j))
                        else:
                            if r_j[-1] == id_j:
                                new_route = r_j + r_i
                            else:
                                new_route = list(reversed(r_i)) + r_j
                                
                        routes[r_i_id] = new_route
                        routes.pop(r_j_id)

        # 4. Assign routes to vehicles (sorted by capacity descending)
        sorted_vehicles = sorted(self.vehicles, key=lambda v: v["capacity"], reverse=True)
        route_list = list(routes.values())
        
        assignments = {}
        total_distance = 0.0
        total_fuel = 0.0
        total_carbon = 0.0
        
        # Sort routes by load descending to match higher capacity vehicles
        route_list.sort(key=lambda r: sum(order_dict[oid]["packageDetails"]["weight"] for oid in r), reverse=True)
        
        for idx, route in enumerate(route_list):
            if idx < len(sorted_vehicles):
                vehicle = sorted_vehicles[idx]
                vid = vehicle["vehicleId"]
                assignments[vid] = route
                
                # Calculate route metrics
                route_dist = 0.0
                curr_loc = depot
                
                for oid in route:
                    dest = order_dict[oid]["customerLocation"]
                    route_dist += calculate_distance(curr_loc, dest)
                    curr_loc = dest
                # Return to depot
                route_dist += calculate_distance(curr_loc, depot)
                
                total_distance += route_dist
                
                # Sustainability Calculations
                if vehicle.get("isEV", True):
                    # EV consumes no diesel, no carbon emissions
                    pass
                else:
                    # Standard combustion truck
                    # Assume 0.15 Liters/km, 2.68 kg CO2 per liter of diesel
                    fuel_consumed = route_dist * 0.15
                    carbon_emitted = fuel_consumed * 2.68
                    total_fuel += fuel_consumed
                    total_carbon += carbon_emitted
            else:
                # Unassigned orders due to vehicle shortage
                logger.warning(f"Insufficient vehicles. Route {route} is unassigned.")
                
        return {
            "routeSequence": assignments,
            "distance": round(total_distance, 2),
            "fuel": round(total_fuel, 2),
            "carbon": round(total_carbon, 2)
        }
