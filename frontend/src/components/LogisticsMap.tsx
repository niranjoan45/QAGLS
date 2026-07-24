import React, { useEffect, useRef } from 'react';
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

    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      maxZoom: 20,
    }).addTo(map);

    leafletMap.current = map;
    markersGroup.current = L.layerGroup().addTo(map);
    routesGroup.current = L.layerGroup().addTo(map);

    return () => {
      leafletMap.current?.remove();
      leafletMap.current = null;
    };
  }, []);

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

      const vColor = isBroken ? '#EF4444' : isEV ? '#10B981' : '#06B6D4';
      const vGlow = isBroken
        ? 'box-shadow:0 0 10px #EF4444'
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

        const routeColor = isEV ? '#10B981' : '#3B82F6';
        L.polyline(pathPoints, { color: routeColor, weight: 3, opacity: 0.65, dashArray: isEV ? undefined : '5,10' }).addTo(rGroup);
        L.polyline(pathPoints, { color: routeColor, weight: 1, opacity: 0.9, dashArray: '8,20' }).addTo(rGroup);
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
        color: '#EF4444', fillColor: '#EF4444', fillOpacity: 0.15,
        radius: 1200, weight: 2, dashArray: '6,6',
      }).addTo(rGroup);

      const warningIcon = L.divIcon({
        html: `
          <div style="width:32px;height:32px;border-radius:50%;background:#0a0f1a;border:2px solid #EF4444;box-shadow:0 0 10px #EF4444;display:flex;align-items:center;justify-content:center;">
            <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="#EF4444" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
            </svg>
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
  }, [orders, vehicles, warehouses, disasterMode, selectedVehicleId]);

  return (
    <div className="relative w-full h-full rounded-xl overflow-hidden shadow-glass border border-cyber-border dark-leaflet-map">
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

      {/* Legend HUD */}
      <div className="absolute top-4 left-4 z-[1000] glass-panel border border-cyber-border px-3 py-2 rounded-lg text-[10px] font-mono flex flex-col gap-1 pointer-events-none">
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
      </div>
    </div>
  );
};
export default LogisticsMap;
