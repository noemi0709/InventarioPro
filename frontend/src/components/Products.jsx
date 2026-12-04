import React, { useState } from 'react';
import { useInventory } from '../context/InventoryContext';
import { useAuth } from '../context/AuthContext';
import {
  Search,
  Filter,
  Plus,
  Edit2,
  Trash2,
  AlertCircle,
  CheckCircle,
  Eye,
  X
} from 'lucide-react';

export default function Products() {
  const { products, categories, addProduct, updateProduct, deleteProduct } = useInventory();
  const { can } = useAuth();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todas');
  const [selectedStatus, setSelectedStatus] = useState('Todos');

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [detailProduct, setDetailProduct] = useState(null);

  const [formData, setFormData] = useState({
    sku: '',
    nombre: '',
    categoria: 'Electrónica',
    stock: 0,
    minimo: 10,
    costo: 0,
    desc: ''
  });
  const [errorMsg, setErrorMsg] = useState('');
  const [actionError, setActionError] = useState('');

  // Filtered Products
  const filtered = products.filter((p) => {
    const matchSearch =
      p.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.nombre.toLowerCase().includes(searchTerm.toLowerCase());
    const matchCat = selectedCategory === 'Todas' || p.categoria === selectedCategory;
    const matchStatus = selectedStatus === 'Todos' || p.estado === selectedStatus;
    return matchSearch && matchCat && matchStatus;
  });

  const handleOpenModal = (prod = null) => {
    setErrorMsg('');
    if (prod) {
      setEditingProduct(prod);
      setFormData({
        sku: prod.sku,
        nombre: prod.nombre,
        categoria: prod.categoria,
        stock: prod.stock,
        minimo: prod.minimo,
        costo: prod.costo,
        desc: prod.desc || ''
      });
    } else {
      setEditingProduct(null);
      setFormData({
        sku: '',
        nombre: '',
        categoria: categories[0]?.nombre || 'Electrónica',
        stock: 0,
        minimo: 10,
        costo: 0,
        desc: ''
      });
    }
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      if (editingProduct) {
        await updateProduct(editingProduct.sku, {
          nombre: formData.nombre,
          categoria: formData.categoria,
          minimo: Number(formData.minimo),
          costo: Number(formData.costo),
          desc: formData.desc
        });
      } else {
        await addProduct(formData);
      }
      setModalOpen(false);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleDelete = async (sku) => {
    setActionError('');
    if (window.confirm(`¿Confirmas dar de baja el producto con SKU ${sku}?`)) {
      try {
        await deleteProduct(sku);
      } catch (err) {
        setActionError(err.message);
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Header and Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
        <div>
          <h1 className="text-2xl lg:text-3xl font-display font-extrabold text-[#163E62]">
            Catálogo Maestro de Productos
          </h1>
          <p className="text-xs sm:text-sm text-[#416799] mt-0.5">
            Registro, valuación unitaria y control de existencias físicas
          </p>
        </div>

        {can('productos:crear') && (
          <button
            onClick={() => handleOpenModal()}
            className="px-4 py-2.5 rounded-xl bg-[#163E62] hover:bg-[#416799] text-white text-xs font-bold flex items-center gap-2 shadow-sm transition-all"
          >
            <Plus className="w-4 h-4 text-[#72A7D6]" />
            <span>Nuevo Producto</span>
          </button>
        )}
      </div>

      {actionError && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Filters Card */}
      <div className="bg-white rounded-3xl p-5 border border-[#BCB9D8]/50 shadow-card flex flex-col md:flex-row gap-4 items-center justify-between">
        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Buscar por SKU o descripción..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-gray-50 border border-gray-200 text-xs text-[#163E62] focus:outline-none focus:ring-2 focus:ring-[#72A7D6]"
          />
        </div>

        {/* Dropdowns */}
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="flex items-center gap-2 text-xs">
            <span className="text-gray-500 font-medium">Categoría:</span>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-gray-50 border border-gray-200 text-xs text-[#163E62] font-semibold focus:outline-none focus:ring-2 focus:ring-[#72A7D6]"
            >
              <option value="Todas">Todas las Categorías</option>
              {categories.map((c) => (
                <option key={c.id} value={c.nombre}>
                  {c.nombre}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-gray-500 font-medium">Estado:</span>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-gray-50 border border-gray-200 text-xs text-[#163E62] font-semibold focus:outline-none focus:ring-2 focus:ring-[#72A7D6]"
            >
              <option value="Todos">Todos</option>
              <option value="OK">OK (Óptimo)</option>
              <option value="Bajo">Bajo (Reorden)</option>
              <option value="Agotado">Agotado (Crítico)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-3xl border border-[#BCB9D8]/50 shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#163E62] text-white">
              <tr className="uppercase text-[11px] tracking-wider font-display">
                <th className="py-3 px-4">SKU</th>
                <th className="py-3 px-4">Descripción del Producto</th>
                <th className="py-3 px-4">Categoría</th>
                <th className="py-3 px-4 text-right">Stock Físico</th>
                <th className="py-3 px-4 text-right">Mínimo</th>
                <th className="py-3 px-4 text-center">Estado</th>
                <th className="py-3 px-4 text-right">Costo Unit.</th>
                <th className="py-3 px-4 text-right">Valor Total</th>
                <th className="py-3 px-4 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="9" className="py-8 text-center text-gray-500">
                    No se encontraron productos coincidentes con los filtros.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => {
                  const val = p.stock * p.costo;
                  return (
                    <tr key={p.sku} className="hover:bg-[#F2F1F2]/60 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-[#163E62]">{p.sku}</td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-[#163E62]">{p.nombre}</div>
                        {p.desc && <div className="text-[11px] text-gray-400 truncate max-w-xs">{p.desc}</div>}
                      </td>
                      <td className="py-3 px-4 text-[#416799] font-medium">{p.categoria}</td>
                      <td className={`py-3 px-4 text-right font-black ${p.stock <= p.minimo ? 'text-amber-600' : 'text-[#163E62]'}`}>
                        {p.stock}
                      </td>
                      <td className="py-3 px-4 text-right text-gray-400 font-medium">{p.minimo}</td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            p.estado === 'OK'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : p.estado === 'Bajo'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-red-50 text-red-800 border-red-200'
                          }`}
                        >
                          {p.estado}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right text-gray-600 font-mono">
                        ${p.costo.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-[#163E62] font-mono">
                        ${val.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => setDetailProduct(p)}
                            title="Ver Detalle"
                            className="p-1.5 rounded-lg text-gray-500 hover:text-[#163E62] hover:bg-gray-100"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {can('productos:editar') && (
                            <button
                              onClick={() => handleOpenModal(p)}
                              title="Editar"
                              className="p-1.5 rounded-lg text-gray-500 hover:text-blue-600 hover:bg-blue-50"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                          )}
                          {can('productos:eliminar') && (
                            <button
                              onClick={() => handleDelete(p.sku)}
                              title="Dar de baja"
                              className="p-1.5 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Alta / Edición */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-gray-200">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <h3 className="font-display font-bold text-lg text-[#163E62]">
                {editingProduct ? 'Editar Producto' : 'Nuevo Producto (Alta de SKU)'}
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

            <form onSubmit={handleSave} className="py-4 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">SKU</label>
                  <input
                    type="text"
                    required
                    disabled={!!editingProduct}
                    value={formData.sku}
                    onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                    placeholder="Eje: ELE-0012"
                    className="w-full px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-[#72A7D6]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Categoría</label>
                  <select
                    value={formData.categoria}
                    onChange={(e) => setFormData({ ...formData, categoria: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#72A7D6]"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.nombre}>
                        {c.nombre}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Nombre o Descripción</label>
                <input
                  type="text"
                  required
                  value={formData.nombre}
                  onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                  placeholder="Eje: Arroz blanco extra 1 kg"
                  className="w-full px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#72A7D6]"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Stock Físico</label>
                  <input
                    type="number"
                    min="0"
                    required
                    disabled={!!editingProduct}
                    value={formData.stock}
                    onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-xs font-bold text-right focus:outline-none focus:ring-2 focus:ring-[#72A7D6] disabled:opacity-60"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Stock Mínimo</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={formData.minimo}
                    onChange={(e) => setFormData({ ...formData, minimo: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-xs font-bold text-right focus:outline-none focus:ring-2 focus:ring-[#72A7D6]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Costo Unit. ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={formData.costo}
                    onChange={(e) => setFormData({ ...formData, costo: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-xs font-bold text-right focus:outline-none focus:ring-2 focus:ring-[#72A7D6]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Notas / Especificaciones</label>
                <textarea
                  rows="2"
                  value={formData.desc}
                  onChange={(e) => setFormData({ ...formData, desc: e.target.value })}
                  placeholder="Ubicación en estantería, lote o proveedor..."
                  className="w-full px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#72A7D6]"
                ></textarea>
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
                  className="px-5 py-2 rounded-xl bg-[#163E62] hover:bg-[#416799] text-white text-xs font-bold shadow-sm"
                >
                  {editingProduct ? 'Actualizar Producto' : 'Guardar Producto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Detalle */}
      {detailProduct && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-gray-200">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-[#163E62] text-white">
                {detailProduct.sku}
              </span>
              <button
                onClick={() => setDetailProduct(null)}
                className="w-7 h-7 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 flex items-center justify-center text-xs"
              >
                ✕
              </button>
            </div>

            <div className="py-4 space-y-3 text-xs">
              <div>
                <div className="text-gray-400 uppercase text-[10px] font-bold">Descripción</div>
                <div className="text-base font-bold text-[#163E62]">{detailProduct.nombre}</div>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div>
                  <div className="text-gray-400 uppercase text-[10px] font-bold">Categoría</div>
                  <div className="font-semibold text-gray-700">{detailProduct.categoria}</div>
                </div>
                <div>
                  <div className="text-gray-400 uppercase text-[10px] font-bold">Estado</div>
                  <div className="font-bold text-[#163E62]">{detailProduct.estado}</div>
                </div>
                <div>
                  <div className="text-gray-400 uppercase text-[10px] font-bold">Stock Físico</div>
                  <div className="text-lg font-black text-[#163E62]">{detailProduct.stock} uds</div>
                </div>
                <div>
                  <div className="text-gray-400 uppercase text-[10px] font-bold">Mínimo Exigido</div>
                  <div className="text-lg font-bold text-gray-600">{detailProduct.minimo} uds</div>
                </div>
                <div>
                  <div className="text-gray-400 uppercase text-[10px] font-bold">Costo Unitario</div>
                  <div className="font-bold text-[#416799]">${detailProduct.costo.toFixed(2)}</div>
                </div>
                <div>
                  <div className="text-gray-400 uppercase text-[10px] font-bold">Valuación Total</div>
                  <div className="font-black text-emerald-800">
                    ${(detailProduct.stock * detailProduct.costo).toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                  </div>
                </div>
              </div>
              {detailProduct.desc && (
                <div className="pt-2">
                  <div className="text-gray-400 uppercase text-[10px] font-bold">Detalles / Notas</div>
                  <div className="text-gray-600 bg-gray-50 p-2.5 rounded-xl border border-gray-100">
                    {detailProduct.desc}
                  </div>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-gray-100 flex justify-end">
              <button
                onClick={() => setDetailProduct(null)}
                className="px-4 py-2 rounded-xl bg-[#163E62] text-white text-xs font-bold"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
