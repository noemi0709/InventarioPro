import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useInventory } from '../context/InventoryContext';
import {
  LayoutDashboard,
  Boxes,
  ArrowLeftRight,
  AlertOctagon,
  FileText,
  Users,
  ShieldCheck,
  PackageCheck
} from 'lucide-react';

export default function Sidebar({ currentTab, setCurrentTab }) {
  const { can, isConsulta } = useAuth();
  const { stats } = useInventory();

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, perm: 'dashboard:ver' },
    { id: 'products', label: 'Productos', icon: Boxes, badge: stats.totalSkus, perm: 'productos:ver' },
    { id: 'movements', label: 'Kardex & Movimientos', icon: ArrowLeftRight, perm: 'movimientos:ver' },
    { id: 'alerts', label: 'Alertas de Stock', icon: AlertOctagon, alertBadge: stats.alertCount, perm: 'alertas:ver' },
    { id: 'reports', label: 'Reportes Ejecutivos', icon: FileText, perm: 'reportes:ver' },
  ].filter(item => can(item.perm));

  if (can('usuarios:gestionar')) {
    navItems.push({ id: 'users', label: 'Usuarios & RBAC', icon: Users });
  }

  return (
    <aside className="no-print w-64 bg-[#163E62] text-[#F2F1F2] flex-shrink-0 flex flex-col justify-between shadow-xl min-h-screen">
      {/* Brand Header */}
      <div>
        <div className="p-6 border-b border-[#72A7D6]/20 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#163E62] to-[#72A7D6] border border-[#72A7D6]/50 flex items-center justify-center shadow-md">
            <PackageCheck className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="font-display font-extrabold text-lg tracking-tight text-white">
              Inventario<span className="text-[#72A7D6]">Pro</span>
            </div>
            <div className="text-[10px] text-[#DAC2EB] font-medium uppercase tracking-wider">
              Control de Almacén
            </div>
          </div>
        </div>

        {/* Read-only banner if Consulta */}
        {isConsulta && (
          <div className="mx-4 mt-4 p-2.5 rounded-xl bg-[#A5A2DA]/20 border border-[#A5A2DA]/40 text-[11px] text-[#DAC2EB] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#A5A2DA] flex-shrink-0" />
            <span>Perfil Auditor (Solo Lectura)</span>
          </div>
        )}

        {/* Navigation Items */}
        <nav className="p-4 space-y-1.5 mt-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setCurrentTab(item.id)}
                className={`w-full px-4 py-3 rounded-2xl text-xs font-bold flex items-center justify-between transition-all ${
                  active
                    ? 'bg-[#72A7D6] text-[#163E62] shadow-md transform translate-x-1'
                    : 'text-[#F2F1F2]/80 hover:bg-[#416799]/50 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${active ? 'text-[#163E62]' : 'text-[#72A7D6]'}`} />
                  <span>{item.label}</span>
                </div>
                {item.badge !== undefined && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                      active ? 'bg-[#163E62] text-white' : 'bg-[#416799] text-white'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
                {item.alertBadge > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-500 text-white animate-pulse">
                    {item.alertBadge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer info */}
      <div className="p-4 border-t border-[#72A7D6]/20 bg-[#102a42]/50 text-center">
        <div className="text-[11px] text-[#DAC2EB] font-bold">UTMA · Teteocan Technologies</div>
        <div className="text-[10px] text-[#F2F1F2]/50 mt-0.5">Versión 2.4 Enterprise</div>
      </div>
    </aside>
  );
}
