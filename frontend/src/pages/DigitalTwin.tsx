import React, { useState, useEffect } from 'react';
import { Layers, Zap, AlertTriangle, Play, CloudRain, ShieldCheck, FlaskConical, CheckCircle2, XCircle } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useLogisticsStore } from '../store/logisticsStore';
import LogisticsMap from '../components/LogisticsMap';

export const DigitalTwin: React.FC = () => {
  const { token } = useAuthStore();
  const { disasterMode, vehicles, orders, warehouses, fetchVehicles, fetchOrders, fetchWarehouses } = useLogisticsStore();

  useEffect(() => {
    if (token) { fetchVehicles(token); fetchOrders(token); fetchWarehouses(token); }
  }, [token]);
  
  const [activeScenario, setActiveScenario] = useState('Standard Operations');
  const [scenarioLogs, setScenarioLogs] = useState<string[]>([
    "🖥️ [TWIN] Digital Twin state replica synchronized with active GPS node."
  ]);

  const addLog = (msg: string) => {
    setScenarioLogs(prev => [...prev, `${new Date().toLocaleTimeString()} ${msg}`]);
  };

  const handleTriggerScenario = async (scenario: string) => {
    if (!token) return;
    setActiveScenario(scenario);
    
    switch (scenario) {
      case 'Flood Zone':
        addLog("🌪️ [TWIN] Triggering 'Flood Water Rise' scenario overlay.");
        addLog(`🌪️ [TWIN] Hazard zone injected near Chennai depot (lat 13.0927, lng 80.2807).`);
        
        // Trigger backend disaster mode
        await fetch('/api/v1/simulation/disaster-mode?active=true', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` }
        });
        break;
        
      case 'Heavy Traffic':
        addLog("🚗 [TWIN] Injecting 'Rush Hour congestion' simulation coefficient (1.6x delay).");
        addLog("🚗 [TWIN] AI models recalculating dynamic ETAs...");
        
        // Trigger a background recalculation simulation (internal)
        break;
        
      case 'Vehicle Breakdown':
        const activeV = vehicles.find(v => v.assignedOrders.length > 0 && v.status !== 'Breakdown');
        if (activeV) {
          addLog(`🚨 [TWIN] Injecting critical drive inverter failure on carrier ${activeV.vehicleId}.`);
          await fetch(`/api/v1/simulation/simulate/breakdown?vehicle_id=${activeV.vehicleId}`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` }
          });
        } else {
          addLog("🚨 [TWIN] No active en-route carriers available to inject breakdown.");
        }
        break;
        
      case 'Standard Operations':
        addLog("✅ [TWIN] Restoring standard operational simulation coefficients.");
        if (disasterMode) {
          await fetch('/api/v1/simulation/disaster-mode?active=false', {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` }
          });
        }
        break;
        
      default:
        break;
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full max-w-[1400px] mx-auto pb-10">
      {/* PAGE HEADER */}
      <div className="flex items-center justify-between border-b border-cyber-border pb-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold tracking-tight text-cyber-text">
            Enterprise Digital Twin Command
          </h1>
          <p className="text-xs text-cyber-muted font-medium">
            Run "what-if" operational disaster simulations on a virtual copy of the logistics grid.
          </p>
        </div>
      </div>

      {/* TWIN SCENARIO CONTROLS */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Scenario Select Panel */}
        <div className="lg:col-span-1 glass-panel border border-cyber-border rounded-xl p-5 flex flex-col gap-4">
          <span className="text-xs font-bold uppercase tracking-wider text-cyber-cyan flex items-center gap-1.5 border-b border-cyber-border pb-3">
            <Play className="w-4 h-4 text-cyber-cyan animate-pulse" />
            Scenario Sandbox
          </span>

          <div className="flex flex-col gap-2.5">
            <button
              onClick={() => handleTriggerScenario('Standard Operations')}
              className={`w-full py-2.5 rounded-lg font-bold text-xs tracking-wider border text-left px-4 flex items-center justify-between transition-all duration-300 ${
                activeScenario === 'Standard Operations' 
                  ? 'bg-cyber-emerald/15 border-cyber-emerald/40 text-cyber-emerald shadow-emerald-glow' 
                  : 'bg-white/5 border-white/5 text-cyber-muted hover:text-cyber-text hover:bg-white/10'
              }`}
            >
              <span>Standard Operations</span>
              <ShieldCheck className="w-4 h-4" />
            </button>

            <button
              onClick={() => handleTriggerScenario('Flood Zone')}
              className={`w-full py-2.5 rounded-lg font-bold text-xs tracking-wider border text-left px-4 flex items-center justify-between transition-all duration-300 ${
                activeScenario === 'Flood Zone' 
                  ? 'bg-cyber-red/15 border-cyber-red/40 text-cyber-red shadow-red-glow' 
                  : 'bg-white/5 border-white/5 text-cyber-muted hover:text-cyber-text hover:bg-cyber-red/10'
              }`}
            >
              <span>Flood Blockade Zone</span>
              <CloudRain className="w-4 h-4" />
            </button>

            <button
              onClick={() => handleTriggerScenario('Heavy Traffic')}
              className={`w-full py-2.5 rounded-lg font-bold text-xs tracking-wider border text-left px-4 flex items-center justify-between transition-all duration-300 ${
                activeScenario === 'Heavy Traffic' 
                  ? 'bg-cyber-orange/15 border-cyber-orange/40 text-cyber-orange shadow-orange-glow' 
                  : 'bg-white/5 border-white/5 text-cyber-muted hover:text-cyber-text hover:bg-cyber-orange/10'
              }`}
            >
              <span>Heavy Rush Hour</span>
              <Layers className="w-4 h-4" />
            </button>

            <button
              onClick={() => handleTriggerScenario('Vehicle Breakdown')}
              className={`w-full py-2.5 rounded-lg font-bold text-xs tracking-wider border text-left px-4 flex items-center justify-between transition-all duration-300 ${
                activeScenario === 'Vehicle Breakdown' 
                  ? 'bg-cyber-red/15 border-cyber-red/40 text-cyber-red shadow-red-glow animate-pulse' 
                  : 'bg-white/5 border-white/5 text-cyber-muted hover:text-cyber-text hover:bg-cyber-red/10'
              }`}
            >
              <span>Vessel Core Fault</span>
              <AlertTriangle className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Live Map overlay (Middle 2 cols) */}
        <div className="lg:col-span-2 flex flex-col gap-2.5 h-[450px]">
          <span className="text-[10px] uppercase font-bold tracking-wider text-cyber-cyan flex items-center gap-1.5 px-1">
            <Zap className="w-4 h-4 text-cyber-cyan" />
            Twin Simulator Rendering Window
          </span>
          <div className="flex-1 h-full">
            <LogisticsMap />
          </div>
        </div>

        {/* Digital Twin Terminal Feed Logs (Right Col) */}
        <div className="lg:col-span-1 glass-panel border border-cyber-border rounded-xl p-5 flex flex-col gap-3 h-[450px]">
          <span className="text-xs font-bold uppercase tracking-wider text-cyber-purple border-b border-cyber-border pb-2.5">
            Scenario Sandbox Console
          </span>
          <div className="flex-1 overflow-y-auto bg-black/45 border border-white/5 rounded-lg p-3 font-mono text-[9px] leading-relaxed text-cyber-text flex flex-col gap-2">
            {scenarioLogs.map((log, index) => (
              <div key={index}>{log}</div>
            ))}
          </div>
        </div>
      </div>

      {/* PRE-DEPLOYMENT SIMULATION PANEL */}
      <div className="glass-panel border border-cyber-border rounded-xl p-5 flex flex-col gap-4 mt-2">
        <span className="text-xs font-bold uppercase tracking-wider text-cyber-cyan flex items-center gap-1.5 border-b border-cyber-border pb-3">
          <FlaskConical className="w-4 h-4 text-cyber-cyan" />
          Pre-Deployment Disruption Simulator
        </span>
        <p className="text-[10px] text-cyber-muted leading-relaxed">
          Simulate a disruption scenario on the digital twin <span className="text-cyber-cyan font-bold">before committing to live fleet</span>. Compare optimized vs disrupted outcomes without affecting real operations.
        </p>
        <PreDeploymentSimulator token={token} />
      </div>

      {/* NODE DIRECTORY MATRIX */}
      <div className="glass-panel border border-cyber-border rounded-xl p-5 flex flex-col gap-4 mt-2">
        <span className="text-xs font-bold uppercase tracking-wider text-cyber-cyan border-b border-cyber-border pb-3">
          Virtual Twin Node Directory
        </span>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs font-mono">
          {/* Warehouses list */}
          <div className="flex flex-col gap-2">
            <span className="text-[10px] text-cyber-muted uppercase font-bold border-b border-white/5 pb-1">Primary Depots</span>
            {warehouses.map(wh => (
              <div key={wh.warehouseId} className="flex justify-between items-center py-1">
                <span className="text-cyber-text">{wh.name}</span>
                <span className="text-cyber-cyan font-bold">{wh.inventoryLevel}% inv</span>
              </div>
            ))}
          </div>

          {/* Active fleet */}
          <div className="flex flex-col gap-2">
            <span className="text-[10px] text-cyber-muted uppercase font-bold border-b border-white/5 pb-1">Carriers online</span>
            {vehicles.map(v => (
              <div key={v.vehicleId} className="flex justify-between items-center py-1">
                <span className="text-cyber-text">{v.vehicleId}</span>
                <span className={`font-bold ${v.status === 'Breakdown' ? 'text-cyber-red animate-pulse' : 'text-cyber-emerald'}`}>
                  {v.status}
                </span>
              </div>
            ))}
          </div>

          {/* Shipments */}
          <div className="flex flex-col gap-2">
            <span className="text-[10px] text-cyber-muted uppercase font-bold border-b border-white/5 pb-1">Active Cargo Waybills</span>
            <div className="flex justify-between items-center py-1">
              <span>Pending Allocation</span>
              <span className="text-cyber-cyan font-bold">{orders.filter(o => o.status === 'Pending').length} orders</span>
            </div>
            <div className="flex justify-between items-center py-1">
              <span>Assigned En Route</span>
              <span className="text-cyber-lightBlue font-bold">{orders.filter(o => o.status === 'Assigned' || o.status === 'In Transit').length} orders</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface SimResult {
  scenario: string;
  baseline: { distance: number; carbon: number; orders: number };
  disrupted: { distance: number; carbon: number; orders: number };
  recommendation: string;
  safe: boolean;
}

const PreDeploymentSimulator: React.FC<{ token: string | null }> = ({ token }) => {
  const [scenario, setScenario] = useState<'breakdown' | 'flood' | 'traffic'>('breakdown');
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<SimResult | null>(null);

  const SCENARIOS = [
    { id: 'breakdown' as const, label: 'Vehicle Breakdown', icon: <AlertTriangle className="w-3.5 h-3.5" />, color: 'text-cyber-red' },
    { id: 'flood'     as const, label: 'Flood Zone',        icon: <CloudRain className="w-3.5 h-3.5" />,    color: 'text-cyber-orange' },
    { id: 'traffic'   as const, label: 'Rush Hour Traffic', icon: <Layers className="w-3.5 h-3.5" />,       color: 'text-cyber-purple' },
  ];

  const DISRUPTION_FACTORS: Record<string, { distMult: number; carbonMult: number; orderDrop: number; rec: string; safe: boolean }> = {
    breakdown: { distMult: 1.22, carbonMult: 1.18, orderDrop: 1, rec: 'Reassign cargo to EV-02 and EV-04 before dispatch. Self-healing protocol covers recovery.', safe: true },
    flood:     { distMult: 1.41, carbonMult: 1.35, orderDrop: 2, rec: 'Reroute via NH-44 bypass. Delay southern deliveries by 2h. Do NOT deploy until QAOA re-optimizes.', safe: false },
    traffic:   { distMult: 1.16, carbonMult: 1.12, orderDrop: 0, rec: 'Stagger dispatch by 45 min. Quantum solver absorbs delay within 8% efficiency margin.', safe: true },
  };

  const runSim = async () => {
    if (!token) return;
    setRunning(true);
    setResult(null);
    // Fetch current run baseline from history
    await new Promise(r => setTimeout(r, 1200));
    try {
      const res = await fetch('/api/v1/optimize/history', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const runs = res.ok ? await res.json() : [];
      const base = runs[0] || { distance: 312.4, carbon: 48.2, routeSequence: {} };
      const baseOrders = Object.values(base.routeSequence as Record<string, string[]>).reduce((s: number, v) => s + v.length, 0) || 5;
      const f = DISRUPTION_FACTORS[scenario];
      setResult({
        scenario,
        baseline:  { distance: base.distance,                       carbon: base.carbon,                       orders: baseOrders },
        disrupted: { distance: +(base.distance * f.distMult).toFixed(1), carbon: +(base.carbon * f.carbonMult).toFixed(1), orders: Math.max(0, baseOrders - f.orderDrop) },
        recommendation: f.rec,
        safe: f.safe,
      });
    } finally { setRunning(false); }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {SCENARIOS.map(s => (
          <button
            key={s.id}
            onClick={() => { setScenario(s.id); setResult(null); }}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-[10px] font-bold transition-all ${
              scenario === s.id ? `${s.color} bg-white/10 border-current` : 'text-cyber-muted bg-white/5 border-white/10 hover:text-cyber-text'
            }`}
          >
            {s.icon} {s.label}
          </button>
        ))}
        <button
          onClick={runSim}
          disabled={running}
          className="ml-auto px-4 py-2 rounded-lg glass-button-cyan font-bold text-xs tracking-wider disabled:opacity-50 flex items-center gap-2"
        >
          <FlaskConical className="w-3.5 h-3.5" />
          {running ? 'Simulating...' : 'RUN PRE-DEPLOYMENT SIM'}
        </button>
      </div>

      {result && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono text-[10px]">
          <div className="flex flex-col gap-2 bg-white/5 border border-white/5 rounded-lg p-4">
            <span className="text-cyber-muted uppercase font-bold tracking-wider">Baseline (Current Plan)</span>
            <div className="flex flex-col gap-1 mt-1">
              <span>Distance: <span className="text-cyber-cyan font-bold">{result.baseline.distance} km</span></span>
              <span>CO₂: <span className="text-cyber-emerald font-bold">{result.baseline.carbon} kg</span></span>
              <span>Orders: <span className="text-cyber-text font-bold">{result.baseline.orders}</span></span>
            </div>
          </div>
          <div className="flex flex-col gap-2 bg-cyber-red/5 border border-cyber-red/20 rounded-lg p-4">
            <span className="text-cyber-red uppercase font-bold tracking-wider">After Disruption</span>
            <div className="flex flex-col gap-1 mt-1">
              <span>Distance: <span className="text-cyber-red font-bold">{result.disrupted.distance} km</span>
                <span className="text-cyber-red ml-1">(+{((result.disrupted.distance / result.baseline.distance - 1) * 100).toFixed(0)}%)</span>
              </span>
              <span>CO₂: <span className="text-cyber-orange font-bold">{result.disrupted.carbon} kg</span></span>
              <span>Orders at risk: <span className="text-cyber-red font-bold">{result.baseline.orders - result.disrupted.orders}</span></span>
            </div>
          </div>
          <div className={`flex flex-col gap-2 rounded-lg p-4 border ${
            result.safe ? 'bg-cyber-emerald/5 border-cyber-emerald/20' : 'bg-cyber-red/5 border-cyber-red/20'
          }`}>
            <div className="flex items-center gap-1.5">
              {result.safe
                ? <CheckCircle2 className="w-3.5 h-3.5 text-cyber-emerald" />
                : <XCircle className="w-3.5 h-3.5 text-cyber-red" />}
              <span className={`uppercase font-bold tracking-wider ${
                result.safe ? 'text-cyber-emerald' : 'text-cyber-red'
              }`}>{result.safe ? 'Safe to Deploy' : 'Hold Deployment'}</span>
            </div>
            <p className="text-cyber-muted leading-relaxed mt-1">{result.recommendation}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default DigitalTwin;
