import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Zap, 
  Wrench, 
  Heart, 
  Gauge, 
  Truck, 
  Plus,
  SlidersHorizontal,
  MapPin
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useLogisticsStore } from '../store/logisticsStore';
import type { Vehicle } from '../store/logisticsStore';
import TelemetryMonitor from '../components/TelemetryMonitor';

export const FleetManagement: React.FC = () => {
  const { token, user } = useAuthStore();
  const { vehicles, fetchVehicles, fetchWarehouses } = useLogisticsStore();
  
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [isAddingVehicle, setIsAddingVehicle] = useState(false);

  // Form fields for new vehicle
  const [newVehicleId, setNewVehicleId] = useState('');
  const [newDriverName, setNewDriverName] = useState('');
  const [newCapacity, setNewCapacity] = useState('300.0');
  const [isEV, setIsEV] = useState(true);
  const [newSource, setNewSource] = useState('WH-01');
  const [newDestination, setNewDestination] = useState('Madurai, Tamil Nadu');

  useEffect(() => {
    if (token) { fetchVehicles(token); fetchWarehouses(token); }
  }, [token]);

  // Periodically refresh fleet data for IoT metrics
  useEffect(() => {
    if (!token) return;
    const interval = setInterval(() => {
      fetchVehicles(token);
    }, 5000);
    return () => clearInterval(interval);
  }, [token]);

  const handlePerformMaintenance = async (vehicleId: string) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/v1/vehicles/${vehicleId}/maintenance`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        fetchVehicles(token);
        // Refresh selected vehicle info
        const updatedRes = await fetch(`/api/v1/vehicles/${vehicleId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (updatedRes.ok) {
          const updatedData = await updatedRes.json();
          setSelectedVehicle(updatedData);
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreateVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    try {
      // Coordinate near Chennai warehouse
      const lat = (13.05 + Math.random() * 0.06);
      const lng = (80.22 + Math.random() * 0.08);
      
      const payload = {
        vehicleId: newVehicleId.toUpperCase(),
        driverName: newDriverName,
        capacity: parseFloat(newCapacity),
        currentLoad: 0.0,
        batteryLevel: 100.0,
        healthScore: 100.0,
        status: "Idle",
        location: { latitude: lat, longitude: lng },
        assignedOrders: [],
        isEV,
        source: newSource,
        destination: newDestination
      };

      const res = await fetch('/api/v1/vehicles/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        fetchVehicles(token);
        setIsAddingVehicle(false);
        setNewVehicleId('');
        setNewDriverName('');
        setNewSource('WH-01');
        setNewDestination('Madurai, Tamil Nadu');
      } else {
        const errData = await res.json();
        const msg = Array.isArray(errData.detail) 
          ? errData.detail.map((e: any) => `${e.loc.join('.')}: ${e.msg}`).join(', ')
          : errData.detail || 'Failed to add vehicle';
        alert(`Failed to commission asset: ${msg}`);
      }
    } catch (e) {
      console.error(e);
      alert(`Network error: ${String(e)}`);
    }
  };

  const filteredVehicles = vehicles.filter(v => {
    return statusFilter === '' || v.status === statusFilter;
  });

  return (
    <div className="flex flex-col gap-6 w-full max-w-[1400px] mx-auto pb-10">
      {/* PAGE HEADER */}
      <div className="flex items-center justify-between border-b border-cyber-border pb-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold tracking-tight text-cyber-text">
            Fleet Telematics & Controls
          </h1>
          <p className="text-xs text-cyber-muted font-medium">
            Monitor battery capacities, track IoT sensors, and trigger vehicle service schedules.
          </p>
        </div>
        
        {user?.role !== 'Executive' && (
          <button
            onClick={() => setIsAddingVehicle(true)}
            className="glass-button-cyan px-4 py-2 rounded-lg font-bold text-xs tracking-wider flex items-center gap-1.5 shadow-glass"
          >
            <Plus className="w-4 h-4" />
            <span>COMMISSION CARRIER</span>
          </button>
        )}
      </div>

      {/* FILTER CONTROL BAR */}
      <div className="glass-panel border border-cyber-border rounded-xl p-4 flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs text-cyber-muted font-mono">
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Status filters:</span>
        </div>
        
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="glass-input px-3 py-2 rounded-lg text-xs bg-cyber-bg cursor-pointer"
        >
          <option value="">All Carriers</option>
          <option value="Idle">Idle</option>
          <option value="En Route">En Route</option>
          <option value="Charging">Charging</option>
          <option value="Maintenance">Maintenance</option>
          <option value="Breakdown">Breakdown</option>
        </select>
      </div>

      {/* MAIN TWO COLUMN GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Vehicles Grid list (Left 2 cols) */}
        <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredVehicles.map(vehicle => {
            const isBroken = vehicle.status === 'Breakdown';
            const isEV = vehicle.isEV;
            const healthColor = vehicle.healthScore > 85 ? 'text-cyber-emerald' : vehicle.healthScore > 50 ? 'text-cyber-orange' : 'text-cyber-red';
            
            return (
              <motion.div
                key={vehicle.vehicleId}
                whileHover={{ scale: 1.01 }}
                onClick={() => setSelectedVehicle(vehicle)}
                className={`glass-panel p-5 rounded-xl border cursor-pointer flex flex-col gap-4 transition-all duration-300 ${
                  selectedVehicle?.vehicleId === vehicle.vehicleId 
                    ? 'border-cyber-cyan shadow-cyan-glow bg-cyber-cyan/5' 
                    : isBroken 
                      ? 'border-cyber-red/35 hover:border-cyber-red/50 shadow-red-glow'
                      : 'border-cyber-border hover:border-white/10'
                }`}
              >
                <div className="flex items-center justify-between border-b border-cyber-border/40 pb-2.5">
                  <div className="flex items-center gap-2">
                    <div className={`p-2 rounded-lg border bg-white/5 ${isBroken ? 'text-cyber-red border-cyber-red/20' : isEV ? 'text-cyber-emerald border-cyber-emerald/20' : 'text-cyber-cyan border-cyber-cyan/20'}`}>
                      <Truck className="w-4.5 h-4.5" />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-sm font-bold text-cyber-text font-mono">{vehicle.vehicleId}</span>
                      <span className="text-[10px] text-cyber-muted font-medium font-mono uppercase">{isEV ? 'Electric Carrier' : 'Combustion Truck'}</span>
                    </div>
                  </div>
                  
                  <span className={`px-2 py-0.5 rounded-full font-mono text-[9px] font-bold uppercase border ${
                    isBroken 
                      ? 'bg-cyber-red/10 border-cyber-red/25 text-cyber-red animate-pulse'
                      : vehicle.status === 'En Route'
                        ? 'bg-cyber-cyan/10 border-cyber-cyan/25 text-cyber-cyan'
                        : 'bg-white/5 border-white/10 text-cyber-muted'
                  }`}>
                    {vehicle.status}
                  </span>
                </div>

                {/* KPI stats snippet */}
                <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                  <div className="flex items-center gap-1.5 text-cyber-muted">
                    <Heart className="w-3.5 h-3.5 text-cyber-red" />
                    <span>Health: <span className={`font-bold ${healthColor}`}>{vehicle.healthScore}%</span></span>
                  </div>
                  <div className="flex items-center gap-1.5 text-cyber-muted">
                    <Zap className="w-3.5 h-3.5 text-cyber-cyan" />
                    <span>Energy: <span className="font-bold text-cyber-text">{vehicle.batteryLevel}%</span></span>
                  </div>
                  <div className="flex items-center gap-1.5 text-cyber-muted col-span-2">
                    <Gauge className="w-3.5 h-3.5 text-cyber-purple" />
                    <span>Cargo Load: <span className="font-bold text-cyber-text">{vehicle.currentLoad} / {vehicle.capacity} kg</span></span>
                  </div>
                </div>

                  {/* Source / Destination on card */}
                  <div className="grid grid-cols-2 gap-2 text-[10px] font-mono border-t border-cyber-border/40 pt-2.5">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-cyber-muted uppercase">Source</span>
                      <span className="text-cyber-purple font-semibold truncate">{(vehicle as any).source || 'WH-01'}</span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-cyber-muted uppercase">Destination</span>
                      <span className="text-cyber-cyan font-semibold truncate">{(vehicle as any).destination || 'Tamil Nadu'}</span>
                    </div>
                  </div>

                  {/* Assigned Orders counts */}
                <div className="flex items-center justify-between text-[10px] border-t border-cyber-border/40 pt-2.5">
                  <span className="text-cyber-muted">Assigned orders:</span>
                  <span className="font-bold font-mono px-2 py-0.5 rounded bg-white/5 border border-white/5 text-cyber-cyan">
                    {vehicle.assignedOrders.length}
                  </span>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Detailed telemetry monitor panel (Right Column) */}
        <div className="lg:col-span-1">
          {selectedVehicle ? (
            <div className="flex flex-col gap-4">
              <div className="glass-panel border border-cyber-border p-5 rounded-xl flex flex-col gap-4">
                <div className="flex items-center justify-between border-b border-cyber-border pb-3">
                  <div className="flex flex-col">
                    <span className="text-sm font-bold text-cyber-text font-mono">{selectedVehicle.vehicleId}</span>
                    <span className="text-[10px] text-cyber-muted">Driver: {selectedVehicle.driverName}</span>
                  </div>
                  
                  {user?.role !== 'Executive' && (
                    <button
                      onClick={() => handlePerformMaintenance(selectedVehicle.vehicleId)}
                      className="glass-button-emerald px-3 py-1.5 rounded-lg font-bold text-[10px] tracking-wider flex items-center gap-1 shadow-glass"
                    >
                      <Wrench className="w-3.5 h-3.5" />
                      <span>SERVICE VESSEL</span>
                    </button>
                  )}
                </div>

                {/* Position + Source/Destination */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-1.5 text-xs text-cyber-muted font-mono">
                    <MapPin className="w-4 h-4 text-cyber-cyan" />
                    <span>GPS: {selectedVehicle.location.latitude.toFixed(4)}, {selectedVehicle.location.longitude.toFixed(4)}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-cyber-muted uppercase tracking-wider">Source</span>
                      <span className="text-cyber-purple font-semibold">{(selectedVehicle as any).source || 'WH-01 — Chennai'}</span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-cyber-muted uppercase tracking-wider">Destination</span>
                      <span className="text-cyber-cyan font-semibold">{(selectedVehicle as any).destination || 'Tamil Nadu'}</span>
                    </div>
                  </div>
                </div>

                {/* Capacity indicators */}
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-[10px] font-mono text-cyber-muted">
                    <span>CAPACITY LOAD FACTOR</span>
                    <span>{Math.round((selectedVehicle.currentLoad / selectedVehicle.capacity) * 100)}%</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden border border-white/5">
                    <div 
                      className="h-full bg-cyber-purple transition-all duration-300"
                      style={{ width: `${Math.min(100, (selectedVehicle.currentLoad / selectedVehicle.capacity) * 100)}%` }}
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-[10px] font-mono text-cyber-muted">
                    <span>REMAINING CARRIER RANGE</span>
                    <span>{Math.round(selectedVehicle.remainingRangeKm)} km</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden border border-white/5">
                    <div 
                      className="h-full bg-cyber-cyan transition-all duration-300"
                      style={{ width: `${Math.min(100, (selectedVehicle.remainingRangeKm / 350) * 100)}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Real time IoT graphs */}
              <TelemetryMonitor vehicleId={selectedVehicle.vehicleId} />
            </div>
          ) : (
            <div className="glass-panel border border-cyber-border rounded-xl p-8 text-center text-xs text-cyber-muted flex flex-col items-center justify-center min-h-[300px] gap-2.5">
              <Truck className="w-8 h-8 text-cyber-muted animate-pulse" />
              <span>Select an operational carrier from the node matrix to launch IoT diagnostics.</span>
            </div>
          )}
        </div>
      </div>

      {/* ADD VEHICLE DIALOG */}
      <AnimatePresence>
        {isAddingVehicle && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md glass-panel-heavy border border-cyber-border rounded-xl p-6 shadow-glass flex flex-col gap-5"
            >
              <div className="flex items-center justify-between border-b border-cyber-border pb-3">
                <span className="font-mono text-sm font-bold uppercase tracking-wider text-cyber-cyan">Register Fleet Asset</span>
                <button onClick={() => setIsAddingVehicle(false)} className="text-cyber-muted hover:text-cyber-red text-xs">Close</button>
              </div>

              <form onSubmit={handleCreateVehicle} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase font-bold tracking-wider text-cyber-muted">Vehicle ID (Asset tag)</label>
                  <input
                    type="text"
                    required
                    value={newVehicleId}
                    onChange={(e) => setNewVehicleId(e.target.value)}
                    className="glass-input px-3.5 py-2 rounded-lg text-xs font-mono"
                    placeholder="E.g. EV-06, TRUCK-07"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase font-bold tracking-wider text-cyber-muted">Driver Name</label>
                  <input
                    type="text"
                    required
                    value={newDriverName}
                    onChange={(e) => setNewDriverName(e.target.value)}
                    className="glass-input px-3.5 py-2 rounded-lg text-xs"
                    placeholder="E.g. Sandra Bullock"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase font-bold tracking-wider text-cyber-muted">Source Warehouse</label>
                  <select
                    value={newSource}
                    onChange={(e) => setNewSource(e.target.value)}
                    className="glass-input px-3.5 py-2 rounded-lg text-xs bg-cyber-bg appearance-none cursor-pointer"
                  >
                    <option value="WH-01">WH-01 — Chennai Central Hub</option>
                    <option value="WH-02">WH-02 — Coimbatore Regional Terminal</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase font-bold tracking-wider text-cyber-muted">Destination</label>
                  <input
                    type="text"
                    required
                    value={newDestination}
                    onChange={(e) => setNewDestination(e.target.value)}
                    className="glass-input px-3.5 py-2 rounded-lg text-xs"
                    placeholder="E.g. Madurai, Tamil Nadu"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] uppercase font-bold tracking-wider text-cyber-muted">Weight capacity (kg)</label>
                    <input
                      type="number"
                      required
                      value={newCapacity}
                      onChange={(e) => setNewCapacity(e.target.value)}
                      className="glass-input px-3.5 py-2 rounded-lg text-xs font-mono"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] uppercase font-bold tracking-wider text-cyber-muted">Engine Class</label>
                    <select
                      value={isEV ? 'ev' : 'diesel'}
                      onChange={(e) => setIsEV(e.target.value === 'ev')}
                      className="glass-input px-3.5 py-2 rounded-lg text-xs bg-cyber-bg appearance-none cursor-pointer"
                    >
                      <option value="ev">Electric EV Core</option>
                      <option value="diesel">Combustion Diesel</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full mt-2 py-3 rounded-lg glass-button-cyan font-bold tracking-wider text-xs"
                >
                  COMMISSION FLEET ASSET
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
export default FleetManagement;
