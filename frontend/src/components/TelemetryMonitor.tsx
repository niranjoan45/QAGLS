import React, { useEffect, useState } from 'react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';
import { Cpu, HeartHandshake } from 'lucide-react';

interface TelemetryMonitorProps {
  vehicleId: string;
}

interface DataPoint {
  time: string;
  temp: number;
  vibration: number;
  battery: number;
}

export const TelemetryMonitor: React.FC<TelemetryMonitorProps> = ({ vehicleId }) => {
  const [data, setData] = useState<DataPoint[]>([]);
  const [sensors, setSensors] = useState({
    temp: 72,
    vib: 0.02,
    batt: 88,
    health: 96
  });

  useEffect(() => {
    // Generate initial historical points
    const points: DataPoint[] = [];
    const baseTemp = 65 + Math.random() * 15;
    const baseVib = 0.01 + Math.random() * 0.03;
    const baseBatt = 90;
    
    for (let i = 9; i >= 0; i--) {
      const timeStr = new Date(Date.now() - i * 3000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      points.push({
        time: timeStr,
        temp: Math.round(baseTemp + (Math.random() - 0.5) * 4),
        vibration: parseFloat((baseVib + (Math.random() - 0.5) * 0.01).toFixed(3)),
        battery: Math.round(baseBatt - (9 - i) * 0.1)
      });
    }
    setData(points);
    setSensors({
      temp: points[points.length - 1].temp,
      vib: points[points.length - 1].vibration,
      batt: points[points.length - 1].battery,
      health: Math.round(95 + (Math.random() - 0.5) * 5)
    });

    // Fetch live fluctuations
    const timer = setInterval(() => {
      setData(prev => {
        const last = prev[prev.length - 1];
        const newTemp = Math.round(last.temp + (Math.random() - 0.5) * 2);
        const newVib = parseFloat(Math.max(0.005, last.vibration + (Math.random() - 0.5) * 0.008).toFixed(3));
        const newBatt = Math.max(0, last.battery - (Math.random() > 0.7 ? 1 : 0));
        
        setSensors({
          temp: newTemp,
          vib: newVib,
          batt: newBatt,
          health: prev.length % 5 === 0 ? Math.round(92 + Math.random() * 7) : last.temp > 95 ? 78 : 95
        });

        const nextPoint = {
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          temp: newTemp,
          vibration: newVib,
          battery: newBatt
        };
        
        return [...prev.slice(1), nextPoint];
      });
    }, 3000);

    return () => clearInterval(timer);
  }, [vehicleId]);

  return (
    <div className="glass-panel border border-cyber-border rounded-xl p-5 flex flex-col gap-4">
      {/* HUD HEADER */}
      <div className="flex items-center justify-between border-b border-cyber-border pb-3">
        <div className="flex items-center gap-2">
          <Cpu className="w-5 h-5 text-cyber-cyan animate-pulse" />
          <div className="flex flex-col">
            <span className="text-xs font-bold uppercase tracking-wider text-cyber-cyan">IoT Core Telemetry Feed</span>
            <span className="text-[10px] text-cyber-muted font-mono">{vehicleId} Broadcast Locked</span>
          </div>
        </div>
        
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-cyber-emerald/10 border border-cyber-emerald/30 text-[10px] text-cyber-emerald font-mono font-bold">
          <HeartHandshake className="w-3.5 h-3.5" />
          <span>HEALTH: {sensors.health}%</span>
        </div>
      </div>

      {/* METRICS SENSOR TILES */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white/5 border border-white/5 p-3 rounded-lg flex flex-col">
          <span className="text-[9px] text-cyber-muted font-medium tracking-wide uppercase">Core Temp</span>
          <span className="text-lg font-bold font-mono text-cyber-text">{sensors.temp}°C</span>
          <span className="text-[9px] text-cyber-muted mt-0.5">Threshold: 100°C</span>
        </div>
        <div className="bg-white/5 border border-white/5 p-3 rounded-lg flex flex-col">
          <span className="text-[9px] text-cyber-muted font-medium tracking-wide uppercase">Vibration</span>
          <span className="text-lg font-bold font-mono text-cyber-text">{sensors.vib} G</span>
          <span className="text-[9px] text-cyber-muted mt-0.5">Frequency Band</span>
        </div>
        <div className="bg-white/5 border border-white/5 p-3 rounded-lg flex flex-col">
          <span className="text-[9px] text-cyber-muted font-medium tracking-wide uppercase">EV Charge</span>
          <span className="text-lg font-bold font-mono text-cyber-emerald">{sensors.batt}%</span>
          <span className="text-[9px] text-cyber-muted mt-0.5">Cell Pack Delta</span>
        </div>
      </div>

      {/* CHART */}
      <div className="h-44 w-full mt-2">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <defs>
              <linearGradient id="colorTemp" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.4}/>
                <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
              </linearGradient>
              <linearGradient id="colorVib" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#00F0FF" stopOpacity={0.4}/>
                <stop offset="95%" stopColor="#00F0FF" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <XAxis dataKey="time" hide />
            <YAxis hide domain={['auto', 'auto']} />
            <Tooltip
              contentStyle={{ background: 'rgba(10, 15, 26, 0.95)', borderColor: 'rgba(255,255,255,0.15)', borderRadius: '8px' }}
              labelClassName="text-cyber-cyan text-xs font-mono"
            />
            <Area name="Engine Temp" type="monotone" dataKey="temp" stroke="#3B82F6" fillOpacity={1} fill="url(#colorTemp)" />
            <Area name="Vibration G" type="monotone" dataKey="vibration" stroke="#00F0FF" fillOpacity={1} fill="url(#colorVib)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
export default TelemetryMonitor;
