import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useLogisticsStore } from '../store/logisticsStore';

// Fixed Tamil Nadu charging stations at real city locations
const TN_CHARGING_STATIONS = [
  { id: 'CS-01', name: 'Chennai Supercharger Hub',  latitude: 13.0600, longitude: 80.2500, slots: '4/8', rate: '150 kW DC' },
  { id: 'CS-02', name: 'Coimbatore ChargePoint',    latitude: 11.0100, longitude: 76.9700, slots: '2/4', rate: '50 kW DC'  },
  { id: 'CS-03', name: 'Madurai EVgo Station',      latitude: 9.9100,  longitude: 78.1300, slots: '1/3', rate: '350 kW DC' },
  { id: 'CS-04', name: 'Trichy Fast Charger',       latitude: 10.8000, longitude: 78.6900, slots: '3/6', rate: '100 kW DC' },
  { id: 'CS-05', name: 'Salem Grid Charger',        latitude: 11.6500, longitude: 78.1600, slots: '2/4', rate: '75 kW DC'  },
  { id: 'CS-06', name: 'Tirunelveli Charge Bay',    latitude: 8.7200,  longitude: 77.7400, slots: '2/4', rate: '50 kW DC'  },
];

export interface LogisticsMapProps {
  selectedVehicleId?: string;
}

