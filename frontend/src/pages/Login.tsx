import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { LogIn, Mail, Lock, ShieldCheck } from 'lucide-react';
import { useAuthStore } from '../store/authStore';

export const Login: React.FC = () => {
  const [email, setEmail] = useState('ops@qagls.com');
  const [password, setPassword] = useState('ops123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const navigate = useNavigate();
  const loginStore = useAuthStore();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await fetch('http://localhost:8000/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.detail || "Authentication Failed.");
      }

      const data = await response.json();
      loginStore.login(data.access_token, data.name, data.role, email);
      navigate('/');
    } catch (e: any) {
      setError(e.message || "Unable to connect to backend server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-screen flex items-center justify-center relative px-4 overflow-hidden bg-cyber-bg">
      {/* Background glow decorations */}
      <div className="absolute top-1/4 left-1/4 w-[350px] h-[350px] bg-cyber-cyan/10 rounded-full blur-3xl animate-pulse-slow" />
      <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-cyber-purple/10 rounded-full blur-3xl animate-pulse-slow" />
      
      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="w-full max-w-md glass-panel-heavy border border-cyber-border rounded-2xl p-8 relative z-10"
      >
        {/* LOGO HEADER */}
        <div className="flex flex-col items-center gap-2 text-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-cyber-cyan/10 border border-cyber-cyan/30 flex items-center justify-center text-cyber-cyan shadow-cyan-glow animate-pulse">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <h1 className="font-mono text-3xl font-black tracking-widest text-transparent bg-gradient-to-r from-cyber-cyan via-cyber-lightBlue to-cyber-purple bg-clip-text">
            QAGLS
          </h1>
          <p className="text-xs text-cyber-muted tracking-tight font-medium uppercase mt-0.5">
            Quantum Autonomous Green Logistics System
          </p>
        </div>

        {error && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mb-6 px-4 py-3 rounded-lg bg-cyber-red/10 border border-cyber-red/30 text-cyber-red text-xs font-medium"
          >
            {error}
          </motion.div>
        )}

        <form onSubmit={handleLogin} className="flex flex-col gap-5">
          {/* EMAIL */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-cyber-muted uppercase tracking-wider font-semibold">Terminal Uplink (Email)</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-cyber-muted" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-lg glass-input text-sm"
                placeholder="ops@qagls.com"
              />
            </div>
          </div>

          {/* PASSWORD */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs text-cyber-muted uppercase tracking-wider font-semibold">Security Matrix (Password)</label>
              <Link to="/forgot" className="text-xs text-cyber-cyan hover:underline tracking-tight">Forgot Access key?</Link>
            </div>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-cyber-muted" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-lg glass-input text-sm"
                placeholder="••••••••"
              />
            </div>
          </div>

          {/* SUBMIT BUTTON */}
          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-3 rounded-lg glass-button-cyan font-bold tracking-wider flex items-center justify-center gap-2 text-sm disabled:opacity-50"
          >
            {loading ? (
              <span className="w-5 h-5 rounded-full border-2 border-t-transparent border-cyber-cyan animate-spin"></span>
            ) : (
              <>
                <LogIn className="w-4 h-4" />
                <span>Initialize Core Interface</span>
              </>
            )}
          </button>
        </form>

        {/* DEMO ACCOUNTS HELPER */}
        <div className="mt-6 border-t border-cyber-border pt-4 text-center">
          <span className="text-[10px] text-cyber-muted font-mono block mb-2 uppercase">Development Node Pre-auth accounts:</span>
          <div className="flex flex-wrap justify-center gap-2 text-[9px] font-mono">
            <button onClick={() => { setEmail('admin@qagls.com'); setPassword('admin123'); }} className="px-2 py-1 rounded bg-white/5 border border-white/5 hover:border-cyber-cyan/35 text-cyber-cyan">Admin</button>
            <button onClick={() => { setEmail('ops@qagls.com'); setPassword('ops123'); }} className="px-2 py-1 rounded bg-white/5 border border-white/5 hover:border-cyber-cyan/35 text-cyber-cyan">Ops</button>
            <button onClick={() => { setEmail('fleet@qagls.com'); setPassword('fleet123'); }} className="px-2 py-1 rounded bg-white/5 border border-white/5 hover:border-cyber-cyan/35 text-cyber-cyan">Fleet</button>
            <button onClick={() => { setEmail('executive@qagls.com'); setPassword('exec123'); }} className="px-2 py-1 rounded bg-white/5 border border-white/5 hover:border-cyber-cyan/35 text-cyber-cyan">Exec</button>
          </div>
        </div>

        {/* REDIRECT TO REGISTER */}
        <div className="mt-6 text-center text-xs text-cyber-muted">
          Need a new console profile? <Link to="/register" className="text-cyber-cyan hover:underline font-semibold">Register Credentials</Link>
        </div>
      </motion.div>
    </div>
  );
};
export default Login;
