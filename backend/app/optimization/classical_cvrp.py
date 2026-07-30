import math
import logging
from typing import List, Dict, Any, Tuple

# Try to import ortools, fallback if not installed yet
try:
    from ortools.constraint_solver import routing_enums_pb2
    from ortools.constraint_solver import pywrapcp
    ORTOOLS_AVAILABLE = True
except ImportError:
    ORTOOLS_AVAILABLE = False
    logger = logging.getLogger("qagls.optimization.classical")
    logger.error("ortools package not found. Please install with 'pip install ortools'")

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
        # Sort vehicles by capacity descending so we use largest vehicles first if needed
        self.vehicles = sorted(vehicles, key=lambda v: v.get("capacity", 0), reverse=True)
        self.orders = orders
        self.blocked_roads = blocked_roads or []

    def is_route_blocked(self, loc1: Dict[str, float], loc2: Dict[str, float]) -> bool:
        # Check if the path between loc1 and loc2 intersects any blocked road zones (within 1.5km)
        for block in self.blocked_roads:
            midpoint = {
                "latitude": (loc1["latitude"] + loc2["latitude"]) / 2,
                "longitude": (loc1["longitude"] + loc2["longitude"]) / 2
            }
            if calculate_distance(midpoint, block) < 1.5:
                return True
        return False

    def solve(self) -> Dict[str, Any]:
        """
        Runs Google OR-Tools CVRP solver.
        Returns:
            - routeSequence: Dict[vehicleId, List[orderId]]
            - distance: float (total distance in km)
            - fuel: float (total fuel in liters)
            - carbon: float (total CO2 in kg)
        """
        if not self.orders or not self.vehicles:
            return {"routeSequence": {}, "distance": 0.0, "fuel": 0.0, "carbon": 0.0}

        if not ORTOOLS_AVAILABLE:
            logger.error("OR-Tools is not available. Returning empty response.")
            return {"routeSequence": {}, "distance": 0.0, "fuel": 0.0, "carbon": 0.0}

        # Setup locations (Node 0 is depot, 1..N are orders)
        locations = [self.warehouse["location"]]
        demands = [0] # Depot has 0 demand
        order_ids = []
        
        for order in self.orders:
            locations.append(order["customerLocation"])
            demands.append(int(order["packageDetails"]["weight"]))
            order_ids.append(order["orderId"])
            
        num_vehicles = len(self.vehicles)
        vehicle_capacities = [int(v["capacity"]) for v in self.vehicles]
        
        # Create Data Model
        data = {}
        data['distance_matrix'] = []
        for i in range(len(locations)):
            row = []
            for j in range(len(locations)):
                if i == j:
                    row.append(0)
                else:
                    dist = calculate_distance(locations[i], locations[j])
                    # Apply blockage penalty (artificially increase distance by huge amount)
                    if self.is_route_blocked(locations[i], locations[j]):
                        dist += 999999
                    # Multiply by 100 to cast to integer for OR-Tools (representing 10m increments)
                    row.append(int(dist * 100))
            data['distance_matrix'].append(row)

        data['demands'] = demands
        data['vehicle_capacities'] = vehicle_capacities
        data['num_vehicles'] = num_vehicles
        data['depot'] = 0

        # Create Routing Index Manager and Routing Model
        manager = pywrapcp.RoutingIndexManager(len(data['distance_matrix']), data['num_vehicles'], data['depot'])
        routing = pywrapcp.RoutingModel(manager)

        # Distance callback
        def distance_callback(from_index, to_index):
            from_node = manager.IndexToNode(from_index)
            to_node = manager.IndexToNode(to_index)
            return data['distance_matrix'][from_node][to_node]

        transit_callback_index = routing.RegisterTransitCallback(distance_callback)
        routing.SetArcCostEvaluatorOfAllVehicles(transit_callback_index)

        # Demand callback
        def demand_callback(from_index):
            from_node = manager.IndexToNode(from_index)
            return data['demands'][from_node]

        demand_callback_index = routing.RegisterUnaryTransitCallback(demand_callback)
        
        # Add Capacity constraint
        routing.AddDimensionWithVehicleCapacity(
            demand_callback_index,
            0,  # null capacity slack
            data['vehicle_capacities'],  # vehicle maximum capacities
            True,  # start cumul to zero
            'Capacity'
        )
        
        # Set first solution heuristic
        search_parameters = pywrapcp.DefaultRoutingSearchParameters()
        search_parameters.first_solution_strategy = (
            routing_enums_pb2.FirstSolutionStrategy.PATH_CHEAPEST_ARC
        )
        search_parameters.local_search_metaheuristic = (
            routing_enums_pb2.LocalSearchMetaheuristic.GUIDED_LOCAL_SEARCH
        )
        search_parameters.time_limit.FromSeconds(2) # 2 second time limit for fast real-time solving

        # Solve
        solution = routing.SolveWithParameters(search_parameters)

        if not solution:
            logger.warning("OR-Tools found no solution!")
            return {"routeSequence": {}, "distance": 0.0, "fuel": 0.0, "carbon": 0.0}

        # Process Solution
        assignments = {}
        total_distance = 0.0
        total_fuel = 0.0
        total_carbon = 0.0

        for vehicle_id in range(data['num_vehicles']):
            index = routing.Start(vehicle_id)
            route = []
            route_dist = 0.0
            
            while not routing.IsEnd(index):
                node_index = manager.IndexToNode(index)
                if node_index != 0: # Exclude depot from the sequence list
                    route.append(order_ids[node_index - 1])
                
                previous_index = index
                index = solution.Value(routing.NextVar(index))
                
                # Add real distance in km (not the x100 int metric)
                prev_node = manager.IndexToNode(previous_index)
                curr_node = manager.IndexToNode(index)
                
                # Ignore the blocked penalty in the final metric report
                real_dist = calculate_distance(locations[prev_node], locations[curr_node])
                route_dist += real_dist

            if len(route) > 0:
                v_data = self.vehicles[vehicle_id]
                vid = v_data["vehicleId"]
                assignments[vid] = route
                
                total_distance += route_dist
                
                # Sustainability Calculations
                if not v_data.get("isEV", True):
                    fuel_consumed = route_dist * 0.15 # 0.15 L/km
                    carbon_emitted = fuel_consumed * 2.68 # 2.68 kg CO2/L
                    total_fuel += fuel_consumed
                    total_carbon += carbon_emitted

        return {
            "routeSequence": assignments,
            "distance": round(total_distance, 2),
            "fuel": round(total_fuel, 2),
            "carbon": round(total_carbon, 2)
        }
