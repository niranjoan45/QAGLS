import React, { useState, useEffect } from 'react';
import { Brain, ChevronDown, ChevronRight, Cpu, Truck, Package, Zap, Target } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useLogisticsStore } from '../store/logisticsStore';

interface OrderExplanation {
  orderId: string;
  customerName: string;
  reasons: string[];
}

interface VehicleExplanation {
  driverName: string;
  isEV: boolean;
  capacity: number;
  orders: OrderExplanation[];
}

interface XAIResponse {
  runId: string;
  algorithm: string;
  explanation: Record<string, VehicleExplanation>;
  summary: {
    totalOrders: number;
    totalVehicles: number;
    evVehicles: number;
    priorityBreakdown: Record<string, number>;
    objectivesOptimized: string[];
    totalDistance: number;
    totalCarbon: number;
  };
}

const OBJECTIVE_COLORS: Record<string, string> = {
  'Distance':          'text-cyber-cyan   border-cyber-cyan/30   bg-cyber-cyan/10',
  'Fuel':              'text-cyber-orange border-cyber-orange/30 bg-cyber-orange/10',
  'CO2':               'text-cyber-emerald border-cyber-emerald/30 bg-cyber-emerald/10',
  'Delivery Time':     'text-cyber-purple border-cyber-purple/30 bg-cyber-purple/10',
  'Customer Priority': 'text-red-400      border-red-400/30      bg-red-400/10',
};

