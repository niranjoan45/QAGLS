import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import Sidebar from './components/Sidebar';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import Dashboard from './pages/Dashboard';
import OrderManagement from './pages/OrderManagement';
import FleetManagement from './pages/FleetManagement';
import QuantumOptimization from './pages/QuantumOptimization';
import SelfHealingSimulation from './pages/SelfHealingSimulation';
import DigitalTwin from './pages/DigitalTwin';
import SustainabilityDashboard from './pages/SustainabilityDashboard';
import DisasterMode from './pages/DisasterMode';
import BatteryAwareEVRouting from './pages/BatteryAwareEVRouting';
import ExplainableAI from './pages/ExplainableAI';
import CarbonCertificate from './pages/CarbonCertificate';
import HackathonDemoModal from './components/HackathonDemoModal';

// Route Guard for authenticated console sessions
const ProtectedRoute: React.FC<{ children: React.ReactElement }> = ({ children }) => {
  const { isAuthenticated } = useAuthStore();
  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

// Main Layout wrapping
const DashboardLayout: React.FC<{ children: React.ReactElement }> = ({ children }) => {
  return (
    <div className="flex w-screen min-h-screen overflow-hidden bg-cyber-bg relative">
      <Sidebar />
      <main className="flex-1 h-screen overflow-y-auto px-8 py-6">
        {children}
      </main>
      <HackathonDemoModal />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        {/* PUBLIC ACCESS CHANNELS */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot" element={<ForgotPassword />} />

        {/* PROTECTED CONTROL FREQUENCIES */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <DashboardLayout>
                <Dashboard />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/orders"
          element={
            <ProtectedRoute>
              <DashboardLayout>
                <OrderManagement />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/fleet"
          element={
            <ProtectedRoute>
              <DashboardLayout>
                <FleetManagement />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/optimize"
          element={
            <ProtectedRoute>
              <DashboardLayout>
                <QuantumOptimization />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/healing"
          element={
            <ProtectedRoute>
              <DashboardLayout>
                <SelfHealingSimulation />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/twin"
          element={
            <ProtectedRoute>
              <DashboardLayout>
                <DigitalTwin />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/sustainability"
          element={
            <ProtectedRoute>
              <DashboardLayout>
                <SustainabilityDashboard />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/disaster"
          element={
            <ProtectedRoute>
              <DashboardLayout>
                <DisasterMode />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/ev-routing"
          element={
            <ProtectedRoute>
              <DashboardLayout>
                <BatteryAwareEVRouting />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/xai"
          element={
            <ProtectedRoute>
              <DashboardLayout>
                <ExplainableAI />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/certificate"
          element={
            <ProtectedRoute>
              <DashboardLayout>
                <CarbonCertificate />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />

        {/* FALLBACK REDIRECT */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
