import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Package, 
  Truck, 
  Cpu, 
  ShieldAlert, 
  Layers, 
  Leaf, 
  LogOut, 
  User,
  Flame,
  BatteryCharging,
  Brain,
  Award
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useLogisticsStore } from '../store/logisticsStore';

export const Sidebar: React.FC = () => {
  const { user, logout } = useAuthStore();
  const { wsConnected } = useLogisticsStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { to: '/', label: 'Executive Portal', icon: LayoutDashboard, roles: ['Admin', 'Executive', 'Operations Manager', 'Fleet Manager'] },
    { to: '/orders', label: 'Order Dispatch', icon: Package, roles: ['Admin', 'Operations Manager', 'Fleet Manager'] },
    { to: '/fleet', label: 'Fleet Telemetry', icon: Truck, roles: ['Admin', 'Fleet Manager', 'Driver', 'Operations Manager'] },
    { to: '/optimize', label: 'Quantum Optimizer', icon: Cpu, roles: ['Admin', 'Operations Manager', 'Fleet Manager'] },
    { to: '/disaster', label: 'Global Disaster Mode', icon: Flame, roles: ['Admin', 'Operations Manager', 'Executive', 'Fleet Manager'] },
    { to: '/healing', label: 'Self-Healing System', icon: ShieldAlert, roles: ['Admin', 'Operations Manager', 'Fleet Manager'] },
    { to: '/ev-routing', label: 'Battery-Aware EV Routing', icon: BatteryCharging, roles: ['Admin', 'Fleet Manager', 'Operations Manager'] },
    { to: '/twin', label: 'Digital Twin Sandbox', icon: Layers, roles: ['Admin', 'Operations Manager', 'Executive'] },
    { to: '/xai', label: 'Explainable AI', icon: Brain, roles: ['Admin', 'Operations Manager', 'Fleet Manager', 'Executive'] },
    { to: '/sustainability', label: 'Eco Metrics', icon: Leaf, roles: ['Admin', 'Executive', 'Operations Manager', 'Fleet Manager'] },
    { to: '/certificate', label: 'Carbon Certificate', icon: Award, roles: ['Admin', 'Executive', 'Operations Manager', 'Fleet Manager'] },
  ];

  // Filter items by user role
  const allowedItems = navItems.filter(item => {
    if (!user) return false;
    return item.roles.includes(user.role);
  });

  return (
    <aside className="w-72 min-h-screen glass-panel border-r border-cyber-border flex flex-col justify-between py-6 px-4 shrink-0">
      <div className="flex flex-col gap-8">
        {/* LOGO */}
        <div className="flex flex-col gap-1 px-2">
          <div className="flex items-center gap-2">
            <span className="font-mono text-2xl font-black tracking-widest bg-gradient-to-r from-cyber-cyan via-cyber-lightBlue to-cyber-purple bg-clip-text text-transparent animate-pulse-slow">
              QAGLS
            </span>
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-cyber-cyan/10 border border-cyber-cyan/30 text-[10px] text-cyber-cyan font-mono">
              <span className={`w-1.5 h-1.5 rounded-full ${wsConnected ? 'bg-cyber-cyan animate-ping' : 'bg-cyber-red'}`}></span>
              {wsConnected ? 'SYS ONLINE' : 'SYS OFFLINE'}
            </div>
          </div>
          <span className="text-[10px] text-cyber-muted font-medium tracking-tight uppercase">
            Quantum Autonomous Logistics
          </span>
        </div>

        {/* NAVIGATION LINKS */}
        <nav className="flex flex-col gap-1">
          {allowedItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `
                  flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-300
                  ${isActive 
                    ? 'bg-cyber-cyan/15 text-cyber-cyan border border-cyber-cyan/30 shadow-cyan-glow' 
                    : 'text-cyber-muted hover:bg-white/5 hover:text-cyber-text hover:border hover:border-white/5 border border-transparent'
                  }
                `}
              >
                <Icon className="w-4.5 h-4.5" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* USER PROFILE & LOGOUT */}
      <div className="flex flex-col gap-4 border-t border-cyber-border pt-4">
        {user && (
          <div className="flex items-center gap-3 px-2">
            <div className="w-10 h-10 rounded-full bg-cyber-lightBlue/10 border border-cyber-lightBlue/30 flex items-center justify-center text-cyber-lightBlue shadow-glass">
              <User className="w-5 h-5" />
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold text-cyber-text tracking-wide truncate max-w-[150px]">
                {user.name}
              </span>
              <span className="text-[10px] px-2 py-0.5 self-start font-bold uppercase rounded-md bg-cyber-purple/10 border border-cyber-purple/30 text-cyber-purple tracking-wide font-mono">
                {user.role}
              </span>
            </div>
          </div>
        )}
        
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 w-full px-4 py-2.5 rounded-lg text-sm font-medium text-cyber-muted hover:bg-cyber-red/10 hover:text-cyber-red hover:border hover:border-cyber-red/20 border border-transparent transition-all duration-300"
        >
          <LogOut className="w-4.5 h-4.5" />
          <span>Exit Interface</span>
        </button>
      </div>
    </aside>
  );
};
export default Sidebar;
