import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CloudRain, Activity, Wind, Flame, ShieldAlert, AlertCircle,
  Heart, Navigation, CheckCircle2, XCircle, ArrowRight, Truck,
  Package, MapPin, Zap, TriangleAlert
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useLogisticsStore } from '../store/logisticsStore';
import LogisticsMap from '../components/LogisticsMap';

type DisasterType = 'Flood' | 'Earthquake' | 'Cyclone' | 'Fire';

const DISASTER_CONFIG: Record<DisasterType, {
  icon: React.ReactNode;
  color: string;
  border: string;
  bg: string;
  threat: string;
  confidence: string;
  blockedRoads: string[];
  safeRoutes: string[];
  affectedArea: string;
  mitigation: string;
  supplyFocus: string[];
}> = {
  Flood: {
    icon: <CloudRain className="w-5 h-5" />,
    color: 'text-blue-400',
    border: 'border-blue-400/50',
    bg: 'bg-blue-400/10',
    threat: 'Level 4 Hydro-Block — Coastal Flooding',
    confidence: '99.2%',
    blockedRoads: ['ECR Chennai Coastal Road', 'Adyar Bridge Crossing', 'Poonamallee Low-lying Corridor'],
    safeRoutes: ['NH-48 Elevated Highway', 'Inner Ring Road (Elevated)', 'GST Road Bypass'],
    affectedArea: 'Low-lying coastal zones & bridge entries',
    mitigation: 'Bypass shoreline zones. Maximize ground EV cargo transit via elevated corridors.',
    supplyFocus: ['Medicine', 'Food', 'Vaccines'],
  },
  Earthquake: {
    icon: <Activity className="w-5 h-5" />,
    color: 'text-orange-400',
    border: 'border-orange-400/50',
    bg: 'bg-orange-400/10',
    threat: 'Magnitude 6.4 Seismic Tremor',
    confidence: '97.5%',
    blockedRoads: ['Pamban Bridge (Structural Damage)', 'Old Madurai-Trichy Highway', 'Salem Tunnel Corridor'],
    safeRoutes: ['NH-44 Reinforced Highway', 'Coimbatore Bypass Road', 'Tirunelveli Ring Road'],
    affectedArea: 'Structural transit bridges & old tunnels',
    mitigation: 'Detour all bridge crossings. Cap speed at 40 km/h. Deploy heavy-frame trucks only.',
    supplyFocus: ['Medicine', 'Emergency Kits', 'Food'],
  },
  Cyclone: {
    icon: <Wind className="w-5 h-5" />,
    color: 'text-cyan-400',
    border: 'border-cyan-400/50',
    bg: 'bg-cyan-400/10',
    threat: 'Category 3 Cyclone — 180 km/h Winds',
    confidence: '98.9%',
    blockedRoads: ['Marina Beach Coastal Route', 'Ennore Port Access Road', 'Rameswaram Coastal Highway'],
    safeRoutes: ['NH-32 Inland Corridor', 'Madurai–Dindigul Inland Road', 'Salem–Erode Bypass'],
    affectedArea: 'Coastal drone lanes & high-wind exposed roads',
    mitigation: 'Ground all drone fleets. Shift all payloads to heavy EV ground transport via inland routes.',
    supplyFocus: ['Food', 'Vaccines', 'Medicine'],
  },
  Fire: {
    icon: <Flame className="w-5 h-5" />,
    color: 'text-red-400',
    border: 'border-red-400/50',
    bg: 'bg-red-400/10',
    threat: 'Severe Wildfire — Perimeter Boundary Threat',
    confidence: '96.8%',
    blockedRoads: ['Nilgiris Forest Ring Road', 'Ooty–Coimbatore Ghat Road', 'Kodaikanal Hill Corridor'],
    safeRoutes: ['Coimbatore–Palakkad NH-544', 'Tiruppur Inner City Grid', 'Erode–Salem NH-544E'],
    affectedArea: 'Wooded boundary lanes & hill ghat roads',
    mitigation: 'Bypass all outer ring forest corridors. Route strictly via inner city grid and plains highways.',
    supplyFocus: ['Medicine', 'Food', 'Emergency Kits'],
  },
};

