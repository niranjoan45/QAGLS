import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Activity, Cpu, AlertTriangle, CheckCircle2,
  RefreshCcw, Database, Truck, Zap, ArrowRight,
  Radio, ShieldCheck, RotateCcw
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useLogisticsStore } from '../store/logisticsStore';
import { LogisticsMap } from '../components/LogisticsMap';

const PHASES = [
  {
    key: 'Detect',
    step: 1,
    label: 'AI Detects Failure',
    icon: Radio,
    color: 'text-cyber-red',
    border: 'border-cyber-red/50',
    bg: 'bg-cyber-red/5',
    glow: 'shadow-red-glow',
    desc: 'IoT sensors flag engine shutdown. OBD fault code transmitted. GPS position locked.',
    surgeLabel: 'Demand Surge Detected',
    surgeDesc: 'Massive regional order spike flagged in active zone. Threshold breached.'
  },
  {
    key: 'Negotiate',
    step: 2,
    label: 'Scan Nearby Vehicles',
    icon: Zap,
    color: 'text-cyber-orange',
    border: 'border-cyber-orange/50',
    bg: 'bg-cyber-orange/5',
    glow: '',
    desc: 'System scans 30km radius for vehicles with available payload capacity.',
    surgeLabel: 'Scan Cross-Zone Capacity',
    surgeDesc: 'System checks neighboring hubs for idle vehicles to absorb overflow.'
  },
  {
    key: 'Optimize',
    step: 3,
    label: 'Quantum Re-routes',
    icon: Cpu,
    color: 'text-cyber-cyan',
    border: 'border-cyber-cyan/50',
    bg: 'bg-cyber-cyan/5',
    glow: 'shadow-cyan-glow',
    desc: 'QUBO/QAOA matrix recalculates all routes in seconds across candidate fleet.',
    surgeLabel: 'Quantum Load Balancing',
    surgeDesc: 'QUBO recalculates fleet assignment based on strict capacity thresholds.'
  },
  {
    key: 'Reassign',
    step: 4,
    label: 'Vehicles Take Over',
    icon: Truck,
    color: 'text-cyber-purple',
    border: 'border-cyber-purple/50',
    bg: 'bg-cyber-purple/5',
    glow: '',
    desc: 'Cargo waybills automatically dispatched to nearest available carriers.',
    surgeLabel: 'Cross-Zone Dispatch',
    surgeDesc: 'Neighboring vehicles immediately dispatched to handle the regional overflow.'
  },
  {
    key: 'Recover',
    step: 5,
    label: 'Network Restored',
    icon: ShieldCheck,
    color: 'text-cyber-emerald',
    border: 'border-cyber-emerald/50',
    bg: 'bg-cyber-emerald/5',
    glow: 'shadow-emerald-glow',
    desc: 'Fleet routing fully operational. Zero manual intervention required.',
    surgeLabel: 'Network Stabilized',
    surgeDesc: 'Surge absorbed successfully. Deliveries proceeding normally.'
  },
];

const PHASE_ORDER = ['Idle', 'Detect', 'Negotiate', 'Optimize', 'Reassign', 'Recover'];

