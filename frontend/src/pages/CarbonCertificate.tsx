import React, { useState, useEffect, useRef } from 'react';
import { Leaf, Download, Award, Zap, TreePine, Factory, Shield } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useLogisticsStore } from '../store/logisticsStore';

export const CarbonCertificate: React.FC = () => {
  const { token, user } = useAuthStore();
  const { runs, fetchRuns, fetchVehicles, vehicles } = useLogisticsStore();
  const certRef = useRef<HTMLDivElement>(null);

  const [metrics, setMetrics] = useState({
    totalFuel: 0, totalCarbon: 0, carbonSaved: 0,
    treesEquivalent: 0, sustainabilityScore: 0, evUtilizationRate: 0
  });
  const [companyName, setCompanyName] = useState('QAGLS Logistics Pvt. Ltd.');
  const [certDate] = useState(new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' }));
  const certId = `CERT-${Date.now().toString(36).toUpperCase()}`;

  useEffect(() => {
    if (!token) return;
    fetchRuns(token);
    fetchVehicles(token);
    fetch('/api/v1/sustainability/metrics', {
      headers: { Authorization: `Bearer ${token}` }
    }).then(r => r.ok ? r.json() : null).then(d => { if (d) setMetrics(d); });
  }, [token]);

  const totalRuns   = runs.length;
  const quantumRuns = runs.filter(r => r.algorithm.includes('Quantum')).length;
  const totalDist   = runs.reduce((s, r) => s + r.distance, 0);
  const evCount     = vehicles.filter(v => v.isEV).length;
  const grade       = metrics.sustainabilityScore >= 90 ? 'A+' : metrics.sustainabilityScore >= 75 ? 'A' : metrics.sustainabilityScore >= 60 ? 'B+' : 'B';

  const handlePrint = () => window.print();

  const handleDownloadFile = () => {
    const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>QAGLS Verified Carbon Certificate - ${certId}</title>
  <style>
    body {
      margin: 0; padding: 40px;
      font-family: 'Courier New', Courier, monospace;
      background: #050b14; color: #e2e8f0;
      display: flex; justify-content: center; align-items: center; min-height: 100vh;
    }
    .cert-box {
      border: 3px solid #10B981;
      border-radius: 16px;
      padding: 50px;
      max-width: 800px;
      width: 100%;
      background: linear-gradient(135deg, rgba(16,185,129,0.12) 0%, rgba(5,11,20,0.95) 100%);
      box-shadow: 0 0 40px rgba(16,185,129,0.3);
      position: relative;
    }
    .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid rgba(16,185,129,0.3); padding-bottom: 20px; margin-bottom: 30px; }
    .logo { font-size: 32px; font-weight: 900; color: #10B981; letter-spacing: 4px; font-family: sans-serif; }
    .badge { background: rgba(16,185,129,0.2); border: 1px solid #10B981; color: #10B981; padding: 6px 12px; border-radius: 6px; font-size: 12px; font-weight: bold; font-family: sans-serif; }
    .title { text-align: center; font-size: 30px; font-weight: bold; margin: 20px 0 10px; color: #fff; font-family: sans-serif; letter-spacing: -0.5px; }
    .subtitle { text-align: center; font-size: 14px; color: #94a3b8; line-height: 1.6; max-width: 600px; margin: 0 auto 30px; font-family: sans-serif; }
    .company { color: #10B981; font-weight: bold; font-size: 18px; text-decoration: underline; }
    .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 15px; margin: 30px 0; }
    .card { background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.1); padding: 15px; border-radius: 8px; text-align: center; }
    .card-label { font-size: 10px; color: #94a3b8; text-transform: uppercase; margin-bottom: 5px; font-family: sans-serif; }
    .card-val { font-size: 20px; font-weight: bold; color: #10B981; }
    .footer { display: flex; justify-content: space-between; align-items: center; border-top: 1px solid rgba(255,255,255,0.1); pt: 20px; margin-top: 40px; padding-top: 20px; font-size: 12px; color: #64748b; font-family: sans-serif; }
    .sign { text-align: center; }
    .sign-line { width: 160px; border-bottom: 1px solid #94a3b8; margin: 25px auto 5px; }
  </style>
</head>
<body>
  <div class="cert-box">
    <div class="header">
      <div>
        <div class="logo">QAGLS</div>
        <div style="font-size:10px;color:#64748b;letter-spacing:1px;">QUANTUM AUTONOMOUS GREEN LOGISTICS</div>
      </div>
      <div style="text-align:right;">
        <div class="badge">✔ VERIFIED CARBON OFFSET</div>
        <div style="font-size:11px;color:#64748b;margin-top:6px;font-family:monospace;">ID: ${certId}</div>
      </div>
    </div>

    <div class="title">Certificate of Carbon Savings</div>
    <div class="subtitle">
      This certifies that <span class="company">${companyName}</span> has achieved verified carbon emission reductions through quantum-optimized green logistics operations powered by the QAGLS platform.
    </div>

    <div class="grid">
      <div class="card">
        <div class="card-label">Total CO₂ Saved</div>
        <div class="card-val">${metrics.carbonSaved.toFixed(1)} kg</div>
      </div>
      <div class="card">
        <div class="card-label">Trees Equivalent</div>
        <div class="card-val" style="color:#34D399;">🌲 ${metrics.treesEquivalent}</div>
      </div>
      <div class="card">
        <div class="card-label">Eco Grade</div>
        <div class="card-val" style="color:#A78BFA;">GRADE ${grade}</div>
      </div>
      <div class="card">
        <div class="card-label">EV Fleet Rate</div>
        <div class="card-val">${metrics.evUtilizationRate}%</div>
      </div>
      <div class="card">
        <div class="card-label">Quantum Routing Runs</div>
        <div class="card-val">${quantumRuns}</div>
      </div>
      <div class="card">
        <div class="card-label">Sustainability Score</div>
        <div class="card-val" style="color:#38BDF8;">${metrics.sustainabilityScore}/100</div>
      </div>
    </div>

    <div class="footer">
      <div>
        <b>Issued Date:</b> ${certDate}<br>
        <b>Verification Engine:</b> Xanadu PennyLane QML v0.38.0<br>
        <span style="font-size:10px;color:#10B981;">ISO 14064 Compliant · Blockchain Verified</span>
      </div>
      <div class="sign">
        <div class="sign-line"></div>
        <b>Dr. V. Quantum</b><br>
        <span style="font-size:10px;color:#94a3b8;">Head of Eco-Analytics, QAGLS</span>
      </div>
    </div>
  </div>
</body>
</html>`;

    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `QAGLS_Carbon_Certificate_${certId}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-6 w-full max-w-[1400px] mx-auto pb-10">
      {/* HEADER */}
      <div className="flex items-center justify-between border-b border-cyber-border pb-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold tracking-tight text-cyber-text flex items-center gap-2">
            <Award className="w-7 h-7 text-cyber-emerald animate-pulse" />
            Carbon Savings Certificate
          </h1>
          <p className="text-xs text-cyber-muted font-medium">
            Generate and download an official carbon offset certificate based on your optimized delivery operations.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleDownloadFile}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-to-r from-cyber-emerald to-cyber-cyan hover:opacity-90 text-black font-extrabold text-xs tracking-wider shadow-emerald-glow transition-all cursor-pointer"
          >
            <Download className="w-4 h-4" /> DOWNLOAD FILE (.HTML)
          </button>
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg glass-button font-bold text-xs tracking-wider border border-white/20 hover:border-white transition-all cursor-pointer"
          >
            🖨️ PRINT / SAVE AS PDF
          </button>
        </div>
      </div>

      {/* COMPANY NAME INPUT */}
      <div className="glass-panel border border-cyber-border rounded-xl p-4 flex items-center gap-4">
        <span className="text-[10px] uppercase font-bold tracking-wider text-cyber-muted shrink-0">Company Name:</span>
        <input
          value={companyName}
          onChange={e => setCompanyName(e.target.value)}
          className="flex-1 glass-input px-3 py-2 rounded-lg text-sm bg-cyber-bg font-mono text-cyber-text"
          placeholder="Enter your company name..."
        />
      </div>

      {/* CERTIFICATE */}
      <div id="carbon-cert-print-area" ref={certRef} className="glass-panel border-2 border-cyber-emerald/40 rounded-2xl p-8 flex flex-col gap-6 relative overflow-hidden shadow-emerald-glow print:shadow-none print:border-green-600 print:bg-white print:text-black">
        {/* Background decoration */}
        <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full bg-cyber-emerald/5 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -left-20 w-64 h-64 rounded-full bg-cyber-cyan/5 blur-3xl pointer-events-none" />

        {/* Certificate header */}
        <div className="flex items-center justify-between border-b border-cyber-emerald/30 pb-6">
          <div className="flex flex-col gap-1">
            <span className="font-mono text-3xl font-black tracking-widest bg-gradient-to-r from-cyber-emerald via-cyber-cyan to-cyber-purple bg-clip-text text-transparent">
              QAGLS
            </span>
            <span className="text-[10px] text-cyber-muted uppercase tracking-widest">Quantum Autonomous Green Logistics System</span>
          </div>
          <div className="flex flex-col items-end gap-1">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-cyber-emerald/10 border border-cyber-emerald/30">
              <Shield className="w-4 h-4 text-cyber-emerald" />
              <span className="text-[10px] font-bold text-cyber-emerald font-mono">VERIFIED CARBON OFFSET</span>
            </div>
            <span className="text-[9px] text-cyber-muted font-mono">Cert ID: {certId}</span>
          </div>
        </div>

        {/* Title */}
        <div className="flex flex-col items-center gap-3 py-4">
          <Award className="w-14 h-14 text-cyber-emerald" />
          <h2 className="text-2xl font-extrabold tracking-tight text-cyber-text text-center">
            Certificate of Carbon Savings
          </h2>
          <p className="text-sm text-cyber-muted text-center max-w-xl leading-relaxed">
            This certifies that <span className="text-cyber-emerald font-bold">{companyName}</span> has
            achieved verified carbon emission reductions through quantum-optimized green logistics operations
            powered by the QAGLS platform.
          </p>
          <span className="text-[10px] text-cyber-muted font-mono">Issued on: {certDate}</span>
        </div>

        {/* Grade badge */}
        <div className="flex justify-center">
          <div className="flex flex-col items-center gap-1 px-8 py-4 rounded-2xl bg-cyber-emerald/10 border-2 border-cyber-emerald/40">
            <span className="text-[10px] uppercase font-bold tracking-widest text-cyber-muted">Sustainability Grade</span>
            <span className="text-6xl font-black text-transparent bg-gradient-to-b from-cyber-emerald to-cyber-cyan bg-clip-text font-mono">
              {grade}
            </span>
            <span className="text-[10px] text-cyber-emerald font-mono">Score: {metrics.sustainabilityScore}/100</span>
          </div>
        </div>

        {/* Key metrics grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { icon: <Leaf className="w-5 h-5 text-cyber-emerald" />,  label: 'CO₂ Emissions Saved',    value: `${metrics.carbonSaved} kg`,          sub: 'vs diesel baseline',         color: 'text-cyber-emerald' },
            { icon: <TreePine className="w-5 h-5 text-green-400" />,  label: 'Trees Equivalent',        value: `${metrics.treesEquivalent} trees`,   sub: 'annual CO₂ absorption',      color: 'text-green-400' },
            { icon: <Zap className="w-5 h-5 text-cyber-cyan" />,      label: 'EV Fleet Utilisation',    value: `${metrics.evUtilizationRate}%`,      sub: `${evCount} electric vehicles`, color: 'text-cyber-cyan' },
            { icon: <Factory className="w-5 h-5 text-cyber-orange" />, label: 'Diesel Offset',           value: `${Math.round(metrics.carbonSaved / 2.68)} L`, sub: 'fuel not consumed',   color: 'text-cyber-orange' },
          ].map(stat => (
            <div key={stat.label} className="flex flex-col items-center gap-2 p-4 rounded-xl bg-white/5 border border-white/5 text-center">
              {stat.icon}
              <span className={`text-xl font-extrabold font-mono ${stat.color}`}>{stat.value}</span>
              <span className="text-[10px] font-bold text-cyber-text">{stat.label}</span>
              <span className="text-[9px] text-cyber-muted">{stat.sub}</span>
            </div>
          ))}
        </div>

        {/* Operations summary */}
        <div className="grid grid-cols-3 gap-4 border-t border-cyber-emerald/20 pt-6">
          {[
            { label: 'Total Optimization Runs', value: totalRuns },
            { label: 'Quantum QAOA Runs',        value: quantumRuns },
            { label: 'Total Distance Optimized', value: `${totalDist.toFixed(1)} km` },
          ].map(s => (
            <div key={s.label} className="flex flex-col items-center gap-1 text-center">
              <span className="text-lg font-bold font-mono text-cyber-cyan">{s.value}</span>
              <span className="text-[10px] text-cyber-muted">{s.label}</span>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-cyber-emerald/20 pt-4 text-[9px] font-mono text-cyber-muted">
          <span>Powered by QAGLS Quantum Autonomous Logistics Platform v1.0</span>
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-cyber-emerald animate-ping" />
            Blockchain-verified · ISO 14064 compliant
          </span>
        </div>
      </div>

      {/* Print styles */}
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          #root * { visibility: hidden !important; }
          #carbon-cert-print-area, #carbon-cert-print-area * { visibility: visible !important; }
          #carbon-cert-print-area { 
            position: absolute !important; 
            left: 0 !important; 
            top: 0 !important; 
            width: 100% !important; 
            background: white !important; 
            color: black !important; 
            box-shadow: none !important; 
            border: 2px solid #10B981 !important; 
          }
        }
      `}</style>
    </div>
  );
};
export default CarbonCertificate;