export const ExplainableAI: React.FC = () => {
  const { token } = useAuthStore();
  const { runs, fetchRuns } = useLogisticsStore();
  const [xai, setXai] = useState<XAIResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [adaptiveResult, setAdaptiveResult] = useState<any>(null);
  const [adaptiveLoading, setAdaptiveLoading] = useState(false);
  const [adaptiveError, setAdaptiveError] = useState<string | null>(null);

  useEffect(() => { if (token) fetchRuns(token); }, [token]);

  const fetchExplanation = async (runId: string) => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/v1/optimize/explain/${runId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) setXai(await res.json());
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const runAdaptive = async () => {
    if (!token) return;
    setAdaptiveLoading(true);
    setAdaptiveError(null);
    try {
      const res = await fetch('/api/v1/optimize/adaptive', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setAdaptiveResult(data);
        fetchRuns(token);
        fetchExplanation(data.runId);
      } else {
        const err = await res.json();
        setAdaptiveError(err.detail || 'Optimization failed.');
      }
    } catch (e) {
      setAdaptiveError('Network error — is the backend running?');
    }
    finally { setAdaptiveLoading(false); }
  };

  const toggle = (vid: string) => setExpanded(p => ({ ...p, [vid]: !p[vid] }));

  return (
    <div className="flex flex-col gap-6 w-full max-w-[1400px] mx-auto pb-10">
      {/* HEADER */}
      <div className="flex items-center justify-between border-b border-cyber-border pb-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold tracking-tight text-cyber-text flex items-center gap-2">
            <Brain className="w-7 h-7 text-cyber-purple animate-pulse" />
            Explainable AI — Route Decision Engine
          </h1>
          <p className="text-xs text-cyber-muted font-medium">
            Understand exactly why each vehicle and driver was selected for each delivery by the multi-objective QAOA optimizer.
          </p>
        </div>
      </div>

      {/* ADAPTIVE SOLVER + OBJECTIVES */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Adaptive solver card */}
        <div className="glass-panel border border-cyber-border rounded-xl p-5 flex flex-col gap-4">
          <span className="text-xs font-bold uppercase tracking-wider text-cyber-cyan flex items-center gap-1.5 border-b border-cyber-border pb-3">
            <Cpu className="w-4 h-4 text-cyber-cyan animate-pulse" />
            Quantum-Classical Adaptive Solver
          </span>
          <p className="text-xs text-cyber-muted leading-relaxed">
            Automatically selects the best solver based on problem complexity:
          </p>
          <div className="flex flex-col gap-2 font-mono text-[10px]">
            <div className="flex items-center gap-3 p-3 rounded-lg bg-white/5 border border-white/5">
              <div className="w-2 h-2 rounded-full bg-red-400 shrink-0" />
              <span className="text-cyber-muted">≤ 4 orders →</span>
              <span className="text-red-400 font-bold">Classical OR-Tools Heuristic</span>
              <span className="ml-auto text-cyber-muted">~5 ms</span>
            </div>
            <div className="flex items-center gap-3 p-3 rounded-lg bg-cyber-cyan/5 border border-cyber-cyan/10">
              <div className="w-2 h-2 rounded-full bg-cyber-cyan shrink-0 animate-pulse" />
              <span className="text-cyber-muted">&gt; 4 orders →</span>
              <span className="text-cyber-cyan font-bold">QAOA Quantum Solver</span>
              <span className="ml-auto text-cyber-muted">~35 ms</span>
            </div>
          </div>
          {adaptiveResult && (
            <div className="bg-white/5 border border-white/5 rounded-lg p-3 font-mono text-[10px] flex flex-col gap-1.5">
              <span className="text-cyber-cyan font-bold">Last Adaptive Run:</span>
              <span className="text-cyber-muted">Solver chosen: <span className="text-white font-bold">{adaptiveResult.adaptiveDecision?.solverChosen}</span></span>
              <span className="text-cyber-muted">Reason: <span className="text-cyber-text">{adaptiveResult.adaptiveDecision?.reason}</span></span>
              <span className="text-cyber-muted">Distance: <span className="text-cyber-emerald font-bold">{adaptiveResult.distance} km</span></span>
            </div>
          )}
          {adaptiveError && (
            <div className="bg-cyber-red/10 border border-cyber-red/30 rounded-lg px-3 py-2 text-[10px] font-mono text-cyber-red">
              ⚠ {adaptiveError}
            </div>
          )}
          <button
            onClick={runAdaptive}
            disabled={adaptiveLoading}
            className="w-full py-2.5 rounded-lg glass-button-cyan font-bold text-xs tracking-wider disabled:opacity-50 mt-auto"
          >
            {adaptiveLoading ? 'Selecting solver...' : 'RUN ADAPTIVE SOLVER'}
          </button>
        </div>

        {/* Multi-objective breakdown */}
        <div className="glass-panel border border-cyber-border rounded-xl p-5 flex flex-col gap-4">
          <span className="text-xs font-bold uppercase tracking-wider text-cyber-purple flex items-center gap-1.5 border-b border-cyber-border pb-3">
            <Target className="w-4 h-4 text-cyber-purple" />
            Multi-Objective QUBO Formulation
          </span>
          <p className="text-xs text-cyber-muted leading-relaxed">
            The QUBO matrix encodes 5 simultaneous objectives. Each term contributes to the final binary assignment:
          </p>
          <div className="flex flex-col gap-2">
            {[
              { obj: 'Distance',          formula: 'Σ dist(depot→customer) × 0.1',         weight: '40%' },
              { obj: 'Fuel',              formula: 'dist × (1 + weight/500) × 0.08',        weight: '20%' },
              { obj: 'CO2',               formula: 'fuel_proxy × 0.05 × 2.68',              weight: '15%' },
              { obj: 'Delivery Time',     formula: '(dist / 50 km/h) × 0.06',              weight: '15%' },
              { obj: 'Customer Priority', formula: '(5 − priority_rank) × 0.04',           weight: '10%' },
            ].map(({ obj, formula, weight }) => (
              <div key={obj} className={`flex items-center justify-between px-3 py-2 rounded-lg border font-mono text-[10px] ${OBJECTIVE_COLORS[obj]}`}>
                <div className="flex flex-col gap-0.5">
                  <span className="font-bold">{obj}</span>
                  <span className="opacity-70">{formula}</span>
                </div>
                <span className="font-bold text-xs">{weight}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* RUN SELECTOR */}
      <div className="glass-panel border border-cyber-border rounded-xl p-5 flex flex-col gap-3">
        <span className="text-xs font-bold uppercase tracking-wider text-cyber-cyan border-b border-cyber-border pb-3">
          Select Optimization Run to Explain
        </span>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {runs.slice(0, 6).map(run => (
            <button
              key={run.runId}
              onClick={() => fetchExplanation(run.runId)}
              className="flex flex-col gap-1.5 p-3 rounded-lg border border-cyber-border bg-white/5 hover:bg-white/10 hover:border-cyber-cyan/30 transition-all text-left"
            >
              <span className="text-[10px] font-bold text-cyber-cyan font-mono">{run.runId.slice(-12)}</span>
              <span className="text-[10px] text-cyber-muted">{run.algorithm}</span>
              <div className="flex gap-3 text-[9px] font-mono text-cyber-muted mt-1">
                <span>{run.distance.toFixed(1)} km</span>
                <span>{run.carbon.toFixed(1)} kg CO₂</span>
                <span className="text-cyber-cyan">{new Date(run.createdAt).toLocaleTimeString()}</span>
              </div>
            </button>
          ))}
          {runs.length === 0 && (
            <span className="text-xs text-cyber-muted col-span-3 py-4">No runs yet. Run the Adaptive Solver above first.</span>
          )}
        </div>
      </div>

      {/* XAI EXPLANATION PANEL */}
      {loading && (
        <div className="glass-panel border border-cyber-border rounded-xl p-8 flex items-center justify-center gap-3 text-cyber-cyan font-mono text-sm">
          <Cpu className="w-5 h-5 animate-spin" /> Generating explanations...
        </div>
      )}

      {xai && !loading && (
        <div className="flex flex-col gap-4">
          {/* Summary bar */}
          <div className="glass-panel border border-cyber-border rounded-xl p-5 flex flex-col gap-4">
            <span className="text-xs font-bold uppercase tracking-wider text-cyber-purple flex items-center gap-1.5 border-b border-cyber-border pb-3">
              <Brain className="w-4 h-4 text-cyber-purple" />
              Decision Summary — {xai.algorithm}
            </span>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 font-mono text-[10px]">
              <div className="flex flex-col gap-1 bg-white/5 border border-white/5 rounded-lg p-3">
                <span className="text-cyber-muted uppercase">Orders Optimized</span>
                <span className="text-xl font-bold text-cyber-cyan">{xai.summary.totalOrders}</span>
              </div>
              <div className="flex flex-col gap-1 bg-white/5 border border-white/5 rounded-lg p-3">
                <span className="text-cyber-muted uppercase">EV Vehicles Used</span>
                <span className="text-xl font-bold text-cyber-emerald">{xai.summary.evVehicles}/{xai.summary.totalVehicles}</span>
              </div>
              <div className="flex flex-col gap-1 bg-white/5 border border-white/5 rounded-lg p-3">
                <span className="text-cyber-muted uppercase">Total Distance</span>
                <span className="text-xl font-bold text-cyber-text">{xai.summary.totalDistance} km</span>
              </div>
              <div className="flex flex-col gap-1 bg-white/5 border border-white/5 rounded-lg p-3">
                <span className="text-cyber-muted uppercase">CO₂ Emitted</span>
                <span className="text-xl font-bold text-cyber-orange">{xai.summary.totalCarbon} kg</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <span className="text-[10px] text-cyber-muted font-mono">Objectives optimized:</span>
              {xai.summary.objectivesOptimized.map(obj => (
                <span key={obj} className={`text-[9px] px-2 py-0.5 rounded-full border font-bold font-mono ${OBJECTIVE_COLORS[obj] || 'text-cyber-text border-white/10 bg-white/5'}`}>
                  {obj}
                </span>
              ))}
            </div>
            <div className="flex gap-4 font-mono text-[10px] border-t border-cyber-border/40 pt-3">
              {Object.entries(xai.summary.priorityBreakdown).filter(([, v]) => v > 0).map(([p, count]) => (
                <span key={p} className="text-cyber-muted">
                  {p}: <span className={`font-bold ${p === 'Emergency' ? 'text-cyber-red' : p === 'High' ? 'text-cyber-orange' : 'text-cyber-text'}`}>{count}</span>
                </span>
              ))}
            </div>
          </div>

          {/* Per-vehicle explanations */}
          <div className="flex flex-col gap-3">
            {Object.entries(xai.explanation).map(([vid, vex]) => (
              <div key={vid} className="glass-panel border border-cyber-border rounded-xl overflow-hidden">
                <button
                  onClick={() => toggle(vid)}
                  className="w-full flex items-center justify-between p-4 hover:bg-white/5 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg border ${vex.isEV ? 'bg-cyber-emerald/10 border-cyber-emerald/30 text-cyber-emerald' : 'bg-cyber-orange/10 border-cyber-orange/30 text-cyber-orange'}`}>
                      <Truck className="w-4 h-4" />
                    </div>
                    <div className="flex flex-col items-start gap-0.5">
                      <span className="text-sm font-bold text-cyber-text">{vid} — {vex.driverName}</span>
                      <div className="flex items-center gap-3 text-[10px] font-mono text-cyber-muted">
                        <span>{vex.isEV ? '⚡ Electric Vehicle' : '⛽ Diesel Truck'}</span>
                        <span>Capacity: {vex.capacity} kg</span>
                        <span className="text-cyber-cyan">{vex.orders.length} orders assigned</span>
                      </div>
                    </div>
                  </div>
                  {expanded[vid] ? <ChevronDown className="w-4 h-4 text-cyber-muted" /> : <ChevronRight className="w-4 h-4 text-cyber-muted" />}
                </button>

                {expanded[vid] && (
                  <div className="border-t border-cyber-border px-4 pb-4 flex flex-col gap-3 pt-3">
                    {vex.orders.length === 0 ? (
                      <span className="text-xs text-cyber-muted">No orders assigned to this vehicle.</span>
                    ) : vex.orders.map(oex => (
                      <div key={oex.orderId} className="bg-white/5 border border-white/5 rounded-lg p-3 flex flex-col gap-2">
                        <div className="flex items-center gap-2">
                          <Package className="w-3.5 h-3.5 text-cyber-cyan shrink-0" />
                          <span className="text-xs font-bold text-cyber-text">{oex.orderId}</span>
                          <span className="text-[10px] text-cyber-muted">— {oex.customerName}</span>
                        </div>
                        <div className="flex flex-col gap-1 pl-5">
                          {oex.reasons.map((reason, i) => (
                            <div key={i} className="flex items-start gap-2 text-[10px] font-mono text-cyber-muted">
                              <Zap className="w-3 h-3 text-cyber-cyan shrink-0 mt-0.5" />
                              <span>{reason}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
export default ExplainableAI;
