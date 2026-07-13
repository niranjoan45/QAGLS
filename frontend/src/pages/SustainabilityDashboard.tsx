import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import { Leaf, Award, Fuel } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useLogisticsStore } from '../store/logisticsStore';

export const SustainabilityDashboard: React.FC = () => {
  const { token } = useAuthStore();
  const { runs, fetchRuns, fetchVehicles } = useLogisticsStore();

  useEffect(() => {
    if (token) { fetchRuns(token); fetchVehicles(token); }
  }, [token]);
  
  const [metrics, setMetrics] = useState({
    totalFuel: 142.5,
    totalCarbon: 381.9,
    carbonSaved: 493.6,
    treesEquivalent: 22,
    sustainabilityScore: 94.2,
    evUtilizationRate: 75.0
  });

  useEffect(() => {
    const fetchEcoMetrics = async () => {
      if (!token) return;
      try {
        const res = await fetch('http://localhost:8000/api/v1/sustainability/metrics', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setMetrics(data);
        }
      } catch (e) {
        console.error(e);
      }
    };
    
    fetchEcoMetrics();
  }, [token, runs]);

  // Carbon history calculations
  const carbonTrend = [
    { name: 'Mon', CO2: 82 },
    { name: 'Tue', CO2: 120 },
    { name: 'Wed', CO2: 210 },
    { name: 'Thu', CO2: 320 },
    { name: 'Fri', CO2: 440 },
    { name: 'Sat', CO2: 493 },
  ];

  // Pie chart comparing trips
  const fleetSplit = [
    { name: 'EV Green Deliveries', value: metrics.evUtilizationRate, color: '#10B981' },
    { name: 'Diesel Freight', value: 100.0 - metrics.evUtilizationRate, color: '#3B82F6' }
  ];

  return (
    <div className="flex flex-col gap-6 w-full max-w-[1400px] mx-auto pb-10">
      {/* PAGE HEADER */}
      <div className="flex items-center justify-between border-b border-cyber-border pb-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold tracking-tight text-cyber-text">
            Sustainability & Eco Analytics
          </h1>
          <p className="text-xs text-cyber-muted font-medium">
            Analyze carbon offset ratios, cumulative fuel savings, and electric vehicle fleet performance.
          </p>
        </div>
      </div>

      {/* CORE KPI CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Carbon score gauge */}
        <div className="glass-panel border border-cyber-border rounded-xl p-5 flex flex-col items-center justify-center text-center relative overflow-hidden">
          <div className="absolute -left-10 -bottom-10 w-28 h-28 rounded-full bg-cyber-emerald/10 blur-2xl" />
          <Award className="w-8 h-8 text-cyber-emerald mb-2 animate-pulse" />
          <span className="text-[10px] text-cyber-muted font-bold uppercase tracking-wider">ECO SUSTAINABILITY SCORE</span>
          
          <div className="relative flex items-center justify-center mt-3">
            <span className="text-4xl font-extrabold tracking-tight text-transparent bg-gradient-to-r from-cyber-emerald to-cyber-cyan bg-clip-text font-mono">
              {metrics.sustainabilityScore}
            </span>
            <span className="text-cyber-muted text-xs absolute -bottom-4 font-mono">GRADE A+</span>
          </div>
          <p className="text-[10px] text-cyber-muted mt-8 leading-relaxed max-w-[200px]">
            Based on an EV allocation score of {metrics.evUtilizationRate}% across active routing assignments.
          </p>
        </div>

        {/* Carbon saved */}
        <div className="glass-panel border border-cyber-border rounded-xl p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-cyber-border/40 pb-2.5">
            <span className="text-xs font-bold uppercase tracking-wider text-cyber-cyan flex items-center gap-1.5">
              <Leaf className="w-4 h-4 text-cyber-cyan" />
              Greenhouse Gas Offsets
            </span>
          </div>
          
          <div className="flex flex-col">
            <span className="text-2xl font-bold text-cyber-text font-mono">-{metrics.carbonSaved} kg</span>
            <span className="text-[10px] text-cyber-muted mt-0.5">CO₂ greenhouse gas emissions avoided.</span>
          </div>

          <div className="flex flex-col gap-1 border-t border-cyber-border/40 pt-3">
            <span className="text-[9px] uppercase font-bold text-cyber-muted">TREES PLANTED EQUIVALENCE</span>
            <div className="flex items-center gap-2">
              <div className="flex -space-x-1 overflow-hidden">
                {Array.from({ length: Math.min(6, metrics.treesEquivalent) }).map((_, idx) => (
                  <motion.span 
                    key={idx}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: idx * 0.1 }}
                    className="text-lg"
                  >
                    🌲
                  </motion.span>
                ))}
              </div>
              <span className="text-xs font-mono font-bold text-cyber-emerald">+{metrics.treesEquivalent} Seedlings Offset</span>
            </div>
          </div>
        </div>

        {/* Fuel Economy */}
        <div className="glass-panel border border-cyber-border rounded-xl p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-cyber-border/40 pb-2.5">
            <span className="text-xs font-bold uppercase tracking-wider text-cyber-orange flex items-center gap-1.5">
              <Fuel className="w-4 h-4 text-cyber-orange" />
              Fuel Offset Efficiency
            </span>
          </div>
          
          <div className="flex flex-col">
            <span className="text-2xl font-bold text-cyber-text font-mono">{metrics.totalFuel} Liters</span>
            <span className="text-[10px] text-cyber-muted mt-0.5">Liters of diesel consumed by combustion trucks.</span>
          </div>

          <div className="flex justify-between items-center border-t border-cyber-border/40 pt-3 text-[10px] font-mono">
            <span className="text-cyber-muted uppercase">EV Green Energy</span>
            <span className="text-cyber-emerald font-bold">-{Math.round(metrics.carbonSaved / 2.68)} Liters Saved</span>
          </div>
        </div>
      </div>

      {/* GRAPH SPLITS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-2">
        {/* Cumulative Carbon Saved Area Chart */}
        <div className="glass-panel border border-cyber-border rounded-xl p-5 flex flex-col gap-4">
          <span className="text-xs font-bold uppercase tracking-wider text-cyber-cyan border-b border-cyber-border pb-3">
            Carbon Avoidance Accumulation Curve
          </span>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={carbonTrend}>
                <defs>
                  <linearGradient id="colorGreen" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" stroke="#6B7280" style={{ fontSize: 9 }} />
                <YAxis stroke="#6B7280" style={{ fontSize: 9 }} />
                <Tooltip contentStyle={{ background: 'rgba(10, 15, 26, 0.95)', border: '1px solid rgba(255,255,255,0.1)' }} />
                <Area name="CO2 Saved (kg)" type="monotone" dataKey="CO2" stroke="#10B981" fillOpacity={1} fill="url(#colorGreen)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Fleet Split Pie Chart */}
        <div className="glass-panel border border-cyber-border rounded-xl p-5 flex flex-col gap-4">
          <span className="text-xs font-bold uppercase tracking-wider text-cyber-emerald border-b border-cyber-border pb-3">
            Fleet Energy Distribution Ratio
          </span>
          <div className="h-56 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={fleetSplit}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={85}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {fleetSplit.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: 'rgba(10, 15, 26, 0.95)', border: '1px solid rgba(255,255,255,0.1)', fontSize: 10 }} />
                <Legend wrapperStyle={{ fontSize: 9 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
export default SustainabilityDashboard;
