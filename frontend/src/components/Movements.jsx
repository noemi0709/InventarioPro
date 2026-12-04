import React, { useState } from 'react';
import { useInventory } from '../context/InventoryContext';
import { useAuth } from '../context/AuthContext';
import {
  ArrowLeftRight,
  Plus,
  ArrowUpCircle,
  ArrowDownCircle,
  Sliders,
  AlertCircle
} from 'lucide-react';

export default function Movements() {
  const { movements, products, addMovement } = useInventory();
  const { can } = useAuth();

  const [filterType, setFilterType] = useState('TODOS');
  const [modalOpen, setModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    sku: products[0]?.sku || '',
    tipo: 'ENTRADA',
    cant: 1,
    motivo: ''
  });
  const [errorMsg, setErrorMsg] = useState('');

  const selectedSku = formData.sku || products[0]?.sku || '';
  const selectedProd = products.find((p) => p.sku === selectedSku);

  const filteredMovements = movements.filter((m) => {
    if (filterType === 'TODOS') return true;
    return m.tipo === filterType;
  });

  const handleOpenModal = () => {
    setErrorMsg('');
    setFormData({
      sku: products[0]?.sku || '',
      tipo: 'ENTRADA',
      cant: 1,
      motivo: ''
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      await addMovement({ ...formData, sku: selectedSku });
      setModalOpen(false);
      setFormData({
        sku: products[0]?.sku || '',
        tipo: 'ENTRADA',
        cant: 1,
        motivo: ''
      });
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  // Preview resulting stock
  let previewStock = selectedProd ? selectedProd.stock : 0;
  const qty = Number(formData.cant) || 0;
  if (formData.tipo === 'ENTRADA') previewStock += qty;
  else if (formData.tipo === 'SALIDA') previewStock -= qty;
  else if (formData.tipo === 'AJUSTE') previewStock = qty;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
        <div>
          <h1 className="text-2xl lg:text-3xl font-display font-extrabold text-[#163E62]">
            Kardex y Registro de Movimientos
          </h1>
          <p className="text-xs sm:text-sm text-[#416799] mt-0.5">
            Bitácora cronológica inmutable de entradas, salidas y ajustes de inventario
          </p>
        </div>

        {can('movimientos:registrar') && (
          <button
            onClick={handleOpenModal}
            className="px-4 py-2.5 rounded-xl bg-[#163E62] hover:bg-[#416799] text-white text-xs font-bold flex items-center gap-2 shadow-sm transition-all"
          >
            <Plus className="w-4 h-4 text-[#72A7D6]" />
            <span>Registrar Movimiento</span>
          </button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 bg-white p-2 rounded-2xl border border-[#BCB9D8]/50 shadow-sm w-fit">
        {['TODOS', 'ENTRADA', 'SALIDA', 'AJUSTE'].map((t) => (
          <button
            key={t}
            onClick={() => setFilterType(t)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              filterType === t
                ? 'bg-[#163E62] text-white shadow-sm'
                : 'text-[#416799] hover:bg-gray-100'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white rounded-3xl border border-[#BCB9D8]/50 shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#163E62] text-white">
              <tr className="uppercase text-[11px] tracking-wider font-display">
                <th className="py-3 px-4">Fecha y Hora</th>
                <th className="py-3 px-4">SKU</th>
                <th className="py-3 px-4">Producto</th>
                <th className="py-3 px-4 text-center">Tipo</th>
                <th className="py-3 px-4 text-right">Cantidad</th>
                <th className="py-3 px-4 text-right">Stock Resultante</th>
                <th className="py-3 px-4">Operador Responsable</th>
                <th className="py-3 px-4">Motivo / Justificación</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredMovements.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-8 text-center text-gray-500">
                    No hay movimientos registrados para este filtro.
                  </td>
                </tr>
              ) : (
                filteredMovements.map((m) => (
                  <tr key={m.id} className="hover:bg-[#F2F1F2]/60 transition-colors">
                    <td className="py-3 px-4 text-gray-500 font-medium">{m.fecha}</td>
                    <td className="py-3 px-4 font-mono font-bold text-[#163E62]">{m.sku}</td>
                    <td className="py-3 px-4 font-bold text-[#163E62]">{m.producto}</td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          m.tipo === 'ENTRADA'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : m.tipo === 'SALIDA'
                            ? 'bg-blue-50 text-blue-800 border-blue-200'
                            : 'bg-purple-50 text-purple-800 border-purple-200'
                        }`}
                      >
                        {m.tipo}
                      </span>
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-black ${
                        m.cant > 0 ? 'text-emerald-700' : 'text-red-600'
                      }`}
                    >
                      {m.cant > 0 ? `+${m.cant}` : m.cant}
                    </td>
                    <td className="py-3 px-4 text-right font-black text-[#163E62]">{m.stockResultante ?? '—'}</td>
                    <td className="py-3 px-4 text-[#416799] font-medium">{m.usuario}</td>
                    <td className="py-3 px-4 text-gray-600 max-w-xs truncate">{m.motivo}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Nuevo Movimiento */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-gray-200">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="font-display font-bold text-lg text-[#163E62]">
                Registrar Operación de Almacén
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 flex items-center justify-center text-sm"
              >
                ✕
              </button>
            </div>

            {errorMsg && (
              <div className="my-3 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="py-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Producto</label>
                <select
                  value={selectedSku}
                  onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#72A7D6]"
                >
                  {products.map((p) => (
                    <option key={p.sku} value={p.sku}>
                      [{p.sku}] {p.nombre} (Stock actual: {p.stock})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Tipo de Operación</label>
                  <select
                    value={formData.tipo}
                    onChange={(e) => setFormData({ ...formData, tipo: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#72A7D6]"
                  >
                    <option value="ENTRADA">ENTRADA (+)</option>
                    <option value="SALIDA">SALIDA (-)</option>
                    {can('movimientos:ajuste') && (
                      <option value="AJUSTE">AJUSTE FÍSICO (=)</option>
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    {formData.tipo === 'AJUSTE' ? 'Nuevo Conteo Físico' : 'Cantidad'}
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={formData.cant}
                    onChange={(e) => setFormData({ ...formData, cant: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-xs font-bold text-right focus:outline-none focus:ring-2 focus:ring-[#72A7D6]"
                  />
                </div>
              </div>

              {/* Real-time simulation chip */}
              <div className="p-3 rounded-2xl bg-gray-50 border border-gray-200 flex items-center justify-between text-xs">
                <div>
                  <span className="text-gray-500">Stock Actual: </span>
                  <span className="font-bold text-gray-800">{selectedProd?.stock || 0}</span>
                </div>
                <div className="text-right">
                  <span className="text-gray-500">Stock Resultante: </span>
                  <span
                    className={`font-black ${
                      previewStock < 0 ? 'text-red-600' : 'text-emerald-700'
                    }`}
                  >
                    {previewStock}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Motivo / Justificación</label>
                <input
                  type="text"
                  required
                  placeholder="Eje: Compra a proveedor, venta ticket #551, merma..."
                  value={formData.motivo}
                  onChange={(e) => setFormData({ ...formData, motivo: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#72A7D6]"
                />
              </div>

              <div className="pt-4 border-t border-gray-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={previewStock < 0}
                  className={`px-5 py-2 rounded-xl bg-[#163E62] hover:bg-[#416799] text-white text-xs font-bold shadow-sm ${
                    previewStock < 0 ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
                >
                  Confirmar Movimiento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
