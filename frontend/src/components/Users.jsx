import React from 'react';
import { useAuth, TEST_USERS } from '../context/AuthContext';
import { Users as UsersIcon, ShieldCheck, Key, Lock, Check } from 'lucide-react';

export default function Users() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <div className="pb-2">
        <h1 className="text-2xl lg:text-3xl font-display font-extrabold text-[#163E62]">
          Control de Acceso y Usuarios (RBAC)
        </h1>
        <p className="text-xs sm:text-sm text-[#416799] mt-0.5">
          Gestión de identidades, perfiles autorizados y políticas de seguridad
        </p>
      </div>

      {/* Permissions Matrix */}
      <div className="bg-white rounded-3xl p-6 border border-[#BCB9D8]/50 shadow-card space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#163E62]" />
          <h3 className="font-display font-bold text-base text-[#163E62]">
            Matriz de Permisos por Rol
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#163E62] text-white">
              <tr className="uppercase text-[10px] tracking-wider font-display">
                <th className="py-2.5 px-4">Módulo / Acción</th>
                <th className="py-2.5 px-4 text-center">Administrador</th>
                <th className="py-2.5 px-4 text-center">Almacenista</th>
                <th className="py-2.5 px-4 text-center">Consulta (Auditor)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              <tr className="hover:bg-gray-50">
                <td className="py-2.5 px-4 font-bold text-[#163E62]">Visualizar Catálogo y Existencias</td>
                <td className="py-2.5 px-4 text-center text-emerald-600 font-bold">✓ Permitido</td>
                <td className="py-2.5 px-4 text-center text-emerald-600 font-bold">✓ Permitido</td>
                <td className="py-2.5 px-4 text-center text-emerald-600 font-bold">✓ Permitido</td>
              </tr>
              <tr className="hover:bg-gray-50">
                <td className="py-2.5 px-4 font-bold text-[#163E62]">Alta y Edición de Productos (SKUs)</td>
                <td className="py-2.5 px-4 text-center text-emerald-600 font-bold">✓ Permitido</td>
                <td className="py-2.5 px-4 text-center text-emerald-600 font-bold">✓ Permitido</td>
                <td className="py-2.5 px-4 text-center text-gray-400">✗ Restringido</td>
              </tr>
              <tr className="hover:bg-gray-50">
                <td className="py-2.5 px-4 font-bold text-[#163E62]">Baja Lógica de Productos</td>
                <td className="py-2.5 px-4 text-center text-emerald-600 font-bold">✓ Permitido</td>
                <td className="py-2.5 px-4 text-center text-gray-400">✗ Restringido</td>
                <td className="py-2.5 px-4 text-center text-gray-400">✗ Restringido</td>
              </tr>
              <tr className="hover:bg-gray-50">
                <td className="py-2.5 px-4 font-bold text-[#163E62]">Crear y Eliminar Categorías</td>
                <td className="py-2.5 px-4 text-center text-emerald-600 font-bold">✓ Permitido</td>
                <td className="py-2.5 px-4 text-center text-gray-400">✗ Restringido</td>
                <td className="py-2.5 px-4 text-center text-gray-400">✗ Restringido</td>
              </tr>
              <tr className="hover:bg-gray-50">
                <td className="py-2.5 px-4 font-bold text-[#163E62]">Registro de Entradas, Salidas y Ajustes (Kardex)</td>
                <td className="py-2.5 px-4 text-center text-emerald-600 font-bold">✓ Permitido</td>
                <td className="py-2.5 px-4 text-center text-emerald-600 font-bold">✓ Permitido</td>
                <td className="py-2.5 px-4 text-center text-gray-400">✗ Restringido</td>
              </tr>
              <tr className="hover:bg-gray-50">
                <td className="py-2.5 px-4 font-bold text-[#163E62]">Emisión y Exportación de Reportes (PDF/Excel/CSV)</td>
                <td className="py-2.5 px-4 text-center text-emerald-600 font-bold">✓ Permitido</td>
                <td className="py-2.5 px-4 text-center text-emerald-600 font-bold">✓ Permitido</td>
                <td className="py-2.5 px-4 text-center text-emerald-600 font-bold">✓ Permitido</td>
              </tr>
              <tr className="hover:bg-gray-50">
                <td className="py-2.5 px-4 font-bold text-[#163E62]">Panel de Políticas RBAC</td>
                <td className="py-2.5 px-4 text-center text-emerald-600 font-bold">✓ Permitido</td>
                <td className="py-2.5 px-4 text-center text-gray-400">✗ Restringido</td>
                <td className="py-2.5 px-4 text-center text-gray-400">✗ Restringido</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Authorized Accounts List */}
      <div className="bg-white rounded-3xl p-6 border border-[#BCB9D8]/50 shadow-card space-y-4">
        <h3 className="font-display font-bold text-base text-[#163E62]">
          Cuentas Registradas en el Sistema
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {TEST_USERS.map((u) => (
            <div
              key={u.email}
              className="p-5 rounded-2xl bg-gray-50 border border-gray-200 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-[#163E62] text-white">
                  {u.rol}
                </span>
                <span className="w-8 h-8 rounded-full bg-[#72A7D6]/20 text-[#163E62] font-black text-xs flex items-center justify-center">
                  {u.avatar}
                </span>
              </div>

              <div>
                <div className="text-sm font-bold text-[#163E62]">{u.nombre}</div>
                <div className="text-xs text-[#416799] font-mono mt-0.5">{u.email}</div>
              </div>

              <div className="text-[11px] text-gray-500 leading-relaxed border-t border-gray-200 pt-2">
                {u.descripcion}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
