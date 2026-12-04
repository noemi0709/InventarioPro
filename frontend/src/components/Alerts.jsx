import React from 'react';
import { useInventory } from '../context/InventoryContext';
import { useAuth } from '../context/AuthContext';
import {
  AlertTriangle,
  ArrowRight,
  TrendingDown,
  ShoppingCart,
  CheckCircle2
} from 'lucide-react';

export default function Alerts({ setCurrentTab }) {
  const { products, addMovement } = useInventory();
  const { can } = useAuth();
  const canMove = can('movimientos:registrar');

  const criticalProducts = products.filter((p) => p.stock <= p.minimo);

  const totalInvestment = criticalProducts.reduce((acc, p) => {
    const sug = Math.max(0, p.minimo * 2 - p.stock);
    return acc + sug * p.costo;
  }, 0);

  const totalUnitsToBuy = criticalProducts.reduce((acc, p) => {
    return acc + Math.max(0, p.minimo * 2 - p.stock);
  }, 0);

  const handleQuickRestock = async (p) => {
    const sug = Math.max(0, p.minimo * 2 - p.stock);
    if (window.confirm(`¿Registrar entrada de reorden por ${sug} unidades para ${p.nombre}?`)) {
      try {
        await addMovement({
          sku: p.sku,
          producto: p.nombre,
          tipo: 'ENTRADA',
          cant: sug,
          motivo: 'Reposición rápida por alerta de desabasto'
        });
      } catch (err) {
        window.alert(err.message);
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
        <div>
          <h1 className="text-2xl lg:text-3xl font-display font-extrabold text-[#163E62]">
            Alertas de Stock y Plan de Reorden
          </h1>
          <p className="text-xs sm:text-sm text-[#416799] mt-0.5">
            Detección preventiva de desabasto y cálculo automático de compras sugeridas
          </p>
        </div>

        {can('reportes:ver') && (
          <button
            onClick={() => setCurrentTab('reports')}
            className="px-4 py-2.5 rounded-xl bg-white border border-[#416799]/30 text-[#163E62] hover:bg-[#F2F1F2] text-xs font-bold flex items-center gap-2 shadow-sm transition-all"
          >
            <span>Exportar Plan de Compra (PDF/Excel)</span>
            <ArrowRight className="w-4 h-4 text-[#72A7D6]" />
          </button>
        )}
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-3xl p-6 border border-amber-200 shadow-card">
          <div className="text-xs font-bold text-amber-700 uppercase tracking-wider">SKUs en Riesgo</div>
          <div className="text-3xl font-display font-black text-amber-600 mt-1.5">{criticalProducts.length}</div>
          <div className="text-[11px] text-gray-500 mt-1">Por debajo o en umbral mínimo</div>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-[#BCB9D8]/50 shadow-card">
          <div className="text-xs font-bold text-[#416799] uppercase tracking-wider">Volumen Sugerido</div>
          <div className="text-3xl font-display font-black text-[#163E62] mt-1.5">{totalUnitsToBuy} uds</div>
          <div className="text-[11px] text-gray-500 mt-1">Para alcanzar stock de seguridad</div>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-[#BCB9D8]/50 shadow-card">
          <div className="text-xs font-bold text-[#416799] uppercase tracking-wider">Presupuesto Estimado</div>
          <div className="text-3xl font-display font-black text-red-700 mt-1.5">
            ${totalInvestment.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} MXN
          </div>
          <div className="text-[11px] text-gray-500 mt-1">Inversión requerida al costo</div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-3xl border border-[#BCB9D8]/50 shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#163E62] text-white">
              <tr className="uppercase text-[11px] tracking-wider font-display">
                <th className="py-3 px-4">SKU</th>
                <th className="py-3 px-4">Producto Crítico</th>
                <th className="py-3 px-4 text-center">Estado</th>
                <th className="py-3 px-4 text-right">Stock Actual</th>
                <th className="py-3 px-4 text-right">Mínimo Exigido</th>
                <th className="py-3 px-4 text-right">Compra Sugerida</th>
                <th className="py-3 px-4 text-right">Costo Unitario</th>
                <th className="py-3 px-4 text-right">Inversión Estimada</th>
                {canMove && <th className="py-3 px-4 text-center">Acción Rápida</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {criticalProducts.length === 0 ? (
                <tr>
                  <td colSpan="9" className="py-12 text-center">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <CheckCircle2 className="w-10 h-10 text-emerald-500" />
                      <div className="font-bold text-[#163E62] text-sm">
                        ¡Excelente! No hay productos en riesgo de desabasto.
                      </div>
                      <div className="text-xs text-gray-400">Todos los SKUs cuentan con existencias óptimas.</div>
                    </div>
                  </td>
                </tr>
              ) : (
                criticalProducts.map((p) => {
                  const sug = Math.max(0, p.minimo * 2 - p.stock);
                  const costEst = sug * p.costo;
                  return (
                    <tr key={p.sku} className="hover:bg-amber-50/40 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-[#163E62]">{p.sku}</td>
                      <td className="py-3 px-4 font-bold text-[#163E62]">{p.nombre}</td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            p.stock === 0
                              ? 'bg-red-50 text-red-800 border-red-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {p.stock === 0 ? 'Agotado' : 'Bajo'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-black text-red-600">{p.stock}</td>
                      <td className="py-3 px-4 text-right text-gray-500 font-medium">{p.minimo}</td>
                      <td className="py-3 px-4 text-right font-black text-[#163E62]">+{sug} uds</td>
                      <td className="py-3 px-4 text-right text-gray-600 font-mono">${p.costo.toFixed(2)}</td>
                      <td className="py-3 px-4 text-right font-black text-red-700 font-mono">
                        ${costEst.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                      </td>
                      {canMove && (
                        <td className="py-3 px-4 text-center">
                          <button
                            onClick={() => handleQuickRestock(p)}
                            className="px-3 py-1.5 rounded-xl bg-[#163E62] hover:bg-[#416799] text-white text-[11px] font-bold shadow-sm transition-all"
                          >
                            Reordenar
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
