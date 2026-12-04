import React from 'react';
import { useAuth } from '../context/AuthContext';
import { LogOut, Shield, Wifi, WifiOff } from 'lucide-react';

export default function Navbar() {
  const { user, logout, backendOnline } = useAuth();

  return (
    <header className="no-print h-16 bg-white border-b border-[#BCB9D8]/50 px-6 flex items-center justify-between shadow-sm z-20">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
          <span className="text-xs font-bold text-[#163E62] uppercase tracking-wide">
            InventarioPro
          </span>
        </div>
        <span className="text-xs text-[#416799]/70 hidden md:inline">|</span>
        <span className="text-xs text-[#416799] hidden md:inline font-medium">
          Sistema de Control de Inventarios y Almacén · UTMA
        </span>
      </div>

      <div className="flex items-center gap-4">
        {/* Backend Status indicator */}
        <div
          title={backendOnline ? 'Conectado a la API REST Flask' : 'API Flask no disponible'}
          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1.5 border ${
            backendOnline
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-amber-50 text-amber-800 border-amber-200'
          }`}
        >
          {backendOnline ? <Wifi className="w-3.5 h-3.5 text-emerald-600" /> : <WifiOff className="w-3.5 h-3.5 text-amber-600" />}
          <span className="hidden sm:inline">{backendOnline ? 'API Conectada' : 'API Desconectada'}</span>
        </div>

        {/* User Badge */}
        <div className="flex items-center gap-3 pl-3 border-l border-[#BCB9D8]/40">
          <div className="w-9 h-9 rounded-xl bg-[#163E62] text-white flex items-center justify-center font-bold text-xs shadow-sm">
            {user?.avatar || 'US'}
          </div>
          <div className="hidden sm:block text-left">
            <div className="text-xs font-bold text-[#163E62] leading-tight">{user?.nombre}</div>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-[#DAC2EB]/40 text-[#163E62] border border-[#DAC2EB]">
                {user?.rol}
              </span>
            </div>
          </div>

          <button
            onClick={logout}
            title="Cerrar sesión"
            className="p-2 rounded-xl text-gray-500 hover:text-red-600 hover:bg-red-50 transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
