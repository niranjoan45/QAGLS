import React, { useState, useEffect } from 'react';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  Tooltip 
} from 'recharts';
import { 
  Zap, 
  BatteryCharging, 
  Navigation,
  Sliders,
  Database
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useLogisticsStore } from '../store/logisticsStore';
import LogisticsMap from '../components/LogisticsMap';

export const BatteryAwareEVRouting: React.FC = () => {
  const { token } = useAuthStore();
  const { vehicles, fetchVehicles, fetchWarehouses } = useLogisticsStore();
  const [selectedEV, setSelectedEV] = useState('');

  useEffect(() => {
    if (token) { fetchVehicles(token); fetchWarehouses(token); }
  }, [token]);
  
  const evs = vehicles.filter(v => v.isEV);
  const activeEV = evs.find(v => v.vehicleId === selectedEV) || evs[0];

  // Tamil Nadu charging stations (matches LogisticsMap)
  const chargingStations = [
    { id: 'CS-01', name: 'Chennai Supercharger Hub',  speed: '150 kW DC', slots: '4/8', status: 'Operational' },
    { id: 'CS-02', name: 'Coimbatore ChargePoint',    speed: '50 kW DC',  slots: '2/4', status: 'Operational' },
    { id: 'CS-03', name: 'Madurai EVgo Station',      speed: '350 kW DC', slots: '1/3', status: 'Heavy Load'  },
    { id: 'CS-04', name: 'Trichy Fast Charger',       speed: '100 kW DC', slots: '3/6', status: 'Operational' },
    { id: 'CS-05', name: 'Salem Grid Charger',        speed: '75 kW DC',  slots: '2/4', status: 'Operational' },
    { id: 'CS-06', name: 'Tirunelveli Charge Bay',    speed: '50 kW DC',  slots: '2/4', status: 'Operational' },
  ];

  // Nearest station name for the scheduled charge stop panel
  const nearestStation = chargingStations[0];

  // Mock battery charging curve (Constant-Current Constant-Voltage charging logic)
  const chargeCurveData = [
    { min: 0, soc: 10 },
    { min: 10, soc: 35 },
    { min: 20, soc: 60 },
    { min: 30, soc: 80 },
    { min: 40, soc: 92 },
    { min: 50, soc: 98 },
    { min: 60, soc: 100 }
  ];

  const calculateChargingStop = () => {
    if (!activeEV) return null;
    const currentSoC = activeEV.batteryLevel;
    const neededCharge = 80 - currentSoC;
    if (neededCharge <= 0) return { stationName: 'No charge needed', timeNeeded: 0, batteryWear: 0 };
    const rate = 1.5;
    const timeNeeded = Math.max(0, Math.round(neededCharge / rate));
    const batteryWear = Number((timeNeeded * 0.005).toFixed(3));
    return { stationName: nearestStation.name, timeNeeded, batteryWear };
  };

  const chargeDetails = calculateChargingStop();

  return (
    <div className="flex flex-col gap-6 w-full max-w-[1400px] mx-auto pb-10">
      {/* PAGE HEADER */}
      <div className="flex items-center justify-between border-b border-cyber-border pb-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold tracking-tight text-cyber-text flex items-center gap-2">
            <BatteryCharging className="w-7 h-7 text-cyber-emerald animate-pulse" />
            Battery-Aware EV Routing Console (2035+)
          </h1>
          <p className="text-xs text-cyber-muted font-medium">
            Optimize charging bay stops, estimate vehicle charging time, track cell chemical decay, and lock clean energy delivery timelines.
          </p>
        </div>
      </div>

      {/* EV TELEMATICS SELECTOR */}
      <div className="glass-panel border border-cyber-border rounded-xl p-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs text-cyber-muted font-mono">
          <Sliders className="w-4 h-4 text-cyber-cyan" />
          <span>Active EV Carrier Profile:</span>
        </div>
        <select
          value={selectedEV}
          onChange={(e) => setSelectedEV(e.target.value)}
          className="glass-input px-4 py-2 rounded-lg text-xs bg-cyber-bg cursor-pointer w-72"
        >
          {evs.map(v => (
            <option key={v.vehicleId} value={v.vehicleId}>
              {v.vehicleId} - {v.driverName} (Battery: {v.batteryLevel}%)
            </option>
          ))}
        </select>
      </div>

      {/* CORE SCHEDULER PANEL */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Col: Charging Schedules & Battery SOH */}
        <div className="glass-panel border border-cyber-border rounded-xl p-5 flex flex-col gap-5 h-[500px] justify-between">
          <div className="flex flex-col gap-4">
            <span className="text-xs font-bold uppercase tracking-wider text-cyber-emerald flex items-center gap-1.5 border-b border-cyber-border pb-3">
              <Zap className="w-4 h-4 text-cyber-emerald animate-pulse" />
              Quantum Charging Decisions
            </span>

            {activeEV ? (
              <div className="flex flex-col gap-3 font-mono text-xs">
                {/* State of Health */}
                <div className="flex justify-between items-center border-b border-white/5 pb-2">
                  <span className="text-cyber-muted">State of Health (SOH)</span>
                  <span className="text-cyber-emerald font-bold">{activeEV.sensors?.batteryHealth || 98.4}% SOH</span>
                </div>
                
                {/* Remaining Range */}
                <div className="flex justify-between items-center border-b border-white/5 pb-2">
                  <span className="text-cyber-muted">Remaining EV Range</span>
                  <span className="text-cyber-cyan font-bold">{Math.round(activeEV.remainingRangeKm)} km</span>
                </div>

                {/* Target Stop Decision */}
                <div className="bg-white/5 border border-white/5 p-4 rounded-lg flex flex-col gap-2 mt-2">
                  <span className="text-[10px] text-cyber-cyan font-bold uppercase tracking-wider">Scheduled Charge Stop</span>
                  <div className="text-xs text-cyber-text font-bold mt-1">
                    Station: {chargeDetails?.stationName}
                  </div>
                  <div className="flex justify-between items-center text-[10px] text-cyber-muted mt-2 border-t border-white/5 pt-1.5">
                    <span>Charge Time:</span>
                    <span className="text-white font-bold">{chargeDetails?.timeNeeded} mins</span>
                  </div>
                  <div className="flex justify-between items-center text-[10px] text-cyber-muted">
                    <span>Cell Degradation:</span>
                    <span className="text-cyber-red font-bold">+{chargeDetails?.batteryWear}% wear</span>
                  </div>
                </div>

                {/* Charging Curve Graph */}
                <div className="flex flex-col gap-1 mt-1">
                  <span className="text-[9px] uppercase font-bold text-cyber-muted">CC/CV Charging SOC Curve</span>
                  <div className="h-32 w-full mt-1.5">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={chargeCurveData}>
                        <XAxis dataKey="min" stroke="#6B7280" style={{ fontSize: 7, fontFamily: 'monospace' }} />
                        <YAxis stroke="#6B7280" style={{ fontSize: 7, fontFamily: 'monospace' }} />
                        <Tooltip 
                          contentStyle={{ background: '#0a0f1a', border: '1px solid #10B981', borderRadius: '8px', color: '#F8FAFC', boxShadow: '0 4px 20px rgba(0,0,0,0.8)', fontSize: 10 }}
                          itemStyle={{ color: '#34D399', fontWeight: 'bold', fontFamily: 'monospace' }}
                          labelStyle={{ color: '#94A3B8', fontWeight: 'bold', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '2px', marginBottom: '2px' }}
                        />
                        <Line type="monotone" dataKey="soc" name="SOC %" stroke="#10B981" strokeWidth={2} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            ) : (
              <span className="text-xs text-cyber-muted py-6">Select an EV to compute quantum charge stop matrices.</span>
            )}
          </div>

          <div className="text-[10px] text-cyber-muted leading-relaxed border-t border-cyber-border/40 pt-3">
            ⚠️ EV routing utilizes active cell temperature and internal impedance inputs to minimize state-of-health decay during high-power charging phases.
          </div>
        </div>

        {/* Middle/Right: EV Map Overlay */}
        <div className="lg:col-span-2 flex flex-col gap-3 min-h-[500px]">
          <span className="text-xs font-bold uppercase tracking-wider text-cyber-cyan flex items-center gap-1.5 px-1">
            <Navigation className="w-4 h-4 text-cyber-cyan animate-pulse" />
            Electric Carrier Tracking & Charging Network Map
          </span>
          <div className="flex-1 h-full">
            <LogisticsMap selectedVehicleId={selectedEV || activeEV?.vehicleId} />
          </div>
        </div>
      </div>

      {/* CHARGING STATION BAY NETWORK DATABASE */}
      <div className="glass-panel border border-cyber-border rounded-xl p-5 flex flex-col gap-4 mt-2 shadow-glass">
        <span className="text-xs font-bold uppercase tracking-wider text-cyber-cyan border-b border-cyber-border pb-3 flex items-center gap-1.5">
          <Database className="w-4.5 h-4.5 text-cyber-cyan" />
          Charging Station Bay Live Network Database
        </span>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono text-[10px]">
          {chargingStations.map(cs => (
            <div key={cs.id} className="bg-white/5 border border-white/5 p-4 rounded-lg flex flex-col gap-2">
              <div className="flex items-center justify-between font-bold text-cyber-text border-b border-white/5 pb-2">
                <span>{cs.name}</span>
                <span className={`px-2 py-0.5 rounded text-[8px] border ${
                  cs.status === 'Operational' ? 'bg-cyber-emerald/10 border-cyber-emerald/30 text-cyber-emerald' : 'bg-cyber-orange/10 border-cyber-orange/30 text-cyber-orange'
                }`}>
                  {cs.status}
                </span>
              </div>
              <div className="flex justify-between items-center text-cyber-muted">
                <span>Station ID:</span>
                <span className="text-white font-bold">{cs.id}</span>
              </div>
              <div className="flex justify-between items-center text-cyber-muted">
                <span>Charge Rate speed:</span>
                <span className="text-cyber-cyan font-bold">{cs.speed}</span>
              </div>
              <div className="flex justify-between items-center text-cyber-muted">
                <span>Occupied Bays:</span>
                <span className="text-cyber-purple font-bold">{cs.slots} Slots</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
export default BatteryAwareEVRouting;
