import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { RefreshCw, Mail, ArrowLeft } from 'lucide-react';

export const ForgotPassword: React.FC = () => {
  const [email, setEmail] = useState('');
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const response = await fetch(`http://localhost:8000/api/v1/auth/forgot-password?email=${encodeURIComponent(email)}`, {
        method: 'POST'
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.detail || "Password recovery request failed.");
      }

      setSuccess(`Recovery credentials transmitted to ${email}. Check security logs.`);
    } catch (e: any) {
      setError(e.message || "Failed to contact authorization terminal.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-screen flex items-center justify-center relative px-4 overflow-hidden bg-cyber-bg">
      <div className="absolute top-1/4 left-1/4 w-[350px] h-[350px] bg-cyber-cyan/10 rounded-full blur-3xl animate-pulse-slow" />
      <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-cyber-purple/10 rounded-full blur-3xl animate-pulse-slow" />
      
      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="w-full max-w-md glass-panel-heavy border border-cyber-border rounded-2xl p-8 relative z-10"
      >
        <Link to="/login" className="flex items-center gap-1.5 text-xs text-cyber-muted hover:text-cyber-cyan mb-6 transition-colors">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Return to Login</span>
        </Link>

        <div className="flex flex-col items-center gap-2 text-center mb-8">
          <h1 className="font-mono text-2xl font-black tracking-widest text-transparent bg-gradient-to-r from-cyber-cyan via-cyber-lightBlue to-cyber-purple bg-clip-text">
            RECOVER ACCESS
          </h1>
          <p className="text-xs text-cyber-muted tracking-tight uppercase">
            Transmit cryptographic signature reset link
          </p>
        </div>

        {error && (
          <div className="mb-6 px-4 py-3 rounded-lg bg-cyber-red/10 border border-cyber-red/30 text-cyber-red text-xs font-medium">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-6 px-4 py-3 rounded-lg bg-cyber-emerald/10 border border-cyber-emerald/30 text-cyber-emerald text-xs font-medium">
            {success}
          </div>
        )}

        <form onSubmit={handleReset} className="flex flex-col gap-5">
          {/* EMAIL */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-cyber-muted uppercase tracking-wider font-semibold">Registered Operator Email</label>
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
                <RefreshCw className="w-4 h-4" />
                <span>Recover Security Key</span>
              </>
            )}
          </button>
        </form>
      </motion.div>
    </div>
  );
};
export default ForgotPassword;
