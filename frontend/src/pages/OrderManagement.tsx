import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Plus, 
  Search, 
  Trash2, 
  Clock, 
  MapPin, 
  SlidersHorizontal,
  FileSpreadsheet
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useLogisticsStore } from '../store/logisticsStore';
import type { Order } from '../store/logisticsStore';

export const OrderManagement: React.FC = () => {
  const { token, user } = useAuthStore();
  const { orders, disasterMode, fetchOrders, fetchVehicles, fetchWarehouses } = useLogisticsStore();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  
  // Modal states
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isTimelineOpen, setIsTimelineOpen] = useState(false);
  const [selectedTimeline, setSelectedTimeline] = useState<any[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // Form states
  const [customerName, setCustomerName] = useState('');
  const [sourceWarehouse, setSourceWarehouse] = useState('WH-01');
  const [lat, setLat] = useState('13.08');
  const [lng, setLng] = useState('80.27');
  const [address, setAddress] = useState('Chennai, Tamil Nadu');
  const [weight, setWeight] = useState('20.0');
  const [dimensions, setDimensions] = useState({ w: '30', h: '30', l: '30' });
  const [priority, setPriority] = useState('Medium');

  const [createError, setCreateError] = useState('');

  useEffect(() => {
    if (token) {
      fetchOrders(token);
      fetchVehicles(token);
      fetchWarehouses(token);
    }
  }, [token]);

  const TN_CITIES = [
    { name: 'Chennai', lat: 13.0827, lng: 80.2707 },
    { name: 'Madurai', lat: 9.9252, lng: 78.1198 },
    { name: 'Coimbatore', lat: 11.0168, lng: 76.9558 },
    { name: 'Trichy', lat: 10.7905, lng: 78.7047 },
    { name: 'Salem', lat: 11.6643, lng: 78.1460 },
    { name: 'Vellore', lat: 12.9165, lng: 79.1325 },
    { name: 'Tirunelveli', lat: 8.7139, lng: 77.7567 },
    { name: 'Erode', lat: 11.3410, lng: 77.7172 },
  ];

  const handleAutofillCoordinates = () => {
    const city = TN_CITIES[Math.floor(Math.random() * TN_CITIES.length)];
    setLat(city.lat.toFixed(4));
    setLng(city.lng.toFixed(4));
    setAddress(`${city.name}, Tamil Nadu`);
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setCreateError('');
    try {
      const payload = {
        customerName,
        sourceWarehouse,
        customerLocation: {
          latitude: parseFloat(lat),
          longitude: parseFloat(lng),
          address
        },
        packageDetails: {
          weight: parseFloat(weight),
          width: parseFloat(dimensions.w),
          height: parseFloat(dimensions.h),
          length: parseFloat(dimensions.l)
        },
        priority,
        status: "Pending"
      };

      const res = await fetch('/api/v1/orders/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        fetchOrders(token);
        setIsCreateOpen(false);
        setCustomerName('');
        setSourceWarehouse('WH-01');
        setLat('13.08');
        setLng('80.27');
        setAddress('Chennai, Tamil Nadu');
        setWeight('20.0');
        setPriority('Medium');
      } else {
        const err = await res.json();
        setCreateError(err.detail || 'Failed to create order.');
      }
    } catch (e) {
      setCreateError('Network error — is the backend running?');
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    if (!token) return;
    if (!confirm(`Confirm decommissioning order: ${orderId}?`)) return;

    try {
      const res = await fetch(`/api/v1/orders/${orderId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) fetchOrders(token);
    } catch (e) {
      console.error(e);
    }
  };

  const handleViewTimeline = async (order: Order) => {
    if (!token) return;
    setSelectedOrder(order);
    try {
      const res = await fetch(`/api/v1/orders/${order.orderId}/timeline`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setSelectedTimeline(data);
        setIsTimelineOpen(true);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const filteredOrders = orders.filter(order => {
    const matchesSearch = 
      order.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.orderId.toLowerCase().includes(searchTerm.toLowerCase());
      
    const matchesStatus = statusFilter === '' || order.status === statusFilter;
    const matchesPriority = priorityFilter === '' || order.priority === priorityFilter;

    return matchesSearch && matchesStatus && matchesPriority;
  });

  return (
    <div className="flex flex-col gap-6 w-full max-w-[1400px] mx-auto pb-10">
      {/* PAGE HEADER */}
      <div className="flex items-center justify-between border-b border-cyber-border pb-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold tracking-tight text-cyber-text">
            Package Dispatch Center
          </h1>
          <p className="text-xs text-cyber-muted font-medium">
            Manage, trace, and inject client shipments into the autonomous network.
          </p>
        </div>
        
        {user?.role !== 'Executive' && (
          <button
            onClick={() => setIsCreateOpen(true)}
            className="glass-button-cyan px-4 py-2 rounded-lg font-bold text-xs tracking-wider flex items-center gap-1.5 shadow-glass"
          >
            <Plus className="w-4 h-4" />
            <span>DISPATCH SHIPMENT</span>
          </button>
        )}
      </div>

      {/* FILTER CONTROLS */}
      <div className="glass-panel border border-cyber-border rounded-xl p-4 flex flex-col md:flex-row gap-4 items-center justify-between">
        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-cyber-muted" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg glass-input text-xs"
            placeholder="Search customer name or Order ID..."
          />
        </div>

        {/* Dropdown Filters */}
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="flex items-center gap-2 text-xs text-cyber-muted font-mono">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filters:</span>
          </div>
          
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="glass-input px-3 py-2 rounded-lg text-xs bg-cyber-bg cursor-pointer"
          >
            <option value="">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Assigned">Assigned</option>
            <option value="In Transit">In Transit</option>
            <option value="Delivered">Delivered</option>
            <option value="Cancelled">Cancelled</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="glass-input px-3 py-2 rounded-lg text-xs bg-cyber-bg cursor-pointer"
          >
            <option value="">All Priorities</option>
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
            <option value="Emergency">Emergency</option>
          </select>
        </div>
      </div>

      {/* ORDERS GRID/LIST */}
      <div className="glass-panel border border-cyber-border rounded-xl overflow-hidden shadow-glass">
        {filteredOrders.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-cyber-border bg-white/5 text-[10px] font-mono font-semibold uppercase tracking-wider text-cyber-muted">
                  <th className="py-4 px-5">Order ID</th>
                  <th className="py-4 px-5">Customer Name</th>
                  <th className="py-4 px-5">Source</th>
                  <th className="py-4 px-5">Destination</th>
                  <th className="py-4 px-5">Weight (Cargo)</th>
                  <th className="py-4 px-5">Priority</th>
                  <th className="py-4 px-5">Carrier Assigned</th>
                  <th className="py-4 px-5">Status</th>
                  <th className="py-4 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cyber-border text-xs">
                {filteredOrders.map((order) => {
                  const isEmergency = order.priority === 'Emergency';
                  const isHigh = order.priority === 'High';
                  const statusColors: any = {
                    Pending: 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20',
                    Assigned: 'bg-cyber-purple/10 text-cyber-purple border-cyber-purple/20',
                    'In Transit': 'bg-cyber-cyan/10 text-cyber-cyan border-cyber-cyan/20',
                    Delivered: 'bg-cyber-emerald/10 text-cyber-emerald border-cyber-emerald/20',
                    Cancelled: 'bg-cyber-red/10 text-cyber-red border-cyber-red/20',
                  };
                  
                  return (
                    <tr key={order.orderId} className="hover:bg-white/[2%] transition-all">
                      <td className="py-4 px-5 font-mono text-cyber-cyan font-bold">{order.orderId}</td>
                      <td className="py-4 px-5 font-semibold text-cyber-text">{order.customerName}</td>
                      <td className="py-4 px-5 text-cyber-muted font-mono">
                        <div className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 shrink-0 text-cyber-purple" />
                          <span className="truncate max-w-[120px]">{(order as any).sourceWarehouse || 'WH-01'}</span>
                        </div>
                      </td>
                      <td className="py-4 px-5 text-cyber-muted font-mono">
                        <div className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 shrink-0 text-cyber-cyan" />
                          <span className="truncate max-w-[130px]">{order.customerLocation.address || 'Tamil Nadu'}</span>
                        </div>
                      </td>
                      <td className="py-4 px-5 font-mono">{order.packageDetails.weight} kg</td>
                      <td className="py-4 px-5">
                        <span className={`px-2 py-0.5 rounded font-mono font-bold uppercase text-[9px] border ${
                          isEmergency 
                            ? 'bg-cyber-red/10 border-cyber-red/30 text-cyber-red' 
                            : isHigh 
                              ? 'bg-cyber-orange/10 border-cyber-orange/30 text-cyber-orange' 
                              : 'bg-white/5 border-white/5 text-cyber-muted'
                        }`}>
                          {order.priority}
                        </span>
                      </td>
                      <td className="py-4 px-5 font-mono text-cyber-lightBlue font-medium">
                        {order.assignedVehicle || 'Unassigned'}
                      </td>
                      <td className="py-4 px-5">
                        <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase border ${statusColors[order.status]}`}>
                          {order.status}
                        </span>
                      </td>
                      <td className="py-4 px-5 text-right flex items-center justify-end gap-2.5">
                        <button
                          onClick={() => handleViewTimeline(order)}
                          className="p-1.5 rounded bg-white/5 border border-white/5 hover:border-cyber-cyan/35 text-cyber-cyan transition-colors"
                          title="View Timeline & AI ETA"
                        >
                          <Clock className="w-4 h-4" />
                        </button>
                        
                        {user?.role === 'Admin' && (
                          <button
                            onClick={() => handleDeleteOrder(order.orderId)}
                            className="p-1.5 rounded bg-cyber-red/5 border border-cyber-red/15 hover:bg-cyber-red/25 text-cyber-red transition-all"
                            title="Delete Order"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center text-xs text-cyber-muted flex flex-col items-center gap-2">
            <FileSpreadsheet className="w-8 h-8 text-cyber-muted" />
            <span>No shipments currently logged on this node frequency.</span>
          </div>
        )}
      </div>

      {/* DISPATCH CREATE DIALOG */}
      <AnimatePresence>
        {isCreateOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-lg glass-panel-heavy border border-cyber-border rounded-xl p-6 shadow-glass flex flex-col gap-5"
            >
              <div className="flex items-center justify-between border-b border-cyber-border pb-3">
                <span className="font-mono text-sm font-bold uppercase tracking-wider text-cyber-cyan">Create Cargo Dispatch Ticket</span>
                <button onClick={() => setIsCreateOpen(false)} className="text-cyber-muted hover:text-cyber-red text-xs">Close</button>
              </div>

              <form onSubmit={handleCreateOrder} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase font-bold tracking-wider text-cyber-muted">Customer Name</label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="glass-input px-3.5 py-2 rounded-lg text-xs"
                    placeholder="E.g. Madurai Hospital Clinic"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase font-bold tracking-wider text-cyber-muted">Source Warehouse</label>
                  <select
                    value={sourceWarehouse}
                    onChange={(e) => setSourceWarehouse(e.target.value)}
                    className="glass-input px-3.5 py-2 rounded-lg text-xs bg-cyber-bg appearance-none cursor-pointer"
                  >
                    <option value="WH-01">WH-01 — Chennai Central Hub</option>
                    <option value="WH-02">WH-02 — Coimbatore Regional Terminal</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] uppercase font-bold tracking-wider text-cyber-muted">Package Weight (kg)</label>
                    <input
                      type="number"
                      step="0.1"
                      required
                      value={weight}
                      onChange={(e) => setWeight(e.target.value)}
                      className="glass-input px-3.5 py-2 rounded-lg text-xs font-mono"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] uppercase font-bold tracking-wider text-cyber-muted">Priority</label>
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value)}
                      className="glass-input px-3.5 py-2 rounded-lg text-xs bg-cyber-bg appearance-none cursor-pointer"
                    >
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                      {disasterMode && <option value="Emergency">Emergency</option>}
                    </select>
                  </div>
                </div>

                {/* COORDINATES */}
                <div className="border-t border-cyber-border/40 pt-3 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-cyber-muted">Destination Coordinates (Tamil Nadu)</span>
                    <button
                      type="button"
                      onClick={handleAutofillCoordinates}
                      className="text-[9px] font-mono px-2 py-0.5 rounded bg-cyber-cyan/15 border border-cyber-cyan/35 text-cyber-cyan hover:bg-cyber-cyan/35"
                    >
                      Autofill Coordinates
                    </button>
                  </div>
                  
                  <div className="grid grid-cols-3 gap-3">
                    <div className="flex flex-col gap-1">
                      <label className="text-[9px] uppercase font-semibold text-cyber-muted">Latitude</label>
                      <input
                        type="text"
                        required
                        value={lat}
                        onChange={(e) => setLat(e.target.value)}
                        className="glass-input px-3 py-1.5 rounded-lg text-xs font-mono"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[9px] uppercase font-semibold text-cyber-muted">Longitude</label>
                      <input
                        type="text"
                        required
                        value={lng}
                        onChange={(e) => setLng(e.target.value)}
                        className="glass-input px-3 py-1.5 rounded-lg text-xs font-mono"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[9px] uppercase font-semibold text-cyber-muted">Description</label>
                      <input
                        type="text"
                        required
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        className="glass-input px-3 py-1.5 rounded-lg text-xs"
                      />
                    </div>
                  </div>
                </div>

                {/* DIMENSIONS */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-[9px] uppercase font-semibold text-cyber-muted">Width (cm)</label>
                    <input
                      type="number"
                      required
                      value={dimensions.w}
                      onChange={(e) => setDimensions({ ...dimensions, w: e.target.value })}
                      className="glass-input px-3 py-1.5 rounded-lg text-xs font-mono"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[9px] uppercase font-semibold text-cyber-muted">Height (cm)</label>
                    <input
                      type="number"
                      required
                      value={dimensions.h}
                      onChange={(e) => setDimensions({ ...dimensions, h: e.target.value })}
                      className="glass-input px-3 py-1.5 rounded-lg text-xs font-mono"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[9px] uppercase font-semibold text-cyber-muted">Length (cm)</label>
                    <input
                      type="number"
                      required
                      value={dimensions.l}
                      onChange={(e) => setDimensions({ ...dimensions, l: e.target.value })}
                      className="glass-input px-3 py-1.5 rounded-lg text-xs font-mono"
                    />
                  </div>
                </div>

                {createError && (
                  <div className="text-[10px] font-mono text-cyber-red bg-cyber-red/10 border border-cyber-red/30 rounded-lg px-3 py-2">
                    ⚠ {createError}
                  </div>
                )}
                <button
                  type="submit"
                  className="w-full mt-2 py-3 rounded-lg glass-button-cyan font-bold tracking-wider text-xs"
                >
                  TRANSMIT DISPATCH TICKET
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* TIMELINE DIALOG */}
      <AnimatePresence>
        {isTimelineOpen && selectedOrder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md glass-panel-heavy border border-cyber-border rounded-xl p-6 shadow-glass flex flex-col gap-5"
            >
              <div className="flex items-center justify-between border-b border-cyber-border pb-3">
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-cyber-cyan">Trace Log: {selectedOrder.orderId}</span>
                <button onClick={() => setIsTimelineOpen(false)} className="text-cyber-muted hover:text-cyber-red text-xs">Close</button>
              </div>

              {/* DETAILS */}
              <div className="bg-white/5 border border-white/5 p-4 rounded-lg flex flex-col gap-1.5">
                <div className="text-xs text-cyber-text font-bold">Consignee: {selectedOrder.customerName}</div>
                <div className="text-[10px] text-cyber-muted font-mono flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-cyber-cyan" />
                  <span>Coords: {selectedOrder.customerLocation.latitude}, {selectedOrder.customerLocation.longitude}</span>
                </div>
                
                {selectedOrder.predictedETA && (
                  <div className="text-xs text-cyber-cyan font-semibold flex items-center gap-1.5 border-t border-white/5 pt-2 mt-1">
                    <Clock className="w-4 h-4 text-cyber-cyan animate-pulse" />
                    <span>AI Predicted Delivery ETA: {selectedOrder.predictedETA} minutes</span>
                  </div>
                )}
              </div>

              {/* TIMELINE GRAPHIC */}
              <div className="flex flex-col gap-6 pl-4 relative before:absolute before:left-6 before:top-2 before:bottom-2 before:w-[1px] before:bg-cyber-border">
                {selectedTimeline.map((step, idx) => (
                  <div key={idx} className="flex gap-4 items-start relative z-10">
                    <div className={`w-4 h-4 rounded-full flex items-center justify-center border ${
                      step.completed 
                        ? 'bg-cyber-cyan border-cyber-cyan shadow-cyan-glow' 
                        : 'bg-cyber-bg border-cyber-border'
                    }`}>
                      {step.completed && <span className="w-1.5 h-1.5 rounded-full bg-cyber-bg"></span>}
                    </div>
                    
                    <div className="flex flex-col gap-0.5">
                      <span className={`text-xs font-bold ${step.completed ? 'text-cyber-text' : 'text-cyber-muted'}`}>
                        {step.status}
                      </span>
                      <span className="text-[10px] text-cyber-muted">{step.details}</span>
                      {step.timestamp && (
                        <span className="text-[9px] font-mono text-cyber-cyan mt-0.5">
                          {new Date(step.timestamp).toLocaleTimeString()}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
export default OrderManagement;