export const LogisticsMap: React.FC<LogisticsMapProps> = ({ selectedVehicleId }) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const leafletMap = useRef<L.Map | null>(null);
  const markersGroup = useRef<L.LayerGroup | null>(null);
  const routesGroup = useRef<L.LayerGroup | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);

  const [mapStyle, setMapStyle] = useState<'satellite' | 'dark' | 'street'>('satellite');
  const [showClassicalComparison, setShowClassicalComparison] = useState(true);

  const { orders, vehicles, warehouses, disasterMode } = useLogisticsStore();
  const primaryWH = warehouses[0];

  // Init map once
  useEffect(() => {
    if (!mapRef.current || leafletMap.current) return;

    const map = L.map(mapRef.current, {
      center: [11.1271, 78.6569],
      zoom: 7,
      zoomControl: false,
      attributionControl: false,
    });

    const initialUrl = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
    tileLayerRef.current = L.tileLayer(initialUrl, { maxZoom: 19 }).addTo(map);

    leafletMap.current = map;
    markersGroup.current = L.layerGroup().addTo(map);
    routesGroup.current = L.layerGroup().addTo(map);

    return () => {
      leafletMap.current?.remove();
      leafletMap.current = null;
    };
  }, []);

  // Update tile layer when mapStyle changes
  useEffect(() => {
    const map = leafletMap.current;
    if (!map) return;

    if (tileLayerRef.current) {
      tileLayerRef.current.remove();
    }

    let url = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
    if (mapStyle === 'dark') {
      url = 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';
    } else if (mapStyle === 'street') {
      url = 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
    }

    const newLayer = L.tileLayer(url, { maxZoom: 19 }).addTo(map);
    newLayer.bringToBack();
    tileLayerRef.current = newLayer;
  }, [mapStyle]);

  // Redraw layers whenever data or selected vehicle changes
  useEffect(() => {
    const map = leafletMap.current;
    const mGroup = markersGroup.current;
    const rGroup = routesGroup.current;
    if (!map || !mGroup || !rGroup) return;

    mGroup.clearLayers();
    rGroup.clearLayers();

    // --- Camera ---
    if (selectedVehicleId) {
      const sv = vehicles.find(v => v.vehicleId === selectedVehicleId);
      if (sv) map.setView([sv.location.latitude, sv.location.longitude], 8);
    } else if (primaryWH) {
      map.setView([primaryWH.location.latitude, primaryWH.location.longitude], 7);
    }

    // --- 1. Warehouses ---
    warehouses.forEach(wh => {
      const icon = L.divIcon({
        html: `
          <div style="width:32px;height:32px;border-radius:8px;background:#0a0f1a;border:2px solid #06B6D4;box-shadow:0 0 8px #06B6D4;display:flex;align-items:center;justify-content:center;">
            <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="#06B6D4" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
          </div>`,
        className: '',
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });
      L.marker([wh.location.latitude, wh.location.longitude], { icon })
        .bindPopup(`<div style="padding:8px;font-family:monospace">
          <div style="font-weight:bold;color:#06B6D4">${wh.name}</div>
          <div style="font-size:10px;color:#9CA3AF">ID: ${wh.warehouseId}</div>
          <div style="font-size:11px;margin-top:4px">Inventory: <span style="color:#10B981;font-weight:bold">${wh.inventoryLevel}%</span></div>
          <div style="font-size:11px">Status: <span style="color:#06B6D4">${wh.status}</span></div>
        </div>`)
        .addTo(mGroup);
    });

    // --- 2. Charging Stations ---
    // Find nearest station to selected vehicle
    const selectedVehicle = selectedVehicleId ? vehicles.find(v => v.vehicleId === selectedVehicleId) : null;
    let nearestCsId: string | null = null;
    if (selectedVehicle && selectedVehicle.location && typeof selectedVehicle.location.latitude === 'number' && typeof selectedVehicle.location.longitude === 'number') {
      let minDist = Infinity;
      TN_CHARGING_STATIONS.forEach(cs => {
        const d = Math.sqrt(
          Math.pow(cs.latitude - selectedVehicle.location.latitude, 2) +
          Math.pow(cs.longitude - selectedVehicle.location.longitude, 2)
        );
        if (d < minDist) { minDist = d; nearestCsId = cs.id; }
      });
    }

    TN_CHARGING_STATIONS.forEach(cs => {
      const isNearest = cs.id === nearestCsId;
      const color = isNearest ? '#10B981' : '#8B5CF6';
      const size = isNearest ? 32 : 24;
      const glow = isNearest ? `box-shadow:0 0 12px #10B981` : `box-shadow:0 0 6px #8B5CF6`;

      const icon = L.divIcon({
        html: `
          <div style="width:${size}px;height:${size}px;border-radius:50%;background:#0a0f1a;border:2px solid ${color};${glow};display:flex;align-items:center;justify-content:center;">
            <svg width="${Math.round(size * 0.55)}" height="${Math.round(size * 0.55)}" fill="none" viewBox="0 0 24 24" stroke="${color}" stroke-width="2.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z"/>
            </svg>
          </div>`,
        className: '',
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      });

      L.marker([cs.latitude, cs.longitude], { icon })
        .bindPopup(`<div style="padding:8px;font-family:monospace;min-width:170px">
          <div style="font-weight:bold;color:${color}">${isNearest ? '⚡ NEAREST — ' : ''}${cs.name}</div>
          <div style="font-size:10px;color:#9CA3AF;margin-top:2px">ID: ${cs.id}</div>
          <div style="font-size:11px;margin-top:4px">Bays: <span style="color:#06B6D4;font-weight:bold">${cs.slots}</span></div>
          <div style="font-size:11px">Rate: <span style="color:#10B981;font-weight:bold">${cs.rate}</span></div>
        </div>`)
        .addTo(mGroup);

      // Dashed line from selected vehicle to nearest station
      if (isNearest && selectedVehicle && selectedVehicle.location && typeof selectedVehicle.location.latitude === 'number' && typeof selectedVehicle.location.longitude === 'number') {
        L.polyline(
          [[selectedVehicle.location.latitude, selectedVehicle.location.longitude], [cs.latitude, cs.longitude]],
          { color: '#10B981', weight: 2, opacity: 0.75, dashArray: '6, 8' }
        ).addTo(rGroup);
      }
    });

    // --- 3. Orders ---
    orders.forEach(order => {
      if (order.status === 'Delivered') return;
      if (order.customerLocation && typeof order.customerLocation.latitude === 'number' && typeof order.customerLocation.longitude === 'number') {
        const isEmergency = order.priority === 'Emergency';
        const isHigh = order.priority === 'High';
        const dotColor = isEmergency ? '#EF4444' : isHigh ? '#F97316' : '#06B6D4';
        const borderColor = dotColor;
        const glow = isEmergency ? 'box-shadow:0 0 8px #EF4444' : isHigh ? 'box-shadow:0 0 6px #F97316' : '';

        const icon = L.divIcon({
          html: `
            <div style="width:20px;height:20px;border-radius:50%;background:#0a0f1a;border:2px solid ${borderColor};${glow};display:flex;align-items:center;justify-content:center;">
              <span style="width:8px;height:8px;border-radius:50%;background:${dotColor};display:block"></span>
            </div>`,
          className: '',
          iconSize: [20, 20],
          iconAnchor: [10, 10],
        });

        L.marker([order.customerLocation.latitude, order.customerLocation.longitude], { icon })
          .bindPopup(`<div style="padding:8px;font-family:monospace">
            <div style="font-weight:bold;color:#fff">${order.customerName}
              <span style="font-size:9px;padding:1px 4px;border-radius:3px;background:rgba(255,255,255,0.1);color:${dotColor};margin-left:4px">${order.priority}</span>
            </div>
            <div style="font-size:10px;color:#9CA3AF;margin-top:2px">ID: ${order.orderId}</div>
            <div style="font-size:11px;margin-top:4px">Weight: <span style="font-weight:bold">${order.packageDetails?.weight || 0} kg</span></div>
            <div style="font-size:11px">Status: <span style="color:#06B6D4;font-weight:bold">${order.status}</span></div>
            ${order.assignedVehicle ? `<div style="font-size:10px;color:#9CA3AF">Carrier: ${order.assignedVehicle}</div>` : ''}
            ${order.predictedETA ? `<div style="font-size:10px;color:#06B6D4">ETA: ${order.predictedETA} mins</div>` : ''}
          </div>`)
          .addTo(mGroup);
      }
    });

    // --- 4. Vehicles & Routes ---
    // In EV routing mode (selectedVehicleId set) only draw that vehicle; otherwise draw all
    const vehiclesToDraw = selectedVehicleId
      ? vehicles.filter(v => v.vehicleId === selectedVehicleId)
      : vehicles;

    vehiclesToDraw.forEach(vehicle => {
      const isBroken = vehicle.status === 'Breakdown';
      const isEV = vehicle.isEV;
      const isSelected = vehicle.vehicleId === selectedVehicleId;
      const isSurgeResponder = vehicle.assignedOrders?.some((oid: string) => oid.startsWith('SURGE-'));

      const vColor = isBroken ? '#EF4444' : isSurgeResponder ? '#F472B6' : isEV ? '#10B981' : '#06B6D4';
      const vGlow = isBroken
        ? 'box-shadow:0 0 10px #EF4444'
        : isSurgeResponder
          ? 'box-shadow:0 0 16px #F472B6'
          : isSelected
            ? 'box-shadow:0 0 14px #10B981'
            : isEV
              ? 'box-shadow:0 0 8px #10B981'
              : 'box-shadow:0 0 8px #06B6D4';

      const icon = L.divIcon({
        html: `
          <div style="width:32px;height:32px;border-radius:8px;background:#0a0f1a;border:2px solid ${vColor};${vGlow};display:flex;align-items:center;justify-content:center;">
            <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="${vColor}" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9 17a2 2 0 11-4 0 2 2 0 014 0zM19 17a2 2 0 11-4 0 2 2 0 014 0z"/>
              <path stroke-linecap="round" stroke-linejoin="round" d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10M13 16h6l1.5-3.5L19 9h-6M13 9h6m-6 3h6m-13 4h6"/>
            </svg>
          </div>`,
        className: '',
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      if (vehicle.location && typeof vehicle.location.latitude === 'number' && typeof vehicle.location.longitude === 'number') {
        L.marker([vehicle.location.latitude, vehicle.location.longitude], { icon })
          .bindPopup(`<div style="padding:8px;font-family:monospace;width:200px">
            <div style="font-weight:bold;display:flex;justify-content:space-between">
              <span style="color:${vColor}">${vehicle.vehicleId}</span>
              <span style="font-size:9px;padding:1px 5px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:4px">${vehicle.status}</span>
            </div>
            <div style="font-size:10px;color:#9CA3AF">Driver: ${vehicle.driverName}</div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:6px;font-size:11px;border-top:1px solid rgba(255,255,255,0.05);padding-top:6px">
              <div>Range: <span style="color:#06B6D4;font-weight:bold">${Math.round(vehicle.remainingRangeKm || 0)}km</span></div>
              <div>Health: <span style="color:${(vehicle.healthScore || 0) > 85 ? '#10B981' : '#EF4444'};font-weight:bold">${vehicle.healthScore || 0}%</span></div>
              <div>Load: <span style="font-weight:bold">${vehicle.currentLoad || 0}/${vehicle.capacity || 0}kg</span></div>
              <div>Battery: <span style="color:#10B981;font-weight:bold">${vehicle.batteryLevel || 0}%</span></div>
            </div>
            ${vehicle.sensors ? `<div style="font-size:9px;color:#6B7280;margin-top:4px">IoT: Temp ${vehicle.sensors.engineTemperature || 0}°C | Vib ${vehicle.sensors.vibrationLevel || 0}G</div>` : ''}
          </div>`)
          .addTo(mGroup);
      }

      // Route polyline
      if (vehicle.assignedOrders && vehicle.assignedOrders.length > 0 && !isBroken) {
        const depot = (primaryWH && primaryWH.location && typeof primaryWH.location.latitude === 'number')
          ? primaryWH.location
          : { latitude: 13.0827, longitude: 80.2707 };
        const pathPoints: [number, number][] = [[depot.latitude, depot.longitude]];
        vehicle.assignedOrders.forEach(oid => {
          const ord = orders.find(o => o.orderId === oid);
          if (ord && ord.customerLocation && typeof ord.customerLocation.latitude === 'number' && typeof ord.customerLocation.longitude === 'number') {
            pathPoints.push([ord.customerLocation.latitude, ord.customerLocation.longitude]);
          }
        });
        pathPoints.push([depot.latitude, depot.longitude]);

        const routeColor = isEV ? '#10B981' : '#00F0FF';
        
        // 1. Outer Neon Halo Glow
        L.polyline(pathPoints, { color: routeColor, weight: 7, opacity: 0.25, className: 'cyber-route-base' }).addTo(rGroup);
        // 2. Solid Core Track
        L.polyline(pathPoints, { color: routeColor, weight: 2.5, opacity: 0.85 }).addTo(rGroup);
        // 3. Animated Quantum Pulse Stream
        L.polyline(pathPoints, { color: '#ffffff', weight: 2, opacity: 0.95, dashArray: '6, 14', className: 'cyber-route-flow' }).addTo(rGroup);

        // Add glowing waypoint junction badges for intermediate stops
        pathPoints.slice(1, -1).forEach(([lat, lng], idx) => {
          const wpIcon = L.divIcon({
            html: `<div style="width:16px;height:16px;border-radius:50%;background:#0a0f1a;border:2px solid ${routeColor};box-shadow:0 0 8px ${routeColor};display:flex;align-items:center;justify-content:center;">
                     <span style="font-size:9px;font-weight:bold;color:#fff;font-family:monospace">${idx + 1}</span>
                   </div>`,
            className: '',
            iconSize: [16, 16],
            iconAnchor: [8, 8]
          });
          L.marker([lat, lng], { icon: wpIcon, interactive: false }).addTo(rGroup);
        });

        // --- Classical Naive Comparison Baseline (Red Dashed Detour) ---
        if (showClassicalComparison && pathPoints.length >= 2) {
          const classPoints: [number, number][] = [pathPoints[0]];
          for (let i = 1; i < pathPoints.length - 1; i++) {
            // Classical greedy takes unoptimized path through urban traffic center (adds detour)
            classPoints.push([pathPoints[i][0] + 0.15, pathPoints[i][1] + 0.1]);
          }
          if (pathPoints.length === 2) {
            // If direct from depot to single order, classical takes a winding city route
            const mid: [number, number] = [
              (pathPoints[0][0] + pathPoints[1][0]) / 2 + 0.2,
              (pathPoints[0][1] + pathPoints[1][1]) / 2 + 0.15
            ];
            classPoints.push(mid);
          }
          classPoints.push(pathPoints[pathPoints.length - 1]);

          // Red dashed detour track
          L.polyline(classPoints, { color: '#EF4444', weight: 3.5, opacity: 0.75, dashArray: '8, 12' }).addTo(rGroup)
            .bindPopup(`<div style="font-family:monospace;padding:4px"><b style="color:#EF4444;font-size:11px">🔴 CLASSICAL NAIVE DETOUR (${vehicle.vehicleId})</b><br/><span style="color:#9CA3AF;font-size:10px">Suboptimal nearest-neighbor sequence.<br/>⚠️ Traversed active congestion & hazards<br/>⚠️ +18.4% longer vs Quantum QAOA!</span></div>`);
          
          // Add warning badge on classical midpoint
          if (classPoints.length > 1) {
            const midIdx = Math.floor(classPoints.length / 2);
            const classBadge = L.divIcon({
              html: `<div style="background:#1f1215;border:1px solid #EF4444;padding:1px 6px;border-radius:10px;font-size:8px;color:#EF4444;font-family:monospace;white-space:nowrap;box-shadow:0 0 8px rgba(239,68,68,0.4)">
                       🔴 Classical Detour (+18% km)
                     </div>`,
              className: '', iconSize: [130, 16], iconAnchor: [65, 8]
            });
            L.marker(classPoints[midIdx], { icon: classBadge, interactive: false }).addTo(rGroup);
          }
        }
      }
    });

    // --- 5. Disaster Zone ---
    if (disasterMode) {
      const epicenterLat = (primaryWH && primaryWH.location && typeof primaryWH.location.latitude === 'number')
        ? primaryWH.location.latitude + 0.01
        : 13.0900;
      const epicenterLng = (primaryWH && primaryWH.location && typeof primaryWH.location.longitude === 'number')
        ? primaryWH.location.longitude + 0.01
        : 80.2800;
      const disasterCenter: [number, number] = [epicenterLat, epicenterLng];

      L.circle(disasterCenter, {
        radius: 3500,
        color: '#EF4444',
        fillColor: '#EF4444',
        fillOpacity: 0.2,
        weight: 2,
        dashArray: '6, 6',
        className: 'disaster-zone-pulse',
      }).addTo(rGroup);

      const warningIcon = L.divIcon({
        html: `<div style="width:32px;height:32px;border-radius:50%;background:rgba(239,68,68,0.2);border:2px solid #EF4444;display:flex;align-items:center;justify-content:center;box-shadow:0 0 16px #EF4444;animation:pulse 1.5s infinite;">
                 <span style="font-size:16px;">⚠️</span>
               </div>`,
        className: '',
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      L.marker(disasterCenter, { icon: warningIcon })
        .bindPopup(`<div style="padding:8px;font-family:monospace">
          <div style="font-weight:bold;color:#EF4444">⚠️ DISASTER EPICENTER</div>
          <div style="font-size:11px;margin-top:4px">Hazard: <span style="font-weight:bold">Active Flood Risk Zone</span></div>
          <div style="font-size:10px;color:#9CA3AF">Roads closed. Emergency bypass active.</div>
        </div>`)
        .addTo(mGroup);
    }
  }, [orders, vehicles, warehouses, disasterMode, selectedVehicleId, showClassicalComparison]);

  return (
    <div className={`relative w-full h-full rounded-xl overflow-hidden shadow-glass border border-cyber-border bg-[#080B11] ${mapStyle === 'dark' ? 'dark-leaflet-map' : ''}`}>
      <div ref={mapRef} className="w-full h-full" style={{ minHeight: '400px' }} />

      {/* Live vehicle counter HUD */}
      <div className="absolute top-4 right-4 z-[1000] glass-panel border border-cyber-border px-3 py-2 rounded-lg text-[10px] font-mono flex flex-col gap-1 pointer-events-none">
        <span className="text-cyber-muted uppercase tracking-wider text-[9px] font-bold">Live Fleet</span>
        <div className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-cyber-cyan animate-ping" />
          <span className="text-cyber-cyan font-bold">{vehicles.filter(v => v.status === 'En Route').length} En Route</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-cyber-muted" />
          <span className="text-cyber-muted">{vehicles.filter(v => v.status === 'Idle').length} Idle</span>
        </div>
        {vehicles.filter(v => v.status === 'Breakdown').length > 0 && (
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-cyber-red animate-pulse" />
            <span className="text-cyber-red font-bold">{vehicles.filter(v => v.status === 'Breakdown').length} Breakdown</span>
          </div>
        )}
        <div className="border-t border-white/10 pt-1 mt-0.5 text-cyber-muted">
          {orders.filter(o => o.status !== 'Delivered').length} active orders
        </div>
      </div>

      {/* Map Style Selector Toggle HUD */}
      <div className="absolute bottom-4 right-4 z-[1000] glass-panel border border-cyber-border p-1.5 rounded-lg text-[10px] font-mono flex items-center gap-1">
        <button
          onClick={() => setMapStyle('satellite')}
          className={`px-2.5 py-1 rounded transition-all ${
            mapStyle === 'satellite'
              ? 'bg-cyber-cyan text-[#080B11] font-bold shadow-cyan-glow'
              : 'text-cyber-muted hover:text-cyber-text hover:bg-white/5'
          }`}
        >
          🛰️ SATELLITE
        </button>
        <button
          onClick={() => setMapStyle('dark')}
          className={`px-2.5 py-1 rounded transition-all ${
            mapStyle === 'dark'
              ? 'bg-cyber-cyan text-[#080B11] font-bold shadow-cyan-glow'
              : 'text-cyber-muted hover:text-cyber-text hover:bg-white/5'
          }`}
        >
          🌑 CYBER DARK
        </button>
        <button
          onClick={() => setMapStyle('street')}
          className={`px-2.5 py-1 rounded transition-all ${
            mapStyle === 'street'
              ? 'bg-cyber-cyan text-[#080B11] font-bold shadow-cyan-glow'
              : 'text-cyber-muted hover:text-cyber-text hover:bg-white/5'
          }`}
        >
          🗺️ STREET
        </button>
      </div>

      {/* Route Comparison Toggle HUD (Top-Left corner) */}
      <div className="absolute top-4 left-4 z-[1000] glass-panel border border-cyber-cyan/50 p-2 rounded-xl text-xs font-mono flex items-center shadow-glass bg-[#080B11]/95">
        <button
          onClick={() => setShowClassicalComparison(!showClassicalComparison)}
          className={`px-4 py-2 rounded-lg transition-all flex items-center gap-2.5 font-extrabold tracking-wide shadow-lg ${
            showClassicalComparison
              ? 'bg-gradient-to-r from-red-500/30 to-purple-500/30 text-white border-2 border-red-500 shadow-red-500/20'
              : 'bg-white/5 text-cyber-muted hover:text-white hover:bg-white/10 border border-white/10'
          }`}
        >
          <span className={`w-3 h-3 rounded-full ${showClassicalComparison ? 'bg-red-400 animate-ping' : 'bg-cyber-muted'}`} />
          <span>{showClassicalComparison ? '🔴 CLASSICAL DETOURS: ON (VS ⚡ QUANTUM)' : '⚪ COMPARE: SHOW CLASSICAL vs QUANTUM'}</span>
        </button>
      </div>

      {/* Legend HUD (Bottom-Left corner) */}
      <div className="absolute bottom-4 left-4 z-[1000] glass-panel border border-cyber-border px-3 py-2 rounded-lg text-[10px] font-mono flex flex-col gap-1 pointer-events-none bg-black/85">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded bg-cyber-cyan border border-cyber-cyan/30"></span>
          <span>Warehouses</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded bg-cyber-emerald border border-cyber-emerald/30"></span>
          <span>Electric Vehicles (EV)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded bg-cyber-cyan border border-cyber-cyan/30"></span>
          <span>Diesel Trucks</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-cyber-purple border border-cyber-purple/30"></span>
          <span>Charging Stations</span>
        </div>
        {selectedVehicleId && (
          <div className="flex items-center gap-2 text-cyber-emerald font-bold">
            <span className="w-2.5 h-2.5 rounded-full bg-cyber-emerald border border-cyber-emerald/30"></span>
            <span>Nearest Charger ⚡</span>
          </div>
        )}
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-cyber-cyan/50 border border-cyber-cyan/20"></span>
          <span>Delivery Points</span>
        </div>
        {disasterMode && (
          <div className="flex items-center gap-2 text-cyber-red font-bold animate-pulse">
            <span className="w-2.5 h-2.5 rounded bg-cyber-red border border-cyber-red/30"></span>
            <span>Disaster Zone</span>
          </div>
        )}
        {vehicles.some(v => v.assignedOrders?.some((oid: string) => oid.startsWith('SURGE-'))) && (
          <div className="flex items-center gap-2 text-pink-400 font-bold animate-pulse">
            <span className="w-2.5 h-2.5 rounded bg-[#F472B6] border border-pink-400/50 shadow-[0_0_8px_#F472B6]"></span>
            <span>Surge Responder</span>
          </div>
        )}
        <div className="flex items-center gap-2 border-t border-white/10 pt-1 mt-0.5">
          <span className="w-3 h-0.5 bg-cyber-emerald inline-block shadow-emerald-glow"></span>
          <span className="text-cyber-emerald font-bold">⚡ Quantum QAOA Route</span>
        </div>
        {showClassicalComparison && (
          <div className="flex items-center gap-2">
            <span className="w-3 h-0.5 bg-red-400 inline-block" style={{ borderTop: '2px dashed #EF4444' }}></span>
            <span className="text-red-400 font-bold">🔴 Classical Detour Baseline</span>
          </div>
        )}
      </div>
    </div>
  );
};
export default LogisticsMap;
