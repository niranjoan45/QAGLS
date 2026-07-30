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

// Real health score derived from sensor thresholds
const computeHealth = (temp: number, vib: number, batt: number): number => {
  let score = 100;
  if (temp > 100) score -= 30;
  else if (temp > 90) score -= 15;
  else if (temp > 80) score -= 5;
  if (vib > 0.06) score -= 20;
  else if (vib > 0.04) score -= 10;
  else if (vib > 0.03) score -= 4;
  if (batt < 10) score -= 25;
  else if (batt < 20) score -= 12;
  else if (batt < 40) score -= 4;
  return Math.max(10, Math.min(100, Math.round(score)));
};

export const TelemetryMonitor: React.FC<TelemetryMonitorProps> = ({ vehicleId }) => {
  const [data, setData] = useState<DataPoint[]>([]);
  const [sensors, setSensors] = useState({ temp: 72, vib: 0.02, batt: 88, health: 96 });

  useEffect(() => {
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
    const last = points[points.length - 1];
    setSensors({
      temp: last.temp,
      vib: last.vibration,
      batt: last.battery,
      health: computeHealth(last.temp, last.vibration, last.battery)
    });

    const timer = setInterval(() => {
      setData(prev => {
        const l = prev[prev.length - 1];
        const newTemp = Math.round(l.temp + (Math.random() - 0.5) * 2);
        const newVib = parseFloat(Math.max(0.005, l.vibration + (Math.random() - 0.5) * 0.008).toFixed(3));
        const newBatt = Math.max(0, l.battery - (Math.random() > 0.7 ? 1 : 0));
        setSensors({ temp: newTemp, vib: newVib, batt: newBatt, health: computeHealth(newTemp, newVib, newBatt) });
        return [...prev.slice(1), {
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          temp: newTemp, vibration: newVib, battery: newBatt
        }];
      });
    }, 3000);

    return () => clearInterval(timer);
  }, [vehicleId]);

  const healthColor = sensors.health >= 85 ? 'text-cyber-emerald border-cyber-emerald/30 bg-cyber-emerald/10'
    : sensors.health >= 60 ? 'text-cyber-orange border-cyber-orange/30 bg-cyber-orange/10'
    : 'text-cyber-red border-cyber-red/30 bg-cyber-red/10';

  return (
    <div className="glass-panel border border-cyber-border rounded-xl p-5 flex flex-col gap-4">
      <div className="flex items-center justify-between border-b border-cyber-border pb-3">
        <div className="flex items-center gap-2">
          <Cpu className="w-5 h-5 text-cyber-cyan animate-pulse" />
          <div className="flex flex-col">
            <span className="text-xs font-bold uppercase tracking-wider text-cyber-cyan">IoT Core Telemetry Feed</span>
            <span className="text-[10px] text-cyber-muted font-mono">{vehicleId} Broadcast Locked</span>
          </div>
        </div>
        <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded border text-[10px] font-mono font-bold ${healthColor}`}>
          <HeartHandshake className="w-3.5 h-3.5" />
          <span>HEALTH: {sensors.health}%</span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white/5 border border-white/5 p-3 rounded-lg flex flex-col">
          <span className="text-[9px] text-cyber-muted font-medium tracking-wide uppercase">Core Temp</span>
          <span className={`text-lg font-bold font-mono ${sensors.temp > 90 ? 'text-cyber-red' : sensors.temp > 80 ? 'text-cyber-orange' : 'text-cyber-text'}`}>
            {sensors.temp}°C
          </span>
          <span className="text-[9px] text-cyber-muted mt-0.5">Threshold: 100°C</span>
        </div>
        <div className="bg-white/5 border border-white/5 p-3 rounded-lg flex flex-col">
          <span className="text-[9px] text-cyber-muted font-medium tracking-wide uppercase">Vibration</span>
          <span className={`text-lg font-bold font-mono ${sensors.vib > 0.05 ? 'text-cyber-red' : sensors.vib > 0.03 ? 'text-cyber-orange' : 'text-cyber-text'}`}>
            {sensors.vib} G
          </span>
          <span className="text-[9px] text-cyber-muted mt-0.5">Frequency Band</span>
        </div>
        <div className="bg-white/5 border border-white/5 p-3 rounded-lg flex flex-col">
          <span className="text-[9px] text-cyber-muted font-medium tracking-wide uppercase">EV Charge</span>
          <span className={`text-lg font-bold font-mono ${sensors.batt < 20 ? 'text-cyber-red' : sensors.batt < 40 ? 'text-cyber-orange' : 'text-cyber-emerald'}`}>
            {sensors.batt}%
          </span>
          <span className="text-[9px] text-cyber-muted mt-0.5">Cell Pack Delta</span>
        </div>
      </div>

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
              contentStyle={{ background: '#0a0f1a', border: '1px solid #00F0FF', borderRadius: '8px', color: '#F8FAFC', boxShadow: '0 4px 20px rgba(0,0,0,0.8)' }}
              itemStyle={{ color: '#00F0FF', fontWeight: 'bold', fontSize: '11px', fontFamily: 'monospace' }}
              labelStyle={{ color: '#94A3B8', fontSize: '11px', fontWeight: 'bold', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '3px', marginBottom: '4px' }}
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