export const SelfHealingSimulation: React.FC = () => {
  const { token } = useAuthStore();
  const { vehicles, incidents, fetchIncidents, fetchVehicles, fetchOrders, fetchWarehouses, wsLogs, connectWebSocket, activeIncidentPhase, activeIncidentData, activeIncidentMetrics } = useLogisticsStore();

  const [selectedVehicle, setSelectedVehicle] = useState('');
  const [loading, setLoading] = useState(false);
  const [localBrokenVehicle, setLocalBrokenVehicle] = useState<any>(null);
  const [localRescuers, setLocalRescuers] = useState<any[]>([]);
  const logEndRef = useRef<HTMLDivElement>(null);

  // Use WS data if available, fall back to local state
  const brokenVehicle = (activeIncidentData?.incidentType === 'Truck Breakdown'
    ? vehicles.find(v => v.vehicleId === activeIncidentData.vehicleId)
    : null) || localBrokenVehicle;

  const rescuers = (activeIncidentData?.rescuers?.length > 0
    ? activeIncidentData.rescuers
    : localRescuers);

  const isRoadClosure = activeIncidentData?.incidentType === 'Road Closure';
  const healingStage = activeIncidentPhase;

  const healingLogs = wsLogs.filter(log =>
    log.includes('[DETECT]') || log.includes('[NEGOTIATE]') ||
    log.includes('[OPTIMIZE]') || log.includes('[REASSIGN]') || log.includes('[RECOVER]')
  );

  useEffect(() => {
    if (token) {
      fetchIncidents(token);
      fetchVehicles(token);
      fetchOrders(token);
      fetchWarehouses(token);
      connectWebSocket();
    }
  }, [token]);


  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [healingLogs]);

  // Poll incidents every 3s during active simulation
  useEffect(() => {
    if (!token || healingStage === 'Idle') return;
    const interval = setInterval(() => fetchIncidents(token), 3000);
    return () => clearInterval(interval);
  }, [token, healingStage]);

  const activeVehicles = vehicles.filter(v => v.status !== 'Breakdown');
  const currentPhaseIdx = PHASE_ORDER.indexOf(healingStage);
  const isRunning = healingStage !== 'Idle' && healingStage !== 'Recover';
  const isDone = healingStage === 'Recover';

  const triggerBreakdown = async (vid: string = selectedVehicle) => {
    if (!token || !vid) return;
    // Set local state immediately for instant UI feedback
    const v = vehicles.find(x => x.vehicleId === vid);
    if (v) setLocalBrokenVehicle(v);
    const others = vehicles.filter(x => x.vehicleId !== vid && x.status !== 'Breakdown').slice(0, 2);
    setLocalRescuers(others);
    setLoading(true);
    try {
      const res = await fetch(`/api/v1/simulation/simulate/breakdown?vehicle_id=${vid}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setTimeout(() => { fetchVehicles(token); fetchOrders(token); fetchIncidents(token); }, 500);
      }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const triggerRoadClosure = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const payload = { latitude: 11.1271, longitude: 78.6569, address: 'NH-44 Blockage near Salem, Tamil Nadu' };
      const res = await fetch('/api/v1/simulation/simulate/road-closure', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload)
      });
      if (res.ok) fetchIncidents(token);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const resetSimulation = () => {
    setSelectedVehicle('');
    setLocalBrokenVehicle(null);
    setLocalRescuers([]);
    if (token) { fetchVehicles(token); fetchOrders(token); fetchIncidents(token); }
  };

  const triggerRandomBreakdown = () => {
    const available = vehicles.filter(v => v.status !== 'Breakdown');
    if (available.length > 0) {
      const randomVehicle = available[Math.floor(Math.random() * available.length)];
      triggerBreakdown(randomVehicle.vehicleId);
    } else {
      console.warn("No healthy vehicles available to break down.");
    }
  };

  const triggerDemandSurge = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch('/api/v1/simulation/simulate/demand-surge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        // Websocket will handle the remaining logs and phases
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full max-w-[1400px] mx-auto pb-10">
      {/* HEADER */}
      <div className="flex items-center justify-between border-b border-cyber-border pb-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold tracking-tight text-cyber-text">Self-Healing Logistics Network</h1>
          <p className="text-xs text-cyber-muted font-medium">
            Truck breaks down → AI detects → Quantum recalculates routes → Nearby vehicles automatically take over.
          </p>
        </div>
        {(isRunning || isDone) && (
          <button onClick={resetSimulation} className="flex items-center gap-1.5 text-xs text-cyber-muted hover:text-cyber-cyan border border-cyber-border px-3 py-1.5 rounded-lg transition-colors">
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        )}
      </div>

      {/* STORY BANNER */}
      <div className="glass-panel border border-cyber-border rounded-xl p-5 flex flex-col gap-3">
        <div className="flex items-center gap-3 text-xs text-cyber-muted font-mono">
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400">
            <Truck className="w-4 h-4" />
            <span>Today: Human manually reassigns deliveries</span>
          </div>
          <ArrowRight className="w-4 h-4 text-cyber-border shrink-0" />
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-cyber-cyan/10 border border-cyber-cyan/20 text-cyber-cyan">
            <Cpu className="w-4 h-4 animate-pulse" />
            <span>Future: AI detects → Quantum re-routes → Vehicles auto-takeover</span>
          </div>
        </div>
      </div>

      {/* LIVE MINI-MAP */}
      <div className="glass-panel border border-cyber-border rounded-xl p-2 w-full" style={{ height: '400px' }}>
        <LogisticsMap selectedVehicleId={selectedVehicle || undefined} />
      </div>

      {/* INJECT CONTROLS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass-panel border border-cyber-border rounded-xl p-5 flex flex-col gap-4">
          <span className="text-xs font-bold uppercase tracking-wider text-cyber-red flex items-center gap-1.5 border-b border-cyber-border pb-3">
            <AlertTriangle className="w-4 h-4 text-cyber-red animate-pulse" />
            Inject Vehicle Hardware Failure
          </span>
          <p className="text-xs text-cyber-muted leading-relaxed">
            Simulate a truck motor fault. The vehicle halts, IoT sensors flag the failure, and the AI autonomously reassigns all its deliveries to nearby vehicles — no human needed.
          </p>
          <div className="flex gap-3 mt-auto">
            <select
              value={selectedVehicle}
              onChange={(e) => setSelectedVehicle(e.target.value)}
              className="flex-1 glass-input px-3.5 py-2.5 rounded-lg text-xs bg-cyber-bg appearance-none cursor-pointer"
            >
              <option value="">Select En Route Carrier...</option>
              {activeVehicles.map(v => (
                <option key={v.vehicleId} value={v.vehicleId}>
                  {v.vehicleId} — {v.driverName} ({v.assignedOrders.length} orders)
                </option>
              ))}
            </select>
            <button
              onClick={() => triggerBreakdown(selectedVehicle)}
              disabled={loading || !selectedVehicle || isRunning}
              className="glass-button-cyan px-4 py-2.5 rounded-lg font-bold text-xs tracking-wider disabled:opacity-50 whitespace-nowrap"
            >
              {loading ? 'Injecting...' : 'INJECT FAILURE'}
            </button>
          </div>
        </div>

        <div className="glass-panel border border-cyber-border rounded-xl p-5 flex flex-col gap-4">
          <span className="text-xs font-bold uppercase tracking-wider text-cyber-purple flex items-center gap-1.5 border-b border-cyber-border pb-3">
            <Cpu className="w-4 h-4 text-cyber-purple" />
            Random Chaos Injection
          </span>
          <p className="text-xs text-cyber-muted leading-relaxed">
            Automatically scan the network and randomly select one of the healthy active vehicles to suffer a critical hardware failure. The system will then instantly begin the 5-step Quantum Self-Healing matrix.
          </p>
          <button
            onClick={triggerRandomBreakdown}
            disabled={loading || isRunning}
            className="w-full mt-auto py-2.5 rounded-lg glass-button-purple font-bold text-xs tracking-wider disabled:opacity-50"
          >
            SCAN & INJECT RANDOM FAILURE
          </button>
        </div>

        <div className="glass-panel border border-cyber-border rounded-xl p-5 flex flex-col gap-4">
          <span className="text-xs font-bold uppercase tracking-wider text-cyber-cyan flex items-center gap-1.5 border-b border-cyber-border pb-3">
            <Zap className="w-4 h-4 text-cyber-cyan" />
            Cross-Zone Load Balancing
          </span>
          <p className="text-xs text-cyber-muted leading-relaxed">
            Trigger a massive localized demand surge. The local fleet will instantly max out its capacity, forcing the Quantum QUBO matrix to automatically allocate idle vehicles from neighboring zones to help.
          </p>
          <button
            onClick={triggerDemandSurge}
            disabled={loading || isRunning}
            className="w-full mt-auto py-2.5 rounded-lg glass-button-cyan font-bold text-xs tracking-wider disabled:opacity-50"
          >
            INJECT DEMAND SURGE
          </button>
        </div>
      </div>

      {/* PIPELINE STEPPER */}
      <div className="glass-panel border border-cyber-border rounded-xl p-6 flex flex-col gap-5">
        <span className="text-xs font-bold uppercase tracking-wider text-cyber-cyan flex items-center gap-1.5 border-b border-cyber-border pb-3">
          <Cpu className="w-4 h-4 text-cyber-cyan" />
          Autonomous Healing Pipeline
        </span>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-3 mt-1">
          {PHASES.map((phase) => {
            const phaseIdx = PHASE_ORDER.indexOf(phase.key);
            const isActive = healingStage === phase.key;
            const isCompleted = currentPhaseIdx > phaseIdx && healingStage !== 'Idle';
            const Icon = phase.icon;

            return (
              <motion.div
                key={phase.key}
                animate={isActive ? { scale: [1, 1.02, 1] } : {}}
                transition={{ repeat: Infinity, duration: 1.5 }}
                className={`p-4 rounded-xl border flex flex-col gap-2 transition-all duration-500 ${
                  isActive
                    ? `${phase.border} ${phase.bg} ${phase.glow}`
                    : isCompleted
                      ? 'border-cyber-emerald/30 bg-cyber-emerald/5'
                      : 'border-cyber-border opacity-40'
                }`}
              >
                <div className="flex items-center gap-2">
                  {isCompleted ? (
                    <CheckCircle2 className="w-5 h-5 shrink-0 text-cyber-emerald" />
                  ) : (
                    <Icon className={`w-5 h-5 shrink-0 ${isActive ? phase.color : 'text-cyber-muted'} ${isActive ? 'animate-pulse' : ''}`} />
                  )}
                  <span className={`text-[11px] font-bold ${isActive ? phase.color : isCompleted ? 'text-cyber-emerald' : 'text-cyber-muted'}`}>
                    {phase.step}. {activeIncidentData?.incidentType === 'Demand Surge' ? (phase.surgeLabel || phase.label) : phase.label}
                  </span>
                </div>
                <span className="text-[10px] text-cyber-muted leading-relaxed">
                  {activeIncidentData?.incidentType === 'Demand Surge' ? (phase.surgeDesc || phase.desc) : phase.desc}
                </span>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* BEFORE / AFTER VEHICLE CARDS OR ROAD CLOSURE CARDS */}
      <AnimatePresence>
        {(brokenVehicle || rescuers.length > 0 || isRoadClosure) && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="glass-panel border border-cyber-border rounded-xl p-5 flex flex-col gap-4 relative"
          >
            {healingStage === 'Optimize' && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 bg-black/80 border border-cyber-cyan p-4 rounded-xl shadow-cyan-glow flex flex-col items-center gap-2"
              >
                <div className="flex items-center gap-2 text-cyber-cyan font-bold mb-1">
                  <Cpu className="w-5 h-5 animate-spin" />
                  QUANTUM QAOA SOLVER ACTIVE
                </div>
                <div className="flex gap-6 text-[10px] font-mono">
                  <div className="flex flex-col items-center">
                    <span className="text-cyber-muted">Classical VRP</span>
                    <span className="text-cyber-red line-through text-lg">~{activeIncidentMetrics?.classical_time_ms || 4200} ms</span>
                  </div>
                  <div className="flex flex-col items-center">
                    <span className="text-cyber-muted">Quantum Speed</span>
                    <span className="text-cyber-emerald font-bold text-lg animate-pulse">{activeIncidentMetrics?.quantum_time_ms || 1.2} ms</span>
                  </div>
                </div>
              </motion.div>
            )}

            <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 border-b border-cyber-border pb-3">
              {isRoadClosure ? (
                <><RefreshCcw className="w-4 h-4 text-cyber-orange" /><span className="text-cyber-orange">Route Network — Before & After</span></>
              ) : (
                <><Truck className="w-4 h-4 text-cyber-purple" /><span className="text-cyber-purple">Vehicle Takeover — Before & After</span></>
              )}
            </span>

            <div className={`grid grid-cols-1 md:grid-cols-3 gap-4 items-start ${healingStage === 'Optimize' ? 'opacity-30 blur-sm pointer-events-none' : 'transition-all duration-500'}`}>
              {/* BEFORE */}
              {isRoadClosure ? (
                <div className="p-4 rounded-xl border border-cyber-orange/40 bg-cyber-orange/5 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-cyber-orange font-mono">NH-44 Corridor</span>
                    <span className="text-[9px] px-2 py-0.5 rounded-full bg-cyber-red/15 border border-cyber-red/30 text-cyber-red font-bold uppercase animate-pulse">
                      {isDone ? 'Blocked' : 'Collapsing...'}
                    </span>
                  </div>
                  <div className="text-[10px] text-cyber-muted font-mono flex flex-col gap-1">
                    <span>Coordinates: <span className="text-cyber-text">11.1271, 78.6569</span></span>
                    <span>Status: <span className="text-cyber-red font-bold">Impassable (Flood)</span></span>
                    <span>Affected Routes: <span className="text-cyber-red font-bold">14 active trucks</span></span>
                  </div>
                  <div className="text-[9px] text-cyber-red font-mono bg-cyber-red/10 border border-cyber-red/20 rounded px-2 py-1.5">
                    CRITICAL: 28 Deliveries Stranded
                  </div>
                </div>
              ) : brokenVehicle && (
                <div className="p-4 rounded-xl border border-cyber-red/40 bg-cyber-red/5 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-cyber-red font-mono">{brokenVehicle.vehicleId}</span>
                    <span className="text-[9px] px-2 py-0.5 rounded-full bg-cyber-red/15 border border-cyber-red/30 text-cyber-red font-bold uppercase animate-pulse">
                      {isDone ? 'Breakdown' : 'Failing...'}
                    </span>
                  </div>
                  <div className="text-[10px] text-cyber-muted font-mono flex flex-col gap-1">
                    <span>Driver: <span className="text-cyber-text">{brokenVehicle.driverName}</span></span>
                    <span>Orders: <span className="text-cyber-red font-bold">{brokenVehicle.assignedOrders.length} stranded</span></span>
                    <span>Health: <span className="text-cyber-red font-bold">12% (Critical)</span></span>
                    <span>Engine Temp: <span className="text-cyber-red font-bold">115°C ⚠</span></span>
                  </div>
                  <div className="text-[9px] text-cyber-red font-mono bg-cyber-red/10 border border-cyber-red/20 rounded px-2 py-1.5">
                    OBD Fault: P0A80 — Drive Motor Failure
                  </div>
                </div>
              )}

              {/* Arrow */}
              <div className="flex items-center justify-center">
                <div className="flex flex-col items-center gap-2 text-cyber-cyan">
                  <ArrowRight className="w-8 h-8 animate-pulse" />
                  <span className="text-[9px] font-mono text-cyber-muted text-center">Quantum QAOA<br/>{isRoadClosure ? 'recalculates paths' : 'redistributes cargo'}</span>
                </div>
              </div>

              {/* AFTER */}
              <div className="flex flex-col gap-3">
                {isRoadClosure ? (
                  <div className="p-4 rounded-xl border border-cyber-emerald/40 bg-cyber-emerald/5 flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-cyber-emerald font-mono">Bypass Matrix</span>
                      <span className="text-[9px] px-2 py-0.5 rounded-full bg-cyber-emerald/15 border border-cyber-emerald/30 text-cyber-emerald font-bold uppercase">
                        {isDone ? 'Active' : 'Standby'}
                      </span>
                    </div>
                    <div className="text-[10px] text-cyber-muted font-mono flex flex-col gap-1">
                      <span>New Routes: <span className="text-cyber-emerald font-bold">14 computed</span></span>
                      <span>Delay Added: <span className="text-cyber-orange font-bold">+18 mins avg</span></span>
                    </div>
                    {isDone && (
                      <div className="text-[9px] text-cyber-emerald font-mono bg-cyber-emerald/10 border border-cyber-emerald/20 rounded px-2 py-1.5">
                        ✓ All 28 deliveries successfully rerouted via SH-79
                      </div>
                    )}
                  </div>
                ) : rescuers.map((rv: any) => (
                  <div key={rv.vehicleId} className="p-4 rounded-xl border border-cyber-emerald/40 bg-cyber-emerald/5 flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-cyber-emerald font-mono">{rv.vehicleId}</span>
                      <span className="text-[9px] px-2 py-0.5 rounded-full bg-cyber-emerald/15 border border-cyber-emerald/30 text-cyber-emerald font-bold uppercase">
                        {isDone ? 'En Route' : 'Standby'}
                      </span>
                    </div>
                    <div className="text-[10px] text-cyber-muted font-mono flex flex-col gap-1">
                      <span>Driver: <span className="text-cyber-text">{rv.driverName}</span></span>
                      <span>Capacity: <span className="text-cyber-emerald font-bold">{rv.capacity - rv.currentLoad} kg free</span></span>
                      <span>Battery: <span className="text-cyber-cyan font-bold">{rv.batteryLevel}%</span></span>
                    </div>
                    {isDone && (
                      <div className="text-[9px] text-cyber-emerald font-mono bg-cyber-emerald/10 border border-cyber-emerald/20 rounded px-2 py-1.5">
                        ✓ Inherited {brokenVehicle?.assignedOrders?.length || 0} orders — En route
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* LOGS + INCIDENTS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Live terminal */}
        <div className="lg:col-span-2 glass-panel border border-cyber-border rounded-xl p-5 flex flex-col gap-4">
          <span className="text-xs font-bold uppercase tracking-wider text-cyber-purple flex items-center gap-1.5 border-b border-cyber-border pb-3">
            <Activity className="w-4 h-4 text-cyber-purple" />
            Live Self-Healing Terminal
            {isRunning && <span className="ml-auto w-2 h-2 rounded-full bg-cyber-cyan animate-ping" />}
          </span>
          <div className="h-56 overflow-y-auto bg-black/45 border border-white/5 rounded-lg p-4 font-mono text-[10px] leading-relaxed flex flex-col gap-2">
            {healingLogs.length > 0 ? (
              <>
                {healingLogs.map((log, i) => {
                  const color = log.includes('[DETECT]') ? 'text-red-400'
                    : log.includes('[NEGOTIATE]') ? 'text-orange-400'
                    : log.includes('[OPTIMIZE]') ? 'text-cyber-cyan'
                    : log.includes('[REASSIGN]') ? 'text-cyber-purple'
                    : log.includes('[RECOVER]') ? 'text-cyber-emerald'
                    : 'text-cyber-text';
                  return <div key={i} className={color}>{log}</div>;
                })}
                <div ref={logEndRef} />
              </>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-cyber-muted gap-2 text-center">
                <Radio className="w-6 h-6 animate-pulse" />
                <span>Uplink active. Select a vehicle and inject a failure to begin simulation.</span>
              </div>
            )}
          </div>
        </div>

        {/* Incident ledger */}
        <div className="glass-panel border border-cyber-border rounded-xl p-5 flex flex-col gap-4">
          <span className="text-xs font-bold uppercase tracking-wider text-cyber-cyan flex items-center gap-1.5 border-b border-cyber-border pb-3">
            <Database className="w-4 h-4 text-cyber-cyan" />
            Incident Ledger
          </span>
          <div className="flex-1 overflow-y-auto max-h-56 pr-1 flex flex-col gap-3 font-mono text-[10px]">
            {incidents.length > 0 ? (
              incidents.map(inc => (
                <div key={inc.incidentId} className="bg-white/5 border border-white/5 p-3 rounded-lg flex flex-col gap-1.5">
                  <div className="flex items-center justify-between font-bold">
                    <span className="text-cyber-text">{inc.incidentId}</span>
                    <span className="text-cyber-emerald text-[9px]">✓ Resolved</span>
                  </div>
                  <span className="text-cyber-muted">{inc.incidentType}</span>
                  <span className="text-[9px] text-cyber-muted">{new Date(inc.createdAt).toLocaleString()}</span>
                  <div className="text-[9px] text-cyber-cyan border-t border-white/5 pt-1.5 mt-0.5">
                    Delay avoided: <span className="font-bold text-white">{inc.delayAvoidedMinutes} min</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="h-full flex items-center justify-center text-cyber-muted text-xs text-center py-10">
                No incidents recorded yet.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
export default SelfHealingSimulation;
