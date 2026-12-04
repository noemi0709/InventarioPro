import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Shield, Eye, EyeOff, Lock, AlertTriangle, KeyRound, ArrowRight, UserCheck } from 'lucide-react';

export default function Login() {
  const { login, lockoutTime, testUsers, backendOnline } = useAuth();
  const [email, setEmail] = useState('almacen@inventariopro.mx');
  const [password, setPassword] = useState('Almacen123!');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      await login(email, password);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectDemoUser = (u) => {
    setEmail(u.email);
    setPassword(u.pass);
    setErrorMsg('');
    setShowModal(false);
  };

  return (
    <div className="min-h-screen flex flex-col justify-between hero-login-bg text-[#F2F1F2] relative selection:bg-[#72A7D6] selection:text-[#163E62]">
      {/* Header */}
      <header className="w-full px-6 py-5 flex items-center justify-between border-b border-[#72A7D6]/20 bg-[#163E62]/40 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#163E62] to-[#72A7D6] border border-[#72A7D6]/50 flex items-center justify-center shadow-md">
            <Shield className="w-6 h-6 text-[#F2F1F2]" />
          </div>
          <div>
            <span className="text-xl font-display font-extrabold tracking-tight text-[#F2F1F2]">
              Inventario<span className="text-[#72A7D6]">Pro</span>
            </span>
            <span className="hidden sm:inline-block ml-3 px-2 py-0.5 rounded text-[10px] font-semibold bg-[#416799]/40 border border-[#72A7D6]/30 text-[#DAC2EB]">
              React Edition · UTMA
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowModal(true)}
            className="px-3.5 py-1.5 rounded-xl bg-[#416799]/40 hover:bg-[#416799]/80 border border-[#72A7D6]/40 text-[#F2F1F2] text-xs font-semibold flex items-center gap-2 transition-all hover:scale-105 shadow-sm"
          >
            <KeyRound className="w-4 h-4 text-[#DAC2EB]" />
            <span>Credenciales de Evaluación</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="w-full max-w-7xl mx-auto px-6 py-10 lg:py-16 flex-1 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          {/* Left Info Column */}
          <div className="lg:col-span-7 space-y-7">
            <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-[#163E62]/80 border border-[#72A7D6]/40 backdrop-blur-md">
              <span className={`w-2.5 h-2.5 rounded-full ${backendOnline ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`}></span>
              <span className="text-xs font-semibold tracking-wide text-[#DAC2EB] uppercase">
                {backendOnline ? 'Conexión Segura con Backend Flask' : 'Esperando conexión con API Flask'} · UTMA
              </span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-display font-extrabold tracking-tight leading-[1.1] text-white">
              Sabe qué hay,<br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#72A7D6] via-[#DAC2EB] to-[#A5A2DA]">
                qué falta
              </span> y qué se movió.
            </h1>

            <p className="text-base sm:text-lg text-[#F2F1F2]/80 max-w-xl font-light leading-relaxed">
              Plataforma web construida en <strong>React</strong> para trazabilidad de existencias en tiempo real, kardex automatizado y generación de reportes ejecutivos auditables con control estricto de roles.
            </p>

            {/* Role Cards */}
            <div className="pt-2 grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-xl">
              <div className="p-3.5 rounded-2xl bg-[#163E62]/60 border border-[#72A7D6]/20 backdrop-blur-sm">
                <div className="text-[11px] font-bold text-[#DAC2EB] uppercase tracking-wider">Administrador</div>
                <div className="text-xs text-[#F2F1F2]/80 mt-1">Control maestro CRUD, altas/bajas, ajustes y reportes.</div>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#163E62]/60 border border-[#72A7D6]/20 backdrop-blur-sm">
                <div className="text-[11px] font-bold text-[#72A7D6] uppercase tracking-wider">Almacenista</div>
                <div className="text-xs text-[#F2F1F2]/80 mt-1">Entradas, salidas y conteos físicos de almacén.</div>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#163E62]/60 border border-[#72A7D6]/20 backdrop-blur-sm">
                <div className="text-[11px] font-bold text-[#A5A2DA] uppercase tracking-wider">Consulta</div>
                <div className="text-xs text-[#F2F1F2]/80 mt-1">Solo lectura para auditoría y emisión de balances.</div>
              </div>
            </div>
          </div>

          {/* Right Card Column: 3D Render + Form */}
          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <div className="w-full max-w-md bg-[#163E62]/85 backdrop-blur-xl border border-[#72A7D6]/35 rounded-3xl p-8 sm:p-9 shadow-glass relative overflow-hidden">
              <div className="flex items-start justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-2xl font-display font-extrabold text-white tracking-tight">Iniciar sesión</h2>
                  <p className="text-xs text-[#DAC2EB] mt-1 font-medium">Ingresa con tu cuenta asignada.</p>
                </div>
                <div className="flex-shrink-0 w-20 h-20 -mt-2 -mr-1">
                  <img src="/assets/boxes-3d.png" alt="Render Almacén 3D" className="w-full h-full object-contain filter drop-shadow-xl" />
                </div>
              </div>

              {errorMsg && (
                <div className="mb-5 p-3.5 rounded-2xl bg-red-950/80 border border-red-500/50 flex items-start gap-3 text-xs text-red-200">
                  <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                  <div className="leading-relaxed font-medium">{errorMsg}</div>
                </div>
              )}

              {lockoutTime > 0 && (
                <div className="mb-5 p-3.5 rounded-2xl bg-amber-950/80 border border-amber-500/50 flex items-start gap-3 text-xs text-amber-200">
                  <Lock className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Bloqueo de seguridad activo:</span> Intenta de nuevo en {lockoutTime} segundos.
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label className="block text-xs font-semibold text-[#F2F1F2]/90 mb-1.5 uppercase tracking-wider">
                    Correo electrónico
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="almacen@inventariopro.mx"
                    disabled={lockoutTime > 0 || loading}
                    className="w-full px-4 py-3 rounded-2xl bg-[#102a42]/70 border border-[#72A7D6]/35 text-[#F2F1F2] placeholder-[#72A7D6]/40 text-sm focus:outline-none focus:ring-2 focus:ring-[#72A7D6]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-[#F2F1F2]/90 uppercase tracking-wider">
                      Contraseña
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="text-xs text-[#72A7D6] hover:text-[#DAC2EB] flex items-center gap-1"
                    >
                      {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      <span>{showPassword ? 'Ocultar' : 'Mostrar'}</span>
                    </button>
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    disabled={lockoutTime > 0 || loading}
                    className="w-full px-4 py-3 rounded-2xl bg-[#102a42]/70 border border-[#72A7D6]/35 text-[#F2F1F2] placeholder-[#72A7D6]/40 text-sm focus:outline-none focus:ring-2 focus:ring-[#72A7D6]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={lockoutTime > 0 || loading}
                  className={`w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-[#72A7D6] to-[#A5A2DA] hover:from-[#A5A2DA] hover:to-[#72A7D6] text-[#163E62] text-sm font-bold shadow-lg transition-all ${
                    lockoutTime > 0 || loading ? 'opacity-50 cursor-not-allowed' : 'hover:-translate-y-0.5'
                  }`}
                >
                  {loading ? 'Validando credenciales...' : 'Entrar al Sistema'}
                </button>
              </form>

              <div className="mt-6 pt-5 border-t border-[#72A7D6]/20 text-center">
                <button
                  onClick={() => setShowModal(true)}
                  className="text-xs text-[#72A7D6] hover:underline font-semibold flex items-center justify-center gap-1.5 mx-auto"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Ver cuentas de prueba autorizadas (Evaluador)</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full px-6 py-4 border-t border-[#72A7D6]/20 bg-[#163E62]/40 backdrop-blur-md flex flex-col sm:flex-row items-center justify-between text-xs text-[#F2F1F2]/60 gap-2">
        <div>
          <span>InventarioPro Enterprise &copy; 2026</span> · <span>Teteocan Technologies & UTMA</span>
        </div>
        <div className="flex items-center gap-4 text-[11px]">
          <span className="text-emerald-400 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span> Servidor Operativo
          </span>
          <span>Arquitectura React + Vite</span>
          <span>Roles Estrictos (RBAC)</span>
        </div>
      </footer>

      {/* Evaluator Credentials Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#163E62] border border-[#72A7D6]/40 rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-[#72A7D6]/20">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#72A7D6]/20 border border-[#72A7D6]/40 flex items-center justify-center">
                  <UserCheck className="w-4 h-4 text-[#72A7D6]" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-white text-base">Cuentas Autorizadas de Evaluación</h3>
                  <p className="text-xs text-[#DAC2EB]">Haz clic en cualquier rol para cargar sus credenciales</p>
                </div>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center text-sm"
              >
                ✕
              </button>
            </div>

            <div className="py-4 space-y-3">
              {testUsers.map((u) => (
                <div
                  key={u.email}
                  onClick={() => handleSelectDemoUser(u)}
                  className="p-3.5 rounded-2xl bg-[#102a42]/80 hover:bg-[#102a42] border border-[#72A7D6]/30 cursor-pointer transition-all hover:scale-[1.01] flex items-center justify-between group"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#DAC2EB]/20 text-[#DAC2EB] border border-[#DAC2EB]/40">
                        {u.rol.toUpperCase()}
                      </span>
                      <span className="text-xs font-semibold text-white">{u.nombre}</span>
                    </div>
                    <div className="text-xs text-[#72A7D6] mt-1 font-mono">{u.email}</div>
                    <div className="text-[11px] text-[#F2F1F2]/60 mt-0.5">{u.descripcion}</div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#72A7D6] group-hover:text-white transition-colors" />
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-[#72A7D6]/20 flex justify-end">
              <button
                onClick={() => setShowModal(false)}
                className="px-4 py-2 rounded-xl bg-[#416799] hover:bg-[#72A7D6] text-white text-xs font-bold transition-colors"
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
