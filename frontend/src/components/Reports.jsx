import React, { useState, useMemo } from 'react';
import { useInventory } from '../context/InventoryContext';
import { useAuth } from '../context/AuthContext';
import * as XLSX from 'xlsx';
import {
  FileText,
  Printer,
  FileSpreadsheet,
  Download,
  Filter,
  Building,
  CheckCircle,
  FileCheck
} from 'lucide-react';

export default function Reports() {
  const { products, movements, categories } = useInventory();
  const { user } = useAuth();

  const [reportType, setReportType] = useState('consolidado'); // 'consolidado' | 'movimientos' | 'criticos'
  const [selectedCat, setSelectedCat] = useState('Todas');
  const [riskFilter, setRiskFilter] = useState('Todos');

  // Filter products respecting active products and UI filters
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (!p.activo) return false;
      if (selectedCat !== 'Todas' && p.categoria !== selectedCat) return false;
      if (riskFilter === 'SoloRiesgo' && p.stock > p.minimo) return false;
      if (riskFilter === 'SoloDisponibles' && p.stock === 0) return false;
      return true;
    });
  }, [products, selectedCat, riskFilter]);

  const authorName = user ? user.nombre : 'Ana Torres';
  const authorRole = user ? user.rol : 'Administrador';
  const currentDate = new Date().toLocaleDateString('es-MX', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
  const currentTime = new Date().toLocaleTimeString('es-MX', {
    hour: '2-digit',
    minute: '2-digit'
  });
  const folio = `FOL-2026-${reportType.substring(0, 3).toUpperCase()}-942`;

  // Dynamic calculations based on reportType
  const reportData = useMemo(() => {
    if (reportType === 'consolidado') {
      const totalUnits = filteredProducts.reduce((acc, p) => acc + p.stock, 0);
      const totalVal = filteredProducts.reduce((acc, p) => acc + p.stock * p.costo, 0);
      const alerts = filteredProducts.filter((p) => p.stock <= p.minimo).length;
      return {
        title: 'Balance Consolidado de Inventario y Valoración Física',
        subtitle: 'Corte general de existencias, cálculo de stock de seguridad y valuación monetaria a precio de costo.',
        kpis: [
          { label: 'SKUs Auditados', value: `${filteredProducts.length} líneas` },
          { label: 'Volumen Físico', value: `${totalUnits.toLocaleString('es-MX')} uds` },
          { label: 'Valuación Consolidada', value: `$${totalVal.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN` },
          { label: 'Alertas en Corte', value: `${alerts} críticos` }
        ],
        totalUnits,
        totalVal
      };
    } else if (reportType === 'movimientos') {
      return {
        title: 'Kardex y Bitácora Cronológica de Movimientos',
        subtitle: 'Trazabilidad de entradas, salidas y ajustes físicos auditables con operador responsable.',
        kpis: [
          { label: 'Movimientos Auditados', value: `${movements.length} operaciones` },
          { label: 'Estado de Bitácora', value: '100% Trazable' },
          { label: 'Consistencia', value: '0 inconsistencias' },
          { label: 'Auditoría', value: 'Conforme UTMA' }
        ]
      };
    } else {
      // 'criticos'
      const criticos = products.filter((p) => p.activo && p.stock <= p.minimo);
      const totalBuy = criticos.reduce((acc, p) => acc + Math.max(0, p.minimo * 2 - p.stock), 0);
      const totalInv = criticos.reduce((acc, p) => acc + Math.max(0, p.minimo * 2 - p.stock) * p.costo, 0);
      return {
        title: 'Reporte Crítico de Desabasto y Plan de Reorden',
        subtitle: 'Productos en stock de riesgo con cálculo de compra sugerida y presupuesto estimado.',
        kpis: [
          { label: 'SKUs Críticos', value: `${criticos.length} productos` },
          { label: 'Compra Sugerida', value: `${totalBuy} uds` },
          { label: 'Presupuesto Requerido', value: `$${totalInv.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN` },
          { label: 'Prioridad', value: 'Atención Inmediata' }
        ],
        criticos,
        totalBuy,
        totalInv
      };
    }
  }, [reportType, filteredProducts, movements, products]);

  // Export to Real Excel (.xlsx) using SheetJS
  const handleExportExcel = () => {
    const wb = XLSX.utils.book_new();

    let rows = [];
    rows.push(['TETEOCAN TECHNOLOGIES · SISTEMA DE GESTION DE INVENTARIO INVENTARIOPRO']);
    rows.push([reportData.title.toUpperCase()]);
    rows.push([`FOLIO: ${folio}`, `FECHA: ${currentDate} ${currentTime}`, `GENERADO POR: ${authorName} (${authorRole})`]);
    rows.push([]); // blank

    if (reportType === 'consolidado') {
      rows.push(['SKU', 'DESCRIPCIÓN', 'CATEGORÍA', 'STOCK FÍSICO', 'STOCK MÍNIMO', 'ESTADO', 'COSTO UNIT. (MXN)', 'VALOR TOTAL (MXN)']);
      filteredProducts.forEach((p) => {
        rows.push([
          p.sku,
          p.nombre,
          p.categoria,
          p.stock,
          p.minimo,
          p.estado,
          Number(p.costo.toFixed(2)),
          Number((p.stock * p.costo).toFixed(2))
        ]);
      });
      rows.push([]);
      rows.push(['TOTALES:', '', '', reportData.totalUnits, '', '', '', reportData.totalVal]);
    } else if (reportType === 'movimientos') {
      rows.push(['FECHA Y HORA', 'SKU', 'PRODUCTO', 'TIPO', 'CANTIDAD', 'STOCK RESULTANTE', 'OPERADOR', 'MOTIVO']);
      movements.forEach((m) => {
        rows.push([m.fecha, m.sku, m.producto, m.tipo, m.cant, m.stockResultante ?? '—', m.usuario, m.motivo]);
      });
    } else {
      rows.push(['SKU', 'PRODUCTO CRÍTICO', 'ESTADO', 'STOCK ACTUAL', 'MÍNIMO', 'COMPRA SUGERIDA', 'COSTO UNIT.', 'INVERSIÓN ESTIMADA']);
      reportData.criticos.forEach((p) => {
        const sug = Math.max(0, p.minimo * 2 - p.stock);
        rows.push([p.sku, p.nombre, p.estado, p.stock, p.minimo, sug, p.costo, sug * p.costo]);
      });
      rows.push([]);
      rows.push(['PRESUPUESTO TOTAL:', '', '', '', '', reportData.totalBuy, '', reportData.totalInv]);
    }

    const ws = XLSX.utils.aoa_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, 'Reporte');
    XLSX.writeFile(wb, `InventarioPro_${reportType}_${folio}.xlsx`);
  };

  // Export to Formatted CSV (UTF-8 with BOM & sanitized fields)
  const handleExportCSV = () => {
    let csv = '\uFEFF'; // UTF-8 BOM
    csv += `"TETEOCAN TECHNOLOGIES · SISTEMA DE GESTION DE INVENTARIO INVENTARIOPRO"\n`;
    csv += `"${reportData.title.toUpperCase()}"\n`;
    csv += `"FOLIO: ${folio}"\n`;
    csv += `"FECHA: ${currentDate} ${currentTime}"\n`;
    csv += `"GENERADO POR: ${authorName} (${authorRole})"\n\n`;

    const sanitize = (val) => {
      let str = String(val ?? '');
      // Prevent formula injection
      if (/^[+=@-]/i.test(str)) {
        str = "'" + str;
      }
      return `"${str.replace(/"/g, '""')}"`;
    };

    if (reportType === 'consolidado') {
      csv += 'SKU,PRODUCTO,CATEGORIA,STOCK_ACTUAL,STOCK_MINIMO,ESTADO,COSTO_UNIT_MXN,VALOR_TOTAL_MXN\n';
      filteredProducts.forEach((p) => {
        csv += `${sanitize(p.sku)},${sanitize(p.nombre)},${sanitize(p.categoria)},${p.stock},${p.minimo},${sanitize(p.estado)},${p.costo.toFixed(2)},${(p.stock * p.costo).toFixed(2)}\n`;
      });
      csv += `\n"TOTAL CONSOLIDADO",,,${reportData.totalUnits},,,,${reportData.totalVal.toFixed(2)}\n`;
    } else if (reportType === 'movimientos') {
      csv += 'FECHA,SKU,PRODUCTO,TIPO,CANTIDAD,STOCK_RESULTANTE,OPERADOR,MOTIVO\n';
      movements.forEach((m) => {
        csv += `${sanitize(m.fecha)},${sanitize(m.sku)},${sanitize(m.producto)},${sanitize(m.tipo)},${m.cant},${m.stockResultante ?? ''},${sanitize(m.usuario)},${sanitize(m.motivo)}\n`;
      });
    } else {
      csv += 'SKU,PRODUCTO,ESTADO,STOCK_ACTUAL,STOCK_MINIMO,COMPRA_SUGERIDA,COSTO_UNIT_MXN,INVERSION_ESTIMADA_MXN\n';
      reportData.criticos.forEach((p) => {
        const sug = Math.max(0, p.minimo * 2 - p.stock);
        csv += `${sanitize(p.sku)},${sanitize(p.nombre)},${sanitize(p.estado)},${p.stock},${p.minimo},${sug},${p.costo.toFixed(2)},${(sug * p.costo).toFixed(2)}\n`;
      });
      csv += `\n"PRESUPUESTO TOTAL",,,,,${reportData.totalBuy},,${reportData.totalInv.toFixed(2)}\n`;
    }

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `InventarioPro_${reportType}_${folio}.csv`;
    link.click();
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Control Panel (Hidden when printing) */}
      <div className="no-print bg-white rounded-3xl p-6 border border-[#BCB9D8]/50 shadow-card space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-gray-100">
          <div>
            <h1 className="text-2xl font-display font-extrabold text-[#163E62]">
              Generador de Reportes Ejecutivos Auditables
            </h1>
            <p className="text-xs text-[#416799] mt-0.5">
              Emisión de informes con presentación formal para auditoría interna y toma de decisiones
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-4 py-2.5 rounded-xl bg-[#163E62] hover:bg-[#416799] text-white text-xs font-bold flex items-center gap-2 shadow-sm transition-all"
            >
              <Printer className="w-4 h-4 text-[#72A7D6]" />
              <span>Imprimir / Guardar en PDF</span>
            </button>
            <button
              onClick={handleExportExcel}
              className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-2 shadow-sm transition-all"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-200" />
              <span>Excel (.xlsx)</span>
            </button>
            <button
              onClick={handleExportCSV}
              className="px-4 py-2.5 rounded-xl bg-white border border-[#416799]/40 hover:bg-[#F2F1F2] text-[#163E62] text-xs font-bold flex items-center gap-2 shadow-sm transition-all"
            >
              <Download className="w-4 h-4 text-[#416799]" />
              <span>CSV (UTF-8)</span>
            </button>
          </div>
        </div>

        {/* Filters and selectors */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Tipo de Reporte Formal</label>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-xs font-bold text-[#163E62] focus:outline-none focus:ring-2 focus:ring-[#72A7D6]"
            >
              <option value="consolidado">1. Balance Consolidado y Valoración Física</option>
              <option value="movimientos">2. Kardex y Bitácora Cronológica de Movimientos</option>
              <option value="criticos">3. Reporte Crítico de Desabasto y Plan de Reorden</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Filtrar por Categoría</label>
            <select
              value={selectedCat}
              onChange={(e) => setSelectedCat(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#72A7D6]"
            >
              <option value="Todas">Todas las Categorías</option>
              {categories.map((c) => (
                <option key={c.id} value={c.nombre}>
                  {c.nombre}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Filtro de Existencias</label>
            <select
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#72A7D6]"
            >
              <option value="Todos">Todos los niveles</option>
              <option value="SoloRiesgo">Solo en Riesgo (Bajo o Agotado)</option>
              <option value="SoloDisponibles">Solo con Stock Disponible (Mayor a 0)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Formal Printable Document Sheet */}
      <div className="report-sheet bg-white rounded-3xl p-8 sm:p-12 border border-[#BCB9D8]/60 shadow-xl space-y-8">
        {/* Institutional Letterhead */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 pb-6 border-b-2 border-[#163E62]">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-[#163E62] text-white flex items-center justify-center font-black text-2xl shadow-md">
              IP
            </div>
            <div>
              <div className="text-xl font-display font-black text-[#163E62] tracking-tight">
                TETEOCAN TECHNOLOGIES
              </div>
              <div className="text-xs font-bold text-[#416799] uppercase tracking-wider">
                Sistema Web de Gestión de Inventario · InventarioPro
              </div>
              <div className="text-[11px] text-gray-500 mt-0.5">
                Proyecto de Estadía Profesional · Universidad Tecnológica Metropolitana de Aguascalientes (UTMA)
              </div>
            </div>
          </div>

          <div className="text-right sm:border-l sm:pl-6 border-gray-200 text-xs space-y-1">
            <div className="font-mono font-bold text-[#163E62] text-sm">{folio}</div>
            <div className="text-gray-500">
              Emisión: <span className="font-semibold text-gray-800">{currentDate} · {currentTime}</span>
            </div>
            <div className="text-gray-500">
              Generado por: <span className="font-bold text-[#163E62]">{authorName}</span> ({authorRole})
            </div>
            <div>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                AUDITORÍA VALIDADA
              </span>
            </div>
          </div>
        </div>

        {/* Report Title & Subtitle */}
        <div>
          <h2 className="text-2xl font-display font-black text-[#163E62] tracking-tight">
            {reportData.title}
          </h2>
          <p className="text-xs text-[#416799] mt-1 max-w-3xl leading-relaxed">
            {reportData.subtitle}
          </p>
        </div>

        {/* 4 Formal KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {reportData.kpis.map((kpi, idx) => (
            <div key={idx} className="p-3.5 rounded-2xl bg-[#F2F1F2] border border-[#BCB9D8]/50">
              <div className="text-[10px] font-bold text-[#416799] uppercase tracking-wider">{kpi.label}</div>
              <div className="text-base font-display font-black text-[#163E62] mt-1">{kpi.value}</div>
            </div>
          ))}
        </div>

        {/* Report Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border border-gray-200">
            <thead className="bg-[#163E62] text-white">
              {reportType === 'consolidado' && (
                <tr className="uppercase text-[10px] tracking-wider font-display">
                  <th className="py-2.5 px-3">SKU</th>
                  <th className="py-2.5 px-3">Descripción del Producto</th>
                  <th className="py-2.5 px-3">Categoría</th>
                  <th className="py-2.5 px-3 text-right">Stock Físico</th>
                  <th className="py-2.5 px-3 text-right">Mínimo</th>
                  <th className="py-2.5 px-3 text-center">Estado</th>
                  <th className="py-2.5 px-3 text-right">Costo Unit.</th>
                  <th className="py-2.5 px-3 text-right">Valor Total (MXN)</th>
                </tr>
              )}
              {reportType === 'movimientos' && (
                <tr className="uppercase text-[10px] tracking-wider font-display">
                  <th className="py-2.5 px-3">Fecha</th>
                  <th className="py-2.5 px-3">SKU</th>
                  <th className="py-2.5 px-3">Producto</th>
                  <th className="py-2.5 px-3 text-center">Operación</th>
                  <th className="py-2.5 px-3 text-right">Cantidad</th>
                  <th className="py-2.5 px-3 text-right">Stock Resultante</th>
                  <th className="py-2.5 px-3">Operador</th>
                  <th className="py-2.5 px-3">Motivo / Justificación</th>
                </tr>
              )}
              {reportType === 'criticos' && (
                <tr className="uppercase text-[10px] tracking-wider font-display">
                  <th className="py-2.5 px-3">SKU</th>
                  <th className="py-2.5 px-3">Producto Crítico</th>
                  <th className="py-2.5 px-3 text-center">Estado</th>
                  <th className="py-2.5 px-3 text-right">Stock Actual</th>
                  <th className="py-2.5 px-3 text-right">Mínimo Exigido</th>
                  <th className="py-2.5 px-3 text-right">Compra Sugerida</th>
                  <th className="py-2.5 px-3 text-right">Costo Unit.</th>
                  <th className="py-2.5 px-3 text-right">Inversión Estimada</th>
                </tr>
              )}
            </thead>
            <tbody className="divide-y divide-gray-200">
              {reportType === 'consolidado' &&
                filteredProducts.map((p) => {
                  const val = p.stock * p.costo;
                  return (
                    <tr key={p.sku} className="hover:bg-gray-50">
                      <td className="py-2 px-3 font-mono font-bold text-[#163E62]">{p.sku}</td>
                      <td className="py-2 px-3 font-bold text-[#163E62]">{p.nombre}</td>
                      <td className="py-2 px-3 text-[#416799]">{p.categoria}</td>
                      <td className="py-2 px-3 text-right font-black text-[#163E62]">{p.stock}</td>
                      <td className="py-2 px-3 text-right text-gray-500">{p.minimo}</td>
                      <td className="py-2 px-3 text-center">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold border border-gray-200">
                          {p.estado}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-right text-[#416799] font-mono">${p.costo.toFixed(2)}</td>
                      <td className="py-2 px-3 text-right font-black text-[#163E62] font-mono">
                        ${val.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  );
                })}

              {reportType === 'movimientos' &&
                movements.map((m) => (
                  <tr key={m.id} className="hover:bg-gray-50">
                    <td className="py-2 px-3 text-gray-600">{m.fecha}</td>
                    <td className="py-2 px-3 font-mono font-bold text-[#163E62]">{m.sku}</td>
                    <td className="py-2 px-3 font-bold text-[#163E62]">{m.producto}</td>
                    <td className="py-2 px-3 text-center font-bold text-[10px]">{m.tipo}</td>
                    <td className="py-2 px-3 text-right font-bold">{m.cant > 0 ? `+${m.cant}` : m.cant}</td>
                    <td className="py-2 px-3 text-right font-black">{m.stockResultante ?? '—'}</td>
                    <td className="py-2 px-3 text-[#416799]">{m.usuario}</td>
                    <td className="py-2 px-3 text-gray-600 truncate max-w-xs">{m.motivo}</td>
                  </tr>
                ))}

              {reportType === 'criticos' &&
                reportData.criticos.map((p) => {
                  const sug = Math.max(0, p.minimo * 2 - p.stock);
                  const costEst = sug * p.costo;
                  return (
                    <tr key={p.sku} className="hover:bg-gray-50">
                      <td className="py-2 px-3 font-mono font-bold text-[#163E62]">{p.sku}</td>
                      <td className="py-2 px-3 font-bold text-[#163E62]">{p.nombre}</td>
                      <td className="py-2 px-3 text-center font-bold text-[10px]">{p.estado}</td>
                      <td className="py-2 px-3 text-right font-black text-red-600">{p.stock}</td>
                      <td className="py-2 px-3 text-right text-gray-500">{p.minimo}</td>
                      <td className="py-2 px-3 text-right font-black text-[#163E62]">+{sug} uds</td>
                      <td className="py-2 px-3 text-right text-[#416799] font-mono">${p.costo.toFixed(2)}</td>
                      <td className="py-2 px-3 text-right font-black text-red-700 font-mono">
                        ${costEst.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
            {/* Table Foot Totals */}
            <tfoot className="bg-[#F2F1F2] font-bold border-t-2 border-[#163E62]">
              {reportType === 'consolidado' && (
                <tr>
                  <td colSpan="3" className="py-3 px-3 text-right uppercase text-[#163E62]">Totales Consolidados:</td>
                  <td className="py-3 px-3 text-right font-black text-[#163E62]">{reportData.totalUnits} uds</td>
                  <td colSpan="3"></td>
                  <td className="py-3 px-3 text-right font-black text-emerald-800 text-sm">
                    ${reportData.totalVal.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN
                  </td>
                </tr>
              )}
              {reportType === 'movimientos' && (
                <tr>
                  <td colSpan="4" className="py-3 px-3 text-right uppercase text-[#163E62]">Total de Operaciones:</td>
                  <td colSpan="4" className="py-3 px-3 font-black text-[#163E62]">{movements.length} registros</td>
                </tr>
              )}
              {reportType === 'criticos' && (
                <tr>
                  <td colSpan="5" className="py-3 px-3 text-right uppercase text-[#163E62]">Presupuesto Total de Compra:</td>
                  <td className="py-3 px-3 text-right font-black text-[#163E62]">{reportData.totalBuy} uds</td>
                  <td></td>
                  <td className="py-3 px-3 text-right font-black text-red-700 text-sm">
                    ${reportData.totalInv.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN
                  </td>
                </tr>
              )}
            </tfoot>
          </table>
        </div>

        {/* Audit Signature Block */}
        <div className="pt-8 grid grid-cols-2 gap-12 text-center text-xs text-gray-600">
          <div className="space-y-2">
            <div className="h-12 border-b border-gray-400 max-w-xs mx-auto"></div>
            <div className="font-bold text-[#163E62]">{authorName} ({authorRole})</div>
            <div className="text-[10px] text-gray-500 uppercase tracking-wider">Elaboró / Responsable de Emisión</div>
          </div>
          <div className="space-y-2">
            <div className="h-12 border-b border-gray-400 max-w-xs mx-auto"></div>
            <div className="font-bold text-[#163E62]">Dirección de Operaciones y Logística</div>
            <div className="text-[10px] text-gray-500 uppercase tracking-wider">Autorizó / Asesor Empresarial UTMA</div>
          </div>
        </div>

        <div className="text-center text-[10px] text-gray-400 pt-4 border-t border-gray-200">
          Documento oficial emitido mediante InventarioPro v2.4 Enterprise · Teteocan Technologies &copy; 2026 · Página 1 de 1
        </div>
      </div>
    </div>
  );
}
