import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { InventoryProvider } from './context/InventoryContext';
import Login from './components/Login';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import Products from './components/Products';
import Movements from './components/Movements';
import Alerts from './components/Alerts';
import Reports from './components/Reports';
import Users from './components/Users';

function MainApp() {
  const { user, can } = useAuth();
  const [currentTab, setCurrentTab] = useState('dashboard');

  if (!user) {
    return <Login />;
  }

  const activeTab = currentTab === 'users' && !can('usuarios:gestionar') ? 'dashboard' : currentTab;

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F2F1F2]">
      {/* Sidebar */}
      <Sidebar currentTab={activeTab} setCurrentTab={setCurrentTab} />

      {/* Main Container */}
      <div className="flex-1 flex flex-col min-h-screen overflow-x-hidden">
        <Navbar />

        <main className="flex-1 p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'dashboard' && <Dashboard setCurrentTab={setCurrentTab} />}
          {activeTab === 'products' && <Products />}
          {activeTab === 'movements' && <Movements />}
          {activeTab === 'alerts' && <Alerts setCurrentTab={setCurrentTab} />}
          {activeTab === 'reports' && <Reports />}
          {activeTab === 'users' && can('usuarios:gestionar') && <Users />}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <InventoryProvider>
        <MainApp />
      </InventoryProvider>
    </AuthProvider>
  );
}
