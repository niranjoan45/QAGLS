import { create } from 'zustand';

export interface Location {
  latitude: number;
  longitude: number;
  address?: string;
}

export interface PackageDetails {
  weight: number;
  width: number;
  height: number;
  length: number;
}

export interface Order {
  orderId: string;
  customerName: string;
  customerLocation: Location;
  packageDetails: PackageDetails;
  priority: string;
  status: string;
  assignedVehicle: string | null;
  predictedETA: number | null;
  createdAt: string;
}

export interface Vehicle {
  vehicleId: string;
  driverName: string;
  capacity: number;
  currentLoad: number;
  batteryLevel: number;
  fuelLevel?: number;
  healthScore: number;
  status: string;
  location: Location;
  assignedOrders: string[];
  isEV: boolean;
  remainingRangeKm: number;
  sensors?: {
    engineTemperature: number;
    vibrationLevel: number;
    batteryHealth: number;
    coolantLevel: number;
    brakeWear: number;
  };
}

export interface Warehouse {
  warehouseId: string;
  name: string;
  location: Location;
  inventoryLevel: number;
  status: string;
}

export interface Incident {
  incidentId: string;
  incidentType: string;
  vehicleId?: string;
  warehouseId?: string;
  location: Location;
  severity: string;
  status: string;
  recoveryActions: string[];
  createdAt: string;
  delayAvoidedMinutes: number;
  ordersReassigned: string[];
}

export interface OptimizationRun {
  runId: string;
  algorithm: string;
  distance: number;
  fuel: number;
  carbon: number;
  executionTime: number;
  improvement: number;
  createdAt: string;
  routeSequence: Record<string, string[]>;
  triggerEvent?: {
    eventType: string;
    severity: number;
    description: string;
    location?: { latitude: number; longitude: number };
  };
  quantumTraining?: {
    modelAccuracy: string;
    circuitDepth: string;
    groundStateProbability: number;
    trainingEpochs: number;
    lossConvergence: number;
    quantumAdvantage: string;
    optimizedParameters?: { gamma: number[]; beta: number[] };
  };
}

export interface QuboRegenEvent {
  phase: string;
  eventType?: string;
  severity?: number;
  matrixSize?: number;
  nonZeroEntries?: number;
  penaltyFactor?: number;
  matrixDelta?: number;
  runId?: string;
  solution?: {
    distance: number;
    fuel: number;
    carbon: number;
    executionTime: number;
    improvement: number;
  };
}

interface LogisticsState {
  orders: Order[];
  vehicles: Vehicle[];
  warehouses: Warehouse[];
  incidents: Incident[];
  runs: OptimizationRun[];
  disasterMode: boolean;
  wsLogs: string[];
  wsConnected: boolean;
  socket: WebSocket | null;
  
  activeIncidentPhase: string;
  activeIncidentData: any;
  activeIncidentMetrics: any;

  quboRegenEvent: QuboRegenEvent | null;
  engineStatus: any | null;
  
  fetchOrders: (token: string) => Promise<void>;
  fetchVehicles: (token: string) => Promise<void>;
  fetchWarehouses: (token?: string) => Promise<void>;
  fetchIncidents: (token: string) => Promise<void>;
  fetchRuns: (token: string) => Promise<void>;
  fetchEngineStatus: () => Promise<void>;
  reseedNodeNetwork: (lat: number, lng: number, token: string) => Promise<void>;
  
  connectWebSocket: () => void;
  disconnectWebSocket: () => void;
  addLog: (log: string) => void;
  setDisasterMode: (active: boolean) => void;
}

const API_BASE = import.meta.env.VITE_API_URL ? `https://${import.meta.env.VITE_API_URL}/api/v1` : "/api/v1";
const WS_URL = import.meta.env.VITE_API_URL ? `wss://${import.meta.env.VITE_API_URL}/ws` : `ws://${window.location.host}/ws`;

