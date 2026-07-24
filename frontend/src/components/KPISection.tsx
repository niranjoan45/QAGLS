import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { 
  PackageCheck, 
  TrendingUp, 
  Leaf, 
  Zap, 
  Navigation, 
  Activity, 
  Gauge,
  Clock 
} from 'lucide-react';
import { useLogisticsStore } from '../store/logisticsStore';

export const KPISection: React.FC = () => {
  const { orders, vehicles, runs } = useLogisticsStore();
  const [stats, setStats] = useState({
    activeOrders: 0,
    vehiclesOnline: 0,
    deliveriesToday: 0,
    routeEfficiency: 92.4,
    fuelSaved: 184.2,
    co2Reduced: 493.6,
    etaAccuracy: 96.1,
    quantumGain: 11.2
  });

  useEffect(() => {
    // 1. Calculate active orders (not Delivered, not Cancelled)
    const active = orders.filter(o => o.status !== 'Delivered' && o.status !== 'Cancelled').length;
    // 2. Vehicles online (not Breakdown)
    const online = vehicles.filter(v => v.status !== 'Breakdown').length;
    // 3. Deliveries today (status Delivered)
    const delivered = orders.filter(o => o.status === 'Delivered').length;

    // 4. Quantum Gain from history
    let avgGain = 0;
    const quantumRuns = runs.filter(r => r.improvement > 0);
    if (quantumRuns.length > 0) {
      avgGain = quantumRuns.reduce((acc, r) => acc + r.improvement, 0) / quantumRuns.length;
    }

    // 5. EV calculations for fuel and co2
    const totalDist = runs.reduce((acc, r) => acc + r.distance, 0) || 450.0;
    const evRate = vehicles.length > 0 ? (vehicles.filter(v => v.isEV).length / vehicles.length) : 0.8;
    const fuelSavedVal = totalDist * 0.15 * evRate;
    const co2SavedVal = fuelSavedVal * 2.68;

    // 6. Route efficiency: ratio of assigned+delivered orders vs total
    const totalOrders = orders.length || 1;
    const assignedOrDelivered = orders.filter(o => o.status === 'Assigned' || o.status === 'Delivered' || o.status === 'In Transit').length;
    const routeEff = Math.min(99.9, 80 + (assignedOrDelivered / totalOrders) * 19.9);

    // 7. ETA accuracy: based on avg vehicle health score
    const avgHealth = vehicles.length > 0
      ? vehicles.reduce((s, v) => s + v.healthScore, 0) / vehicles.length
      : 96.1;
    const etaAcc = Math.min(99.5, avgHealth * 0.98 + 2);

    setStats(prev => ({
      ...prev,
      activeOrders: active,
      vehiclesOnline: online,
      deliveriesToday: delivered,
      fuelSaved: parseFloat(fuelSavedVal.toFixed(1)) || 184.2,
      co2Reduced: parseFloat(co2SavedVal.toFixed(1)) || 493.6,
      quantumGain: parseFloat(avgGain.toFixed(1)) || 8.5,
      routeEfficiency: parseFloat(routeEff.toFixed(1)),
      etaAccuracy: parseFloat(etaAcc.toFixed(1)),
    }));
  }, [orders, vehicles, runs]);

  const cards = [
    { label: 'Active Shipments', value: stats.activeOrders, change: '+4.2%', icon: PackageCheck, color: 'text-cyber-cyan', border: 'border-cyber-cyan/20', bg: 'bg-cyber-cyan/5' },
    { label: 'Vehicles Online', value: stats.vehiclesOnline, change: `${stats.vehiclesOnline}/${vehicles.length}`, icon: Activity, color: 'text-cyber-emerald', border: 'border-cyber-emerald/20', bg: 'bg-cyber-emerald/5' },
    { label: 'Deliveries Today', value: stats.deliveriesToday, change: '100% SLA', icon: Clock, color: 'text-cyber-lightBlue', border: 'border-cyber-lightBlue/20', bg: 'bg-cyber-lightBlue/5' },
    { label: 'Route Efficiency', value: `${stats.routeEfficiency}%`, change: '+2.8%', icon: Gauge, color: 'text-cyber-purple', border: 'border-cyber-purple/20', bg: 'bg-cyber-purple/5' },
    { label: 'Fuel Saved', value: `${stats.fuelSaved} L`, change: 'Eco Transit', icon: Zap, color: 'text-cyber-orange', border: 'border-cyber-orange/20', bg: 'bg-cyber-orange/5' },
    { label: 'CO₂ Reduced', value: `${stats.co2Reduced} kg`, change: 'Green Fleet', icon: Leaf, color: 'text-cyber-emerald', border: 'border-cyber-emerald/20', bg: 'bg-cyber-emerald/5' },
    { label: 'ETA Accuracy', value: `${stats.etaAccuracy}%`, change: 'AI Optimized', icon: Navigation, color: 'text-cyber-cyan', border: 'border-cyber-cyan/20', bg: 'bg-cyber-cyan/5' },
    { label: 'Quantum Gain', value: `${stats.quantumGain}%`, change: 'QAOA Powered', icon: TrendingUp, color: 'text-cyber-purple', border: 'border-cyber-purple/20', bg: 'bg-cyber-purple/5' }
  ];

  const containerVariants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: 0.05
      }
    }
  };

  const cardVariants = {
    hidden: { opacity: 0, y: 15 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: { type: 'spring', stiffness: 100 }
    }
  };

  return (
    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
    >
      {cards.map((card, idx) => {
        const Icon = card.icon;
        return (
          <motion.div
            key={idx}
            variants={cardVariants}
            whileHover={{ scale: 1.02, y: -2 }}
            className={`glass-panel border ${card.border} p-5 rounded-xl flex items-center justify-between transition-all duration-300 relative overflow-hidden`}
          >
            {/* Background glow overlay */}
            <div className={`absolute -right-10 -bottom-10 w-24 h-24 rounded-full blur-3xl opacity-10 ${card.bg}`} />
            
            <div className="flex flex-col gap-1.5 z-10">
              <span className="text-xs text-cyber-muted font-medium tracking-wide uppercase">{card.label}</span>
              <span className="text-2xl font-bold tracking-tight text-cyber-text font-mono">{card.value}</span>
              <span className={`text-[10px] font-mono font-bold tracking-wider px-2 py-0.5 rounded bg-white/5 border border-white/5 self-start ${card.color}`}>
                {card.change}
              </span>
            </div>
            
            <div className={`p-3 rounded-lg border border-white/5 shadow-glass bg-white/5 z-10 ${card.color}`}>
              <Icon className="w-6 h-6" />
            </div>
          </motion.div>
        );
      })}
    </motion.div>
  );
};
export default KPISection;
