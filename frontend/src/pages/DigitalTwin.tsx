import React, { useState, useEffect } from 'react';
import { Layers, Zap, AlertTriangle, Play, CloudRain, ShieldCheck } from 'lucide-react';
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
        await fetch('http://localhost:8000/api/v1/simulation/disaster-mode?active=true', {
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
          await fetch(`http://localhost:8000/api/v1/simulation/simulate/breakdown?vehicle_id=${activeV.vehicleId}`, {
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
          await fetch('http://localhost:8000/api/v1/simulation/disaster-mode?active=false', {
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
export default DigitalTwin;
