import asyncio
import logging
import random
from datetime import datetime
from typing import Dict, Any, List, Optional

from app.database.mongodb import get_db
from app.utils.websocket_manager import manager
from app.optimization.quantum_qaoa import QuantumCVRPSolver, QUBOGenerator
from app.optimization.classical_cvrp import calculate_distance

logger = logging.getLogger("qagls.dynamic_qubo")

# Event types that trigger QUBO regeneration
EVENT_TYPES = ["traffic_spike", "weather_alert", "road_closure"]

class DynamicQUBOService:
    def __init__(self):
        self._monitoring = False
        self._monitor_task: Optional[asyncio.Task] = None

    # ------------------------------------------------------------------ #
    #  Public API                                                          #
    # ------------------------------------------------------------------ #

    async def trigger_regeneration(self, event: Dict[str, Any]) -> Dict[str, Any]:
        """
        Called when a traffic/weather/road-closure event arrives.
        Regenerates the QUBO matrix and re-runs QAOA, then broadcasts results.
        """
        event_type  = event.get("eventType", "traffic_spike")
        severity    = event.get("severity", 0.5)          # 0.0 – 1.0
        location    = event.get("location")               # {latitude, longitude}
        description = event.get("description", event_type)

        await manager.broadcast({
            "type": "QUBO_REGEN",
            "phase": "Detected",
            "eventType": event_type,
            "severity": severity,
            "log": f"⚡ [QUBO] {event_type.upper()} detected (severity {severity:.0%}). "
                   f"Initiating dynamic QUBO matrix regeneration..."
        })

        await asyncio.sleep(1.0)

        db = get_db()

        # Fetch active logistics data
        warehouse = await db["warehouses"].find_one({"status": "Active"})
        if not warehouse:
            return {"status": "error", "message": "No active warehouse found."}

        orders_cursor  = db["orders"].find({"status": {"$in": ["Pending", "Assigned"]}})
        orders         = await orders_cursor.to_list(100)
        vehicles_cursor = db["vehicles"].find({"status": {"$ne": "Breakdown"}})
        vehicles       = await vehicles_cursor.to_list(100)

        if not orders or not vehicles:
            return {"status": "error", "message": "Insufficient data for QUBO regeneration."}

        # Build blocked roads from the event location
        blocked_roads: List[Dict[str, float]] = []
        if location:
            blocked_roads.append({"latitude": location["latitude"], "longitude": location["longitude"]})

        # ---- Step 1: Show old QUBO stats --------------------------------
        old_gen = QUBOGenerator(warehouse["location"], vehicles, orders)
        old_Q, _ = old_gen.generate()
        old_nnz  = int((old_Q != 0).sum())

        await manager.broadcast({
            "type": "QUBO_REGEN",
            "phase": "OldMatrix",
            "log": f"📊 [QUBO] Previous matrix: {old_Q.shape[0]}×{old_Q.shape[0]}, "
                   f"{old_nnz} non-zero entries. Injecting {event_type} penalty terms..."
        })

        await asyncio.sleep(1.0)

        # ---- Step 2: Apply event penalty to QUBO ------------------------
        penalty_factor = self._compute_penalty(event_type, severity)
        new_Q = self._apply_event_penalty(old_Q, orders, vehicles, warehouse["location"],
                                          blocked_roads, penalty_factor)
        new_nnz = int((new_Q != 0).sum())

        await manager.broadcast({
            "type": "QUBO_REGEN",
            "phase": "NewMatrix",
            "matrixSize": new_Q.shape[0],
            "nonZeroEntries": new_nnz,
            "penaltyFactor": round(penalty_factor, 3),
            "log": f"⚛️  [QUBO] Regenerated matrix: {new_Q.shape[0]}×{new_Q.shape[0]}, "
                   f"{new_nnz} non-zero entries (+{new_nnz - old_nnz} penalty terms). "
                   f"Running QAOA re-optimisation..."
        })

        await asyncio.sleep(1.0)

        # ---- Step 3: Re-solve with QAOA ---------------------------------
        solver   = QuantumCVRPSolver(warehouse, vehicles, orders, blocked_roads)
        solution = solver.solve()

        # ---- Step 4: Persist the run ------------------------------------
        run_id = f"RUN-DQ-{int(datetime.utcnow().timestamp())}"
        run_doc = {
            "_id": run_id,
            "runId": run_id,
            "algorithm": f"Dynamic QAOA ({event_type})",
            "distance": solution["distance"],
            "fuel": solution["fuel"],
            "carbon": solution["carbon"],
            "executionTime": solution["executionTime"],
            "improvement": solution["improvement"],
            "routeSequence": solution["routeSequence"],
            "createdAt": datetime.utcnow(),
            "triggerEvent": {
                "eventType": event_type,
                "severity": severity,
                "description": description,
                "location": location
            },
            "quantumTraining": solution.get("quantumTraining")
        }
        await db["optimization_runs"].insert_one(run_doc)

        # Apply new route assignments
        for vid, oids in solution["routeSequence"].items():
            if oids:
                o_cursor = db["orders"].find({"orderId": {"$in": oids}})
                o_list   = await o_cursor.to_list(100)
                new_load = sum(o["packageDetails"]["weight"] for o in o_list)
                await db["vehicles"].update_one(
                    {"vehicleId": vid},
                    {"$set": {"assignedOrders": oids, "currentLoad": new_load, "status": "En Route"}}
                )
                await db["orders"].update_many(
                    {"orderId": {"$in": oids}},
                    {"$set": {"assignedVehicle": vid, "status": "Assigned"}}
                )

        await manager.broadcast({
            "type": "QUBO_REGEN",
            "phase": "Complete",
            "runId": run_id,
            "solution": {
                "distance":      solution["distance"],
                "fuel":          solution["fuel"],
                "carbon":        solution["carbon"],
                "executionTime": solution["executionTime"],
                "improvement":   solution["improvement"],
            },
            "matrixDelta": new_nnz - old_nnz,
            "log": f"✅ [QUBO] Re-optimisation complete. Distance: {solution['distance']} km, "
                   f"Carbon: {solution['carbon']} kg CO₂, "
                   f"Gain: +{solution['improvement']}% vs classical baseline."
        })

        return {"status": "success", "runId": run_id, "solution": solution}

    # ------------------------------------------------------------------ #
    #  Background monitor (simulates periodic real-world events)          #
    # ------------------------------------------------------------------ #

    def start_monitor(self):
        if not self._monitoring:
            self._monitoring = True
            self._monitor_task = asyncio.create_task(self._monitor_loop())
            logger.info("Dynamic QUBO monitor started.")

    def stop_monitor(self):
        self._monitoring = False
        if self._monitor_task:
            self._monitor_task.cancel()
            logger.info("Dynamic QUBO monitor stopped.")

    async def _monitor_loop(self):
        """Fires a simulated real-world event every 90 seconds when clients are connected."""
        await asyncio.sleep(30)          # initial warm-up delay
        while self._monitoring:
            try:
                if len(manager.active_connections) > 0:
                    event = self._generate_random_event()
                    logger.info(f"Auto-triggering QUBO regen: {event['eventType']}")
                    await self.trigger_regeneration(event)
            except Exception as e:
                logger.error(f"Monitor loop error: {e}")
            await asyncio.sleep(90)

    # ------------------------------------------------------------------ #
    #  Helpers                                                             #
    # ------------------------------------------------------------------ #

    def _compute_penalty(self, event_type: str, severity: float) -> float:
        base = {"traffic_spike": 80.0, "weather_alert": 120.0, "road_closure": 200.0}
        return base.get(event_type, 80.0) * severity

    def _apply_event_penalty(self, Q, orders, vehicles, depot,
                              blocked_roads, penalty_factor) -> "np.ndarray":
        import numpy as np
        new_Q = Q.copy()
        num_vehicles = len(vehicles)

        for i, order in enumerate(orders):
            loc = order["customerLocation"]
            # Check if this order's delivery point is near a blocked road
            for block in blocked_roads:
                dist = calculate_distance(loc, block)
                if dist < 5.0:          # within 5 km of the event
                    # Increase cost for all vehicle assignments to this order
                    for v in range(num_vehicles):
                        idx = i * num_vehicles + v
                        if idx < new_Q.shape[0]:
                            new_Q[idx, idx] += penalty_factor * (1.0 - dist / 5.0)
        return new_Q

    def _generate_random_event(self) -> Dict[str, Any]:
        event_type = random.choice(EVENT_TYPES)
        severity   = round(random.uniform(0.3, 0.9), 2)
        # Random location near Tamil Nadu
        lat = round(random.uniform(8.5, 13.5), 4)
        lng = round(random.uniform(76.5, 80.5), 4)
        descriptions = {
            "traffic_spike":  f"Heavy congestion detected near lat {lat}, lng {lng}",
            "weather_alert":  f"Severe weather warning issued for lat {lat}, lng {lng}",
            "road_closure":   f"Road closure reported at lat {lat}, lng {lng}",
        }
        return {
            "eventType":   event_type,
            "severity":    severity,
            "location":    {"latitude": lat, "longitude": lng},
            "description": descriptions[event_type]
        }


dynamic_qubo_service = DynamicQUBOService()
