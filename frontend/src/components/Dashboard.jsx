import React from 'react';
import { useInventory } from '../context/InventoryContext';
import { useAuth } from '../context/AuthContext';
import {
  Boxes,
  Package,
  DollarSign,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  TrendingUp,
  FileSpreadsheet
} from 'lucide-react';

export default function Dashboard({ setCurrentTab }) {
  const { stats, movements } = useInventory();
  const { can } = useAuth();

  const recentMovements = movements.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Top Banner / Welcome */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
        <div>
          <h1 className="text-2xl lg:text-3xl font-display font-extrabold text-[#163E62]">
            Panel de Control General
          </h1>
          <p className="text-xs sm:text-sm text-[#416799] mt-0.5">
            Métricas operativas en tiempo real calculadas sobre el inventario físico actual
          </p>
        </div>

        <div className="flex items-center gap-2">
          {can('movimientos:registrar') && (
            <button
              onClick={() => setCurrentTab('movements')}
              className="px-4 py-2.5 rounded-xl bg-[#163E62] hover:bg-[#416799] text-white text-xs font-bold flex items-center gap-2 shadow-sm transition-all"
            >
              <ArrowUpRight className="w-4 h-4 text-[#72A7D6]" />
              <span>Registrar Movimiento</span>
            </button>
          )}
          {can('reportes:ver') && (
            <button
              onClick={() => setCurrentTab('reports')}
              className="px-4 py-2.5 rounded-xl bg-white border border-[#416799]/30 text-[#163E62] hover:bg-[#F2F1F2] text-xs font-bold flex items-center gap-2 shadow-sm transition-all"
            >
              <FileSpreadsheet className="w-4 h-4 text-[#416799]" />
              <span>Emitir Reporte</span>
            </button>
          )}
        </div>
      </div>

      {/* Real KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* SKUs */}
        <div className="bg-white rounded-3xl p-6 border border-[#BCB9D8]/50 shadow-card flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-[#416799] uppercase tracking-wider">Catálogo Activo</div>
            <div className="text-3xl font-display font-black text-[#163E62] mt-1.5">{stats.totalSkus}</div>
            <div className="text-[11px] text-gray-500 mt-1">Líneas de producto registradas</div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-[#72A7D6]/20 border border-[#72A7D6]/40 flex items-center justify-center">
            <Boxes className="w-6 h-6 text-[#163E62]" />
          </div>
        </div>

        {/* Total Units */}
        <div className="bg-white rounded-3xl p-6 border border-[#BCB9D8]/50 shadow-card flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-[#416799] uppercase tracking-wider">Existencias Totales</div>
            <div className="text-3xl font-display font-black text-[#163E62] mt-1.5">{stats.totalUnits.toLocaleString('es-MX')}</div>
            <div className="text-[11px] text-emerald-600 font-semibold mt-1">Unidades en almacén físico</div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center">
            <Package className="w-6 h-6 text-emerald-600" />
          </div>
        </div>

        {/* Valuation */}
        <div className="bg-white rounded-3xl p-6 border border-[#BCB9D8]/50 shadow-card flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-[#416799] uppercase tracking-wider">Valoración Física</div>
            <div className="text-3xl font-display font-black text-[#163E62] mt-1.5">
              ${stats.totalValue.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-gray-500 mt-1">A precio de costo actual</div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-[#DAC2EB]/30 border border-[#DAC2EB]/60 flex items-center justify-center">
            <DollarSign className="w-6 h-6 text-[#163E62]" />
          </div>
        </div>

        {/* Critical Alerts */}
        <div className="bg-white rounded-3xl p-6 border border-[#BCB9D8]/50 shadow-card flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-[#416799] uppercase tracking-wider">Alertas de Reorden</div>
            <div className="text-3xl font-display font-black text-amber-600 mt-1.5">{stats.alertCount}</div>
            <div className="text-[11px] text-amber-700 font-medium mt-1">
              {stats.outCount} agotados · {stats.lowCount} en mínimo
            </div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center">
            <AlertTriangle className="w-6 h-6 text-amber-600" />
          </div>
        </div>
      </div>

      {/* Middle Grid: Stock Breakdown & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Stock Breakdown */}
        <div className="bg-white rounded-3xl p-6 border border-[#BCB9D8]/50 shadow-card lg:col-span-1 space-y-4">
          <h3 className="font-display font-bold text-[#163E62] text-base">Salud del Inventario</h3>
          <p className="text-xs text-[#416799]">Distribución porcentual por nivel de abastecimiento</p>

          <div className="space-y-3 pt-2">
            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <span className="text-emerald-700">Stock Óptimo (OK)</span>
                <span className="text-emerald-800">{stats.okCount} SKUs</span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
                <div
                  className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                  style={{ width: `${stats.totalSkus ? (stats.okCount / stats.totalSkus) * 100 : 0}%` }}
                ></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <span className="text-amber-700">Stock Bajo (Reorden)</span>
                <span className="text-amber-800">{stats.lowCount} SKUs</span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
                <div
                  className="bg-amber-500 h-full rounded-full transition-all duration-500"
                  style={{ width: `${stats.totalSkus ? (stats.lowCount / stats.totalSkus) * 100 : 0}%` }}
                ></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <span className="text-red-700">Agotados (Crítico)</span>
                <span className="text-red-800">{stats.outCount} SKUs</span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
                <div
                  className="bg-red-500 h-full rounded-full transition-all duration-500"
                  style={{ width: `${stats.totalSkus ? (stats.outCount / stats.totalSkus) * 100 : 0}%` }}
                ></div>
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#F2F1F2] border border-[#BCB9D8]/40 text-xs text-[#163E62] mt-4">
            <span className="font-bold">Recomendación operativa:</span> Se recomienda generar la orden de reposición priorizando los {stats.alertCount} productos en desabasto.
          </div>
        </div>

        {/* Recent Movements */}
        <div className="bg-white rounded-3xl p-6 border border-[#BCB9D8]/50 shadow-card lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display font-bold text-[#163E62] text-base">Últimos Movimientos de Kardex</h3>
              <p className="text-xs text-[#416799]">Operaciones recientes registradas en el sistema</p>
            </div>
            <button
              onClick={() => setCurrentTab('movements')}
              className="text-xs text-[#72A7D6] hover:text-[#163E62] font-bold"
            >
              Ver todos &rarr;
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#BCB9D8]/40 text-[11px] text-[#416799] uppercase">
                  <th className="py-2.5 px-3">Fecha</th>
                  <th className="py-2.5 px-3">SKU</th>
                  <th className="py-2.5 px-3">Producto</th>
                  <th className="py-2.5 px-3 text-center">Tipo</th>
                  <th className="py-2.5 px-3 text-right">Cant.</th>
                  <th className="py-2.5 px-3 text-right">Stock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {recentMovements.map((m) => (
                  <tr key={m.id} className="hover:bg-gray-50/80">
                    <td className="py-2.5 px-3 text-gray-500">{m.fecha}</td>
                    <td className="py-2.5 px-3 font-mono font-bold text-[#163E62]">{m.sku}</td>
                    <td className="py-2.5 px-3 font-medium text-[#163E62]">{m.producto}</td>
                    <td className="py-2.5 px-3 text-center">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          m.tipo === 'ENTRADA'
                            ? 'bg-emerald-100 text-emerald-800'
                            : m.tipo === 'SALIDA'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-purple-100 text-purple-800'
                        }`}
                      >
                        {m.tipo}
                      </span>
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right font-bold ${
                        m.cant > 0 ? 'text-emerald-700' : 'text-red-600'
                      }`}
                    >
                      {m.cant > 0 ? `+${m.cant}` : m.cant}
                    </td>
                    <td className="py-2.5 px-3 text-right font-black text-[#163E62]">{m.stockResultante ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
