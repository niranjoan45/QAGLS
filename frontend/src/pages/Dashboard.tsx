import React, { useEffect, useRef } from 'react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip,
  BarChart,
  Bar,
  Cell
} from 'recharts';
import { Terminal, ShieldAlert, Zap, Layers, AlertCircle } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useLogisticsStore } from '../store/logisticsStore';
import KPISection from '../components/KPISection';
import LogisticsMap from '../components/LogisticsMap';

export const Dashboard: React.FC = () => {
  const { token } = useAuthStore();
  const { 
    vehicles, 
    wsLogs, 
    disasterMode, 
    fetchOrders, 
    fetchVehicles,
    fetchWarehouses,
    fetchRuns, 
    runs,
    connectWebSocket,
  } = useLogisticsStore();
  
  const terminalEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (token) {
      fetchOrders(token);
      fetchVehicles(token);
      fetchWarehouses(token);
      fetchRuns(token);
      connectWebSocket();
    }
  }, [token]);

  // Poll every 10s to keep data fresh
  useEffect(() => {
    if (!token) return;
    const interval = setInterval(() => {
      fetchOrders(token);
      fetchVehicles(token);
    }, 10000);
    return () => clearInterval(interval);
  }, [token]);

  // Autoscroll terminal feed
  useEffect(() => {
    if (terminalEndRef.current) {
      terminalEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [wsLogs]);

  // Aggregate live carbon offset data from real optimization runs
  const carbonHistory = runs.length > 0
    ? runs.slice().reverse().slice(0, 6).map((r, i) => ({
        name: new Date(r.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        co2: parseFloat((r.carbon > 0 ? r.carbon : r.distance * 0.04).toFixed(1))
      }))
    : [
        { name: '08:00', co2: 120 },
        { name: '09:00', co2: 240 },
        { name: '10:00', co2: 310 },
        { name: '11:00', co2: 440 },
        { name: '12:00', co2: 580 },
        { name: '13:00', co2: 690 },
      ];

  // Fleet status counts for summary strip
  const fleetSummary = [
    { label: 'Idle',      count: vehicles.filter(v => v.status === 'Idle').length,      color: 'text-cyber-muted',    dot: 'bg-cyber-muted' },
    { label: 'En Route',  count: vehicles.filter(v => v.status === 'En Route').length,  color: 'text-cyber-cyan',     dot: 'bg-cyber-cyan' },
    { label: 'Charging',  count: vehicles.filter(v => v.status === 'Charging').length,  color: 'text-cyber-emerald',  dot: 'bg-cyber-emerald' },
    { label: 'Breakdown', count: vehicles.filter(v => v.status === 'Breakdown').length, color: 'text-cyber-red',      dot: 'bg-cyber-red' },
  ];

  // Aggregate vehicle battery health
  const batteryData = vehicles.map(v => ({
    name: v.vehicleId,
    battery: v.batteryLevel,
    isEV: v.isEV
  }));

  return (
    <div className="flex flex-col gap-6 w-full max-w-[1400px] mx-auto pb-10">
      {/* PAGE HEADER */}
      <div className="flex items-center justify-between border-b border-cyber-border pb-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold tracking-tight text-cyber-text">
            Autonomous Operations Command
          </h1>
          <p className="text-xs text-cyber-muted">
            Live Quantum CVRP orchestration and green fleet telematics telemetry.
          </p>
        </div>
        
        {disasterMode && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-cyber-red/10 border border-cyber-red/30 animate-pulse text-cyber-red font-mono text-xs font-bold shadow-red-glow">
            <AlertCircle className="w-4 h-4 animate-bounce" />
            <span>CRITICAL DISASTER OVERRIDE ACTIVE</span>
          </div>
        )}
      </div>

      {/* KPI STATS SECTION */}
      <KPISection />

      {/* LIVE FLEET STATUS STRIP */}
      <div className="glass-panel border border-cyber-border rounded-xl px-5 py-3 flex items-center gap-6 flex-wrap">
        <span className="text-[10px] uppercase font-bold tracking-wider text-cyber-muted">Fleet Status:</span>
        {fleetSummary.map(s => (
          <div key={s.label} className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${s.dot} ${s.label === 'En Route' ? 'animate-ping' : ''}`} />
            <span className={`text-[11px] font-mono font-bold ${s.color}`}>{s.count} {s.label}</span>
          </div>
        ))}
        <div className="ml-auto flex items-center gap-2 text-[10px] font-mono text-cyber-muted">
          <span>Total fleet:</span>
          <span className="text-cyber-cyan font-bold">{vehicles.length} carriers</span>
        </div>
      </div>

      {/* MAP & TERMINAL HUD */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Logistics Map Panel */}
        <div className="lg:col-span-2 flex flex-col gap-3 min-h-[500px]">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold uppercase tracking-wider text-cyber-cyan flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-cyber-cyan" />
              Live Logistics Overlay
            </span>
            <span className="text-[10px] font-mono text-cyber-muted">GPS Live Telemetry Update</span>
          </div>
          <div className="flex-1 h-full">
            <LogisticsMap />
          </div>
        </div>

        {/* Real-time WebSockets Terminal Logs and Disaster Control */}
        <div className="flex flex-col gap-4 h-[500px]">
          {/* Disaster Control Center */}
          <div className="glass-panel border border-cyber-border rounded-xl p-4 flex flex-col gap-2.5 h-[150px] justify-between relative overflow-hidden">
            {disasterMode && <div className="absolute top-0 right-0 w-24 h-24 rounded-full bg-cyber-red/5 blur-xl animate-pulse pointer-events-none" />}
            
            <div className="flex items-center justify-between border-b border-cyber-border pb-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-cyber-red flex items-center gap-1.5">
                <AlertCircle className={`w-4 h-4 text-cyber-red ${disasterMode ? 'animate-bounce' : ''}`} />
                Disaster Control Center
              </span>
              <span className={`text-[9px] font-mono font-bold px-1.5 py-0.2 rounded border ${
                disasterMode ? 'border-cyber-red/40 bg-cyber-red/10 text-cyber-red animate-pulse' : 'border-cyber-muted/30 text-cyber-muted'
              }`}>
                {disasterMode ? 'EMERGENCY ACTIVE' : 'STANDARD CONFIG'}
              </span>
            </div>

            <p className="text-[10px] text-cyber-muted leading-relaxed">
              {disasterMode 
                ? 'SLA prioritizes medical/food cargo. Coordinate exclusion zone drawn near depot.' 
                : 'Inject flood blockade scenario to test self-healing emergency vehicle rerouting.'}
            </p>

            <button
              onClick={async () => {
                if (!token) return;
                try {
                  const targetState = !disasterMode;
                  await fetch(`/api/v1/simulation/disaster-mode?active=${targetState}`, {
                    method: 'POST',
                    headers: { Authorization: `Bearer ${token}` }
                  });
                } catch (e) {
                  console.error(e);
                }
              }}
              className={`w-full py-2 rounded-lg font-bold text-[10px] tracking-wider transition-all duration-300 border ${
                disasterMode 
                  ? 'glass-button-red font-extrabold shadow-red-glow text-cyber-red' 
                  : 'glass-button-cyan text-cyber-cyan'
              }`}
            >
              {disasterMode ? 'DEACTIVATE EMERGENCY MODE' : 'ACTIVATE DISASTER MODE'}
            </button>
          </div>

          {/* Autonomous System Logs */}
          <div className="glass-panel border border-cyber-border rounded-xl p-4 flex flex-col gap-2.5 h-[334px] overflow-hidden">
            <div className="flex items-center justify-between border-b border-cyber-border pb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-cyber-purple flex items-center gap-1.5">
                <Terminal className="w-4 h-4 text-cyber-purple" />
                Autonomous System Logs
              </span>
              <div className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-cyber-cyan animate-ping"></span>
                <span className="text-[9px] font-mono text-cyber-cyan">WS STREAM</span>
              </div>
            </div>
            
            {/* Scrollable Log Container */}
            <div className="flex-1 overflow-y-auto bg-black/45 border border-white/5 rounded-lg p-3 font-mono text-[9px] leading-relaxed text-cyber-text flex flex-col gap-1.5">
              {wsLogs.map((log, index) => {
                let logColor = "text-cyber-text";
                if (log.includes("[DETECT]")) logColor = "text-cyber-red font-bold";
                else if (log.includes("[NEGOTIATE]")) logColor = "text-cyber-orange";
                else if (log.includes("[OPTIMIZE]")) logColor = "text-cyber-cyan font-semibold";
                else if (log.includes("[REASSIGN]")) logColor = "text-cyber-purple";
                else if (log.includes("[RECOVER]")) logColor = "text-cyber-emerald font-bold";
                else if (log.includes("[DISASTER]")) logColor = "text-cyber-red animate-pulse font-extrabold";
                else if (log.includes("[NETWORK]")) logColor = "text-cyber-muted";
                else if (log.includes("[METRICS]")) logColor = "text-cyber-lightBlue";
                
                return (
                  <div key={index} className={`${logColor}`}>
                    {log}
                  </div>
                );
              })}
              <div ref={terminalEndRef} />
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM ANALYTICS GRAPHS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-2">
        {/* Carbon Offset Area Chart */}
        <div className="glass-panel border border-cyber-border rounded-xl p-5 flex flex-col gap-3">
          <div className="flex flex-col">
            <span className="text-xs font-bold uppercase tracking-wider text-cyber-emerald flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-cyber-emerald" />
              Eco Carbon Avoidance Curve
            </span>
            <span className="text-[10px] text-cyber-muted mt-0.5">Cumulative carbon emissions offset by EV fleet.</span>
          </div>
          <div className="h-48 w-full mt-3">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={carbonHistory}>
                <defs>
                  <linearGradient id="colorCo2" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" stroke="#6B7280" style={{ fontSize: 9, fontFamily: 'monospace' }} />
                <YAxis stroke="#6B7280" style={{ fontSize: 9, fontFamily: 'monospace' }} />
                <Tooltip
                  contentStyle={{ background: '#0a0f1a', border: '1px solid #10B981', borderRadius: '8px', color: '#F8FAFC', boxShadow: '0 4px 20px rgba(0,0,0,0.8)' }}
                  itemStyle={{ color: '#34D399', fontWeight: 'bold', fontSize: '11px', fontFamily: 'monospace' }}
                  labelStyle={{ color: '#94A3B8', fontSize: '11px', fontWeight: 'bold', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '3px', marginBottom: '4px' }}
                />
                <Area name="CO2 Saved (kg)" type="monotone" dataKey="co2" stroke="#10B981" fillOpacity={1} fill="url(#colorCo2)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Battery Capacity Bar Chart */}
        <div className="glass-panel border border-cyber-border rounded-xl p-5 flex flex-col gap-3">
          <div className="flex flex-col">
            <span className="text-xs font-bold uppercase tracking-wider text-cyber-cyan flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-cyber-cyan" />
              Fleet Energy Levels
            </span>
            <span className="text-[10px] text-cyber-muted mt-0.5">Active carrier remaining battery and fuel levels.</span>
          </div>
          <div className="h-48 w-full mt-3">
            {batteryData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={batteryData}>
                  <XAxis dataKey="name" stroke="#6B7280" style={{ fontSize: 9, fontFamily: 'monospace' }} />
                  <YAxis stroke="#6B7280" style={{ fontSize: 9, fontFamily: 'monospace' }} />
                  <Tooltip
                    contentStyle={{ background: '#0a0f1a', border: '1px solid #10B981', borderRadius: '8px', color: '#F8FAFC', boxShadow: '0 4px 20px rgba(0,0,0,0.8)' }}
                    itemStyle={{ color: '#60A5FA', fontWeight: 'bold', fontSize: '11px', fontFamily: 'monospace' }}
                    labelStyle={{ color: '#94A3B8', fontSize: '11px', fontWeight: 'bold', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '3px', marginBottom: '4px' }}
                  />
                  <Bar dataKey="battery" name="Battery %" fill="#3B82F6">
                    {batteryData.map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={entry.isEV ? '#10B981' : '#3B82F6'} 
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-cyber-muted">
                No active vehicle connection feeds.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
export default Dashboard;