export const useLogisticsStore = create<LogisticsState>((set, get) => ({
  orders: [],
  vehicles: [],
  warehouses: [],
  incidents: [],
  runs: [],
  disasterMode: false,
  wsLogs: ["🖥️ [SYSTEM] QAGLS Autonomous OS initialized. Standing by."],
  wsConnected: false,
  socket: null,
  activeIncidentPhase: 'Idle',
  activeIncidentData: null,
  activeIncidentMetrics: null,
  quboRegenEvent: null,
  engineStatus: null,

  fetchOrders: async (token) => {
    try {
      const res = await fetch(`${API_BASE}/orders/`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        set({ orders: data });
      }
    } catch (e) {
      console.error("Error fetching orders:", e);
    }
  },

  fetchVehicles: async (token) => {
    try {
      const res = await fetch(`${API_BASE}/vehicles/`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        set({ vehicles: data });
      }
    } catch (e) {
      console.error("Error fetching vehicles:", e);
    }
  },

  fetchWarehouses: async (token?: string) => {
    try {
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const res = await fetch(`${API_BASE}/warehouses/`, { headers });
      if (res.ok) {
        const data = await res.json();
        if (data.length > 0) set({ warehouses: data });
      }
    } catch (e) {
      console.error('Error fetching warehouses:', e);
    }
  },

  fetchIncidents: async (token) => {
    try {
      const res = await fetch(`${API_BASE}/simulation/incidents`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        set({ incidents: data });
      }
    } catch (e) {
      console.error("Error fetching incidents:", e);
    }
  },

  fetchRuns: async (token) => {
    try {
      const res = await fetch(`${API_BASE}/optimize/history`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        set({ runs: data });
      }
    } catch (e) {
      console.error("Error fetching optimization history:", e);
    }
  },

  fetchEngineStatus: async () => {
    try {
      const res = await fetch(`${API_BASE}/optimize/engine-status`);
      if (res.ok) {
        const data = await res.json();
        set({ engineStatus: data });
      }
    } catch (e) {
      console.error("Error fetching quantum engine status:", e);
    }
  },

  reseedNodeNetwork: async (lat, lng, token) => {
    try {
      const res = await fetch(`${API_BASE}/simulation/reseed?lat=${lat}&lng=${lng}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        get().fetchWarehouses();
        get().fetchVehicles(token);
        get().fetchOrders(token);
        get().fetchIncidents(token);
        get().fetchRuns(token);
      }
    } catch (e) {
      console.error("Error reseeding network around coordinates:", e);
    }
  },

  addLog: (log) => {
    set(state => ({
      wsLogs: [...state.wsLogs.slice(-49), `${new Date().toLocaleTimeString()} ${log}`]
    }));
  },

  setDisasterMode: (active) => {
    set({ disasterMode: active });
  },

  connectWebSocket: () => {
    const currentSocket = get().socket;
    if (currentSocket && currentSocket.readyState === WebSocket.OPEN) {
      return;
    }

    console.log("Connecting WebSocket to", WS_URL);
    const ws = new WebSocket(WS_URL);
    
    ws.onopen = () => {
      console.log("WebSocket connected successfully.");
      set({ wsConnected: true, socket: ws });
      get().addLog("🔌 [NETWORK] Established secure WebSocket channel to logistics node.");
    };

    ws.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);
        console.log("WS Event:", payload);
        
        const token = localStorage.getItem('qagls_token') || "";
        
        switch (payload.type) {
          case "INCIDENT_UPDATE":
            get().addLog(payload.log);
            set({ 
              activeIncidentPhase: payload.phase || 'Idle', 
              activeIncidentData: payload.incident || null,
              activeIncidentMetrics: payload.metrics || null
            });
            // Refresh data based on phase
            if (token) {
              get().fetchVehicles(token);
              get().fetchOrders(token);
              get().fetchIncidents(token);
              get().fetchRuns(token);
            }
            break;
            
          case "DISASTER_MODE":
            get().addLog(payload.log);
            set({ disasterMode: payload.active });
            if (token) {
              get().fetchOrders(token);
            }
            break;
            
          case "QUBO_REGEN":
            get().addLog(payload.log);
            set({ quboRegenEvent: payload });
            if (payload.phase === 'Complete' && localStorage.getItem('qagls_token')) {
              const t = localStorage.getItem('qagls_token')!;
              get().fetchRuns(t);
              get().fetchVehicles(t);
              get().fetchOrders(t);
            }
            break;

          case "METRICS_REFRESH":
            get().addLog(`📊 [METRICS] Refreshed. Efficiency: ${payload.data.route_efficiency}%.`);
            break;
            
          default:
            break;
        }
      } catch (e) {
        console.error("Error parsing WS payload:", e);
      }
    };

    ws.onerror = (e) => {
      console.error("WebSocket error:", e);
      get().addLog("⚠️ [NETWORK] WebSocket connection error.");
    };

    ws.onclose = () => {
      console.log("WebSocket disconnected.");
      set({ wsConnected: false, socket: null });
      get().addLog("🔌 [NETWORK] WebSocket channel closed. Attempting reconnect...");
      // Auto-reconnect after 5 seconds
      setTimeout(() => {
        if (localStorage.getItem('qagls_token')) {
          get().connectWebSocket();
        }
      }, 5000);
    };
  },

  disconnectWebSocket: () => {
    const ws = get().socket;
    if (ws) {
      ws.close();
      set({ socket: null, wsConnected: false });
    }
  }
}));
export type { LogisticsState };