const SUPPLY_ICONS: Record<string, React.ReactNode> = {
  Medicine:       <Heart className="w-3.5 h-3.5 text-cyber-red" />,
  Food:           <Package className="w-3.5 h-3.5 text-cyber-orange" />,
  Vaccines:       <Zap className="w-3.5 h-3.5 text-cyber-cyan" />,
  'Emergency Kits': <ShieldAlert className="w-3.5 h-3.5 text-cyber-purple" />,
};

export const DisasterMode: React.FC = () => {
  const { token } = useAuthStore();
  const { disasterMode, orders, vehicles, warehouses, fetchOrders, fetchVehicles, fetchWarehouses } = useLogisticsStore();

  useEffect(() => {
    if (token) { fetchOrders(token); fetchVehicles(token); fetchWarehouses(token); }
  }, [token]);

  const [selectedDisaster, setSelectedDisaster] = useState<DisasterType>('Flood');
  const [severity, setSeverity] = useState<'Moderate' | 'Critical'>('Critical');
  const [loading, setLoading] = useState(false);
  const [selectedVehicleId, setSelectedVehicleId] = useState('');

  const activeVehicle = vehicles.find(v => v.vehicleId === selectedVehicleId) || vehicles[0];

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371; // km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  const analyzeVehicleVulnerability = () => {
    if (!activeVehicle || warehouses.length === 0) return null;
    const primaryWH = warehouses[0];
    const epicenterLat = (primaryWH?.location?.latitude || 13.0827) + 0.01;
    const epicenterLng = (primaryWH?.location?.longitude || 80.2707) + 0.01;
    
    const distToEpicenter = calculateDistance(
      activeVehicle.location?.latitude || 13.0827,
      activeVehicle.location?.longitude || 80.2707,
      epicenterLat,
      epicenterLng
    );
    
    let intersectsDisaster = false;
    const orderPoints: { orderId: string; address: string; dist: number }[] = [];
    
    activeVehicle.assignedOrders?.forEach(oid => {
      const orderObj = orders.find(o => o.orderId === oid);
      if (orderObj) {
        const dist = calculateDistance(
          orderObj.customerLocation?.latitude || 13.0827,
          orderObj.customerLocation?.longitude || 80.2707,
          epicenterLat,
          epicenterLng
        );
        orderPoints.push({
          orderId: oid,
          address: orderObj.customerLocation?.address || 'Target Point',
          dist
        });
        if (dist <= 1.5) {
          intersectsDisaster = true;
        }
      }
    });

    const isHighRisk = intersectsDisaster || distToEpicenter <= 1.5;

    return {
      source: primaryWH?.name || 'Central Depot',
      destinationsCount: orderPoints.length,
      distToEpicenter: distToEpicenter.toFixed(2),
      isHighRisk,
      orderPoints
    };
  };

  const routeAnalysis = analyzeVehicleVulnerability();

  const cfg = DISASTER_CONFIG[selectedDisaster];

  const toggleEmergencyMode = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const active = !disasterMode;
      await fetch(
        `http://localhost:8000/api/v1/simulation/disaster-mode?active=${active}&disaster_type=${selectedDisaster}`,
        { method: 'POST', headers: { Authorization: `Bearer ${token}` } }
      );
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  // Split orders into emergency vs standby
  const emergencyOrders = orders.filter(o =>
    o.priority === 'Emergency' ||
    /med|food|hospital|care|vaccine|pharma/i.test(o.customerName)
  );
  const standbyOrders = orders.filter(o =>
    o.priority !== 'Emergency' &&
    !/med|food|hospital|care|vaccine|pharma/i.test(o.customerName)
  );

  // Vehicles available for emergency dispatch
  const emergencyVehicles = vehicles.filter(v => v.status !== 'Breakdown').slice(0, 3);

  return (
    <div className="flex flex-col gap-6 w-full max-w-[1400px] mx-auto pb-10">

      {/* HEADER */}
      <div className="flex items-center justify-between border-b border-cyber-border pb-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold tracking-tight text-cyber-text flex items-center gap-2">
            <ShieldAlert className="w-7 h-7 text-cyber-red animate-pulse" />
            Global Disaster Resiliency Center
          </h1>
          <p className="text-xs text-cyber-muted font-medium">
            When disaster strikes — the system prioritizes food, medicine & vaccines, avoids blocked roads, and generates safe emergency routes automatically.
          </p>
        </div>

        {/* Master toggle */}
        <button
          onClick={toggleEmergencyMode}
          disabled={loading}
          className={`px-5 py-2.5 rounded-lg font-bold text-xs tracking-wider border transition-all duration-300 disabled:opacity-50 ${
            disasterMode
              ? 'bg-cyber-emerald/10 border-cyber-emerald/40 text-cyber-emerald shadow-emerald-glow'
              : 'bg-cyber-red/10 border-cyber-red/40 text-cyber-red shadow-red-glow'
          }`}
        >
          {loading ? 'ACTIVATING...' : disasterMode
            ? '✓ RESTORE NORMAL OPS'
            : `⚡ ACTIVATE ${selectedDisaster.toUpperCase()} MODE`}
        </button>
      </div>

      {/* DISASTER TYPE SELECTOR */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {(Object.keys(DISASTER_CONFIG) as DisasterType[]).map(type => {
          const c = DISASTER_CONFIG[type];
          const isActive = selectedDisaster === type;
          return (
            <button
              key={type}
              onClick={() => setSelectedDisaster(type)}
              className={`p-4 rounded-xl border flex flex-col items-center gap-2 text-xs font-bold transition-all duration-300 ${
                isActive ? `${c.bg} ${c.border} ${c.color}` : 'bg-white/5 border-cyber-border text-cyber-muted hover:text-cyber-text'
              }`}
            >
              {c.icon}
              <span>{type}</span>
              {isActive && disasterMode && (
                <span className="text-[9px] px-2 py-0.5 rounded-full bg-cyber-red/20 border border-cyber-red/30 text-cyber-red font-mono animate-pulse">ACTIVE</span>
              )}
            </button>
          );
        })}
      </div>

      {/* MAIN GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* LEFT: System Response Panel */}
        <div className="flex flex-col gap-4">

          {/* AI Threat Assessment */}
          <div className={`glass-panel border rounded-xl p-4 flex flex-col gap-3 ${cfg.border} ${cfg.bg}`}>
            <span className={`text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 ${cfg.color}`}>
              <AlertCircle className="w-3.5 h-3.5" /> AI Threat Assessment
            </span>
            <div className="flex flex-col gap-2 font-mono text-[10px]">
              <div className="flex justify-between">
                <span className="text-cyber-muted">Threat Level:</span>
                <span className={`font-bold ${cfg.color}`}>{cfg.threat}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-cyber-muted">AI Confidence:</span>
                <span className="text-cyber-cyan font-bold">{cfg.confidence}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-cyber-muted">Severity:</span>
                <div className="flex gap-2">
                  {(['Moderate', 'Critical'] as const).map(s => (
                    <button key={s} onClick={() => setSeverity(s)}
                      className={`px-2 py-0.5 rounded text-[9px] font-bold border transition-colors ${
                        severity === s ? 'bg-cyber-red/20 border-cyber-red/40 text-cyber-red' : 'border-white/10 text-cyber-muted'
                      }`}>{s}</button>
                  ))}
                </div>
              </div>
              <div className="border-t border-white/5 pt-2 text-cyber-muted leading-relaxed">
                {cfg.mitigation}
              </div>
            </div>
          </div>

          {/* Route Vulnerability Inspector */}
          <div className="glass-panel border border-cyber-border rounded-xl p-4 flex flex-col gap-3">
            <span className="text-[10px] font-bold uppercase tracking-wider text-cyber-cyan flex items-center justify-between">
              <span>Route Vulnerability Inspector</span>
              <span className="text-cyber-cyan font-mono text-[9px]">SOURCE ➔ DESTINATION</span>
            </span>

            <select
              value={selectedVehicleId}
              onChange={(e) => setSelectedVehicleId(e.target.value)}
              className="w-full glass-input px-2.5 py-1.5 rounded-lg text-[10px] bg-cyber-bg cursor-pointer"
            >
              <option value="">Select Carrier to Analyze...</option>
              {vehicles.map(v => (
                <option key={v.vehicleId} value={v.vehicleId}>
                  {v.vehicleId} - {v.driverName} ({v.assignedOrders?.length || 0} orders)
                </option>
              ))}
            </select>

            {routeAnalysis && activeVehicle && (
              <div className="bg-white/5 border border-white/5 p-3 rounded-lg flex flex-col gap-1.5 font-mono text-[9px] mt-1">
                <div className="flex justify-between items-center text-cyber-muted">
                  <span>Source Depot:</span>
                  <span className="text-white font-bold">{routeAnalysis.source}</span>
                </div>
                <div className="flex justify-between items-center text-cyber-muted">
                  <span>Active Destinations:</span>
                  <span className="text-cyber-cyan font-bold">{routeAnalysis.destinationsCount} points en-route</span>
                </div>
                <div className="flex justify-between items-center text-cyber-muted">
                  <span>Proximity to Threat:</span>
                  <span className="text-white font-bold">{routeAnalysis.distToEpicenter} km</span>
                </div>
                <div className="flex justify-between items-center text-cyber-muted border-b border-white/5 pb-1">
                  <span>Hazard Intersection:</span>
                  <span className={`font-bold ${routeAnalysis.isHighRisk ? 'text-cyber-red animate-pulse' : 'text-cyber-emerald'}`}>
                    {routeAnalysis.isHighRisk ? '🚨 CRITICAL INTERSECT' : '✅ BYPASSED SAFE'}
                  </span>
                </div>
                <div className="flex flex-col text-cyber-muted pt-1">
                  <span>AI Route Advice:</span>
                  <span className="text-cyber-cyan font-semibold leading-normal mt-0.5">
                    {routeAnalysis.isHighRisk 
                      ? 'EPICENTER ZONE BLOCKED. Detouring vehicle en-route cargo.' 
                      : 'No path blockage. Maintenance corridor speed limit 60km/h.'}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Blocked Roads */}
          <div className="glass-panel border border-cyber-border rounded-xl p-4 flex flex-col gap-3">
            <span className="text-[10px] font-bold uppercase tracking-wider text-cyber-red flex items-center gap-1.5">
              <XCircle className="w-3.5 h-3.5 text-cyber-red" /> Blocked Roads
            </span>
            <div className="flex flex-col gap-2">
              {cfg.blockedRoads.map((road, i) => (
                <div key={i} className="flex items-center gap-2 text-[10px] font-mono bg-cyber-red/5 border border-cyber-red/15 rounded-lg px-3 py-2">
                  <XCircle className="w-3 h-3 text-cyber-red shrink-0" />
                  <span className="text-cyber-text">{road}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Safe Emergency Routes */}
          <div className="glass-panel border border-cyber-border rounded-xl p-4 flex flex-col gap-3">
            <span className="text-[10px] font-bold uppercase tracking-wider text-cyber-emerald flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-cyber-emerald" /> Safe Emergency Routes
            </span>
            <div className="flex flex-col gap-2">
              {cfg.safeRoutes.map((route, i) => (
                <div key={i} className="flex items-center gap-2 text-[10px] font-mono bg-cyber-emerald/5 border border-cyber-emerald/15 rounded-lg px-3 py-2">
                  <CheckCircle2 className="w-3 h-3 text-cyber-emerald shrink-0" />
                  <span className="text-cyber-text">{route}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* MIDDLE + RIGHT: Map */}
        <div className="lg:col-span-2 flex flex-col gap-3 min-h-[520px]">
          <span className="text-xs font-bold uppercase tracking-wider text-cyber-cyan flex items-center gap-1.5 px-1">
            <Navigation className="w-4 h-4 text-cyber-cyan animate-pulse" />
            Emergency Bypass Navigation Map
            {disasterMode && (
              <span className="ml-2 text-[9px] px-2 py-0.5 rounded-full bg-cyber-red/20 border border-cyber-red/30 text-cyber-red font-mono animate-pulse">
                DISASTER MODE ACTIVE
              </span>
            )}
          </span>
          <div className="flex-1 h-full">
            <LogisticsMap />
          </div>
        </div>
      </div>

      {/* SYSTEM RESPONSE — what happens when disaster mode is ON */}
      <div className="glass-panel border border-cyber-border rounded-xl p-5 flex flex-col gap-4">
        <span className="text-xs font-bold uppercase tracking-wider text-cyber-cyan flex items-center gap-1.5 border-b border-cyber-border pb-3">
          <Zap className="w-4 h-4 text-cyber-cyan animate-pulse" />
          System Response — What Happens When {selectedDisaster} Mode Activates
        </span>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Step 1 */}
          <div className="flex flex-col gap-3 p-4 rounded-xl bg-white/5 border border-white/5">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-cyber-red/15 border border-cyber-red/30 flex items-center justify-center text-cyber-red font-bold text-xs">1</div>
              <span className="text-xs font-bold text-cyber-text">Prioritize Critical Supplies</span>
            </div>
            <p className="text-[10px] text-cyber-muted leading-relaxed">
              All orders containing food, medicine, and vaccines are instantly escalated to <span className="text-cyber-red font-bold">Emergency priority</span> and moved to the front of the dispatch queue.
            </p>
            <div className="flex flex-wrap gap-2 mt-1">
              {cfg.supplyFocus.map(s => (
                <span key={s} className="flex items-center gap-1 text-[9px] px-2 py-1 rounded-full bg-cyber-red/10 border border-cyber-red/20 text-cyber-red font-mono font-bold">
                  {SUPPLY_ICONS[s]} {s}
                </span>
              ))}
            </div>
          </div>

          {/* Step 2 */}
          <div className="flex flex-col gap-3 p-4 rounded-xl bg-white/5 border border-white/5">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-cyber-orange/15 border border-cyber-orange/30 flex items-center justify-center text-cyber-orange font-bold text-xs">2</div>
              <span className="text-xs font-bold text-cyber-text">Avoid Blocked Roads</span>
            </div>
            <p className="text-[10px] text-cyber-muted leading-relaxed">
              The Quantum QAOA optimizer marks hazard coordinates as <span className="text-cyber-red font-bold">exclusion zones</span>. All routing matrices are recalculated to avoid:
            </p>
            <div className="flex flex-col gap-1 mt-1">
              {cfg.blockedRoads.slice(0, 2).map((r, i) => (
                <span key={i} className="text-[9px] font-mono text-cyber-red flex items-center gap-1">
                  <XCircle className="w-2.5 h-2.5 shrink-0" /> {r}
                </span>
              ))}
            </div>
          </div>

          {/* Step 3 */}
          <div className="flex flex-col gap-3 p-4 rounded-xl bg-white/5 border border-white/5">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-cyber-emerald/15 border border-cyber-emerald/30 flex items-center justify-center text-cyber-emerald font-bold text-xs">3</div>
              <span className="text-xs font-bold text-cyber-text">Generate Safe Routes</span>
            </div>
            <p className="text-[10px] text-cyber-muted leading-relaxed">
              Safe bypass corridors are computed and dispatched to all active vehicles. Drivers receive updated navigation in real time via the fleet telemetry channel.
            </p>
            <div className="flex flex-col gap-1 mt-1">
              {cfg.safeRoutes.slice(0, 2).map((r, i) => (
                <span key={i} className="text-[9px] font-mono text-cyber-emerald flex items-center gap-1">
                  <CheckCircle2 className="w-2.5 h-2.5 shrink-0" /> {r}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* PRIORITY WAYBILL MATRIX */}
      <div className="glass-panel border border-cyber-border rounded-xl p-5 flex flex-col gap-4">
        <span className="text-xs font-bold uppercase tracking-wider text-cyber-cyan border-b border-cyber-border pb-3 flex items-center gap-1.5">
          <Heart className="w-4 h-4 text-cyber-red animate-pulse" />
          Priority Supply Chain Waybills — Food, Medicine, Vaccines
        </span>

        <AnimatePresence mode="wait">
          {disasterMode ? (
            <motion.div
              key="active"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex flex-col gap-4"
            >
              {/* Emergency dispatch vehicles */}
              <div className="flex flex-col gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-cyber-cyan font-mono">
                  🚛 Emergency Dispatch Fleet
                </span>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {emergencyVehicles.map(v => (
                    <div key={v.vehicleId} className="bg-cyber-emerald/5 border border-cyber-emerald/20 p-3 rounded-lg flex items-center gap-3 font-mono text-[10px]">
                      <Truck className="w-4 h-4 text-cyber-emerald shrink-0" />
                      <div className="flex flex-col gap-0.5">
                        <span className="text-cyber-text font-bold">{v.vehicleId}</span>
                        <span className="text-cyber-muted">{v.driverName}</span>
                        <span className="text-cyber-emerald">Battery: {v.batteryLevel}% · {Math.round(v.remainingRangeKm)}km range</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Emergency queue */}
                <div className="flex flex-col gap-2">
                  <span className="text-[10px] text-cyber-red font-bold uppercase tracking-wide border-b border-cyber-red/20 pb-1 font-mono">
                    🚨 Escalated Supply Queue (Dispatching First)
                  </span>
                  <div className="max-h-52 overflow-y-auto pr-1 flex flex-col gap-2">
                    {emergencyOrders.length > 0 ? emergencyOrders.map(order => (
                      <div key={order.orderId} className="bg-cyber-red/5 border border-cyber-red/20 p-3 rounded-lg flex items-center justify-between font-mono text-[10px]">
                        <div className="flex items-center gap-2">
                          <Heart className="w-3.5 h-3.5 text-cyber-red shrink-0" />
                          <div className="flex flex-col gap-0.5">
                            <span className="text-cyber-text font-bold">{order.customerName}</span>
                            <span className="text-cyber-muted flex items-center gap-1">
                              <MapPin className="w-2.5 h-2.5" />{order.customerLocation?.address || 'Tamil Nadu'}
                            </span>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <span className="px-2 py-0.5 rounded bg-cyber-red/10 border border-cyber-red/30 text-cyber-red uppercase font-bold text-[9px]">
                            Emergency
                          </span>
                          <span className="text-[9px] text-cyber-emerald">Via safe route ✓</span>
                        </div>
                      </div>
                    )) : (
                      <div className="text-xs text-cyber-muted py-4 text-center">No emergency shipments queued.</div>
                    )}
                  </div>
                </div>

                {/* Standby queue */}
                <div className="flex flex-col gap-2">
                  <span className="text-[10px] text-cyber-muted font-bold uppercase tracking-wide border-b border-white/5 pb-1 font-mono">
                    📦 Standard Queue (On Standby)
                  </span>
                  <div className="max-h-52 overflow-y-auto pr-1 flex flex-col gap-2">
                    {standbyOrders.length > 0 ? standbyOrders.map(order => (
                      <div key={order.orderId} className="bg-white/5 border border-white/5 p-3 rounded-lg flex items-center justify-between font-mono text-[10px] opacity-60">
                        <div className="flex flex-col gap-0.5">
                          <span className="text-cyber-muted font-bold">{order.customerName}</span>
                          <span className="text-cyber-muted">Priority: {order.priority}</span>
                        </div>
                        <span className="px-2 py-0.5 rounded bg-white/5 border border-white/5 text-cyber-muted uppercase font-bold text-[9px]">
                          Standby
                        </span>
                      </div>
                    )) : (
                      <div className="text-xs text-cyber-muted py-4 text-center">No standard shipments.</div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="inactive"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col gap-4"
            >
              {/* Preview of what will happen */}
              <div className="flex items-center gap-3 p-4 rounded-xl bg-white/5 border border-white/5 text-xs text-cyber-muted">
                <TriangleAlert className="w-5 h-5 text-cyber-orange shrink-0" />
                <span>Standard network flow active. Activate <span className="text-cyber-red font-bold">{selectedDisaster} Mode</span> above to trigger emergency prioritization — food, medicine, and vaccines will be dispatched first via safe bypass routes.</span>
              </div>

              {/* Show what WILL be escalated */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="flex flex-col gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-cyber-orange font-mono">
                    Will be escalated to Emergency ↑
                  </span>
                  <div className="flex flex-col gap-2">
                    {orders.filter(o => /med|food|hospital|care|vaccine|pharma/i.test(o.customerName)).map(order => (
                      <div key={order.orderId} className="bg-cyber-orange/5 border border-cyber-orange/20 p-3 rounded-lg flex items-center justify-between font-mono text-[10px]">
                        <div className="flex items-center gap-2">
                          <ArrowRight className="w-3 h-3 text-cyber-orange shrink-0" />
                          <span className="text-cyber-text">{order.customerName}</span>
                        </div>
                        <span className="text-[9px] text-cyber-orange border border-cyber-orange/30 px-2 py-0.5 rounded">{order.priority} → Emergency</span>
                      </div>
                    ))}
                    {orders.filter(o => /med|food|hospital|care|vaccine|pharma/i.test(o.customerName)).length === 0 && (
                      <span className="text-xs text-cyber-muted">No matching orders currently.</span>
                    )}
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-cyber-muted font-mono">
                    Will remain on standby ↓
                  </span>
                  <div className="flex flex-col gap-2">
                    {standbyOrders.slice(0, 4).map(order => (
                      <div key={order.orderId} className="bg-white/5 border border-white/5 p-3 rounded-lg flex items-center justify-between font-mono text-[10px] opacity-50">
                        <span className="text-cyber-muted">{order.customerName}</span>
                        <span className="text-[9px] text-cyber-muted">{order.priority}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
export default DisasterMode;
