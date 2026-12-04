import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../services/api';

const AuthContext = createContext(null);

// Matriz única espejo de backend/app.py
export const PERMISOS = {
  Administrador: ['*'],
  Almacenista: [
    'categorias:ver',
    'productos:ver',
    'productos:crear',
    'productos:editar',
    'movimientos:ver',
    'movimientos:registrar',
    'movimientos:ajuste',
    'alertas:ver',
    'dashboard:ver',
    'reportes:ver'
  ],
  Consulta: [
    'categorias:ver',
    'productos:ver',
    'movimientos:ver',
    'alertas:ver',
    'dashboard:ver',
    'reportes:ver'
  ]
};

export const TEST_USERS = [
  {
    email: 'admin@inventariopro.mx',
    pass: 'Admin123!',
    nombre: 'Ana Torres',
    rol: 'Administrador',
    avatar: 'AT',
    descripcion: 'Control maestro total (productos, bajas lógicas, categorías, movimientos, ajustes y reportes).'
  },
  {
    email: 'almacen@inventariopro.mx',
    pass: 'Almacen123!',
    nombre: 'Luis Mena',
    rol: 'Almacenista',
    avatar: 'LM',
    descripcion: 'Gestión de productos (alta/edición) y movimientos (entradas, salidas y ajustes); sin bajas ni categorías.'
  },
  {
    email: 'consulta@inventariopro.mx',
    pass: 'Consulta123!',
    nombre: 'Carlos Gómez',
    rol: 'Consulta',
    avatar: 'CG',
    descripcion: 'Solo lectura (visualización de existencias, kardex, alertas y emisión de reportes).'
  }
];

function buildAvatar(nombre) {
  if (!nombre) return 'US';
  return nombre
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(p => p[0]?.toUpperCase() || '')
    .join('') || 'US';
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = sessionStorage.getItem('inv_user_session');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState(() => {
    try {
      return sessionStorage.getItem('inv_user_token') || null;
    } catch {
      return null;
    }
  });

  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockoutTime, setLockoutTime] = useState(0);
  const [backendOnline, setBackendOnline] = useState(false);

  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
    try {
      sessionStorage.removeItem('inv_user_session');
      sessionStorage.removeItem('inv_user_token');
    } catch {}
  }, []);

  useEffect(() => {
    api.setUnauthorizedHandler(logout);
    return () => api.setUnauthorizedHandler(null);
  }, [logout]);

  useEffect(() => {
    let active = true;
    api.checkBackend().then((online) => {
      if (!active) return;
      setBackendOnline(online);
      if (online && token) {
        api.getMe()
          .then((dbUser) => {
            if (!active || !dbUser) return;
            const enriched = { ...dbUser, avatar: buildAvatar(dbUser.nombre) };
            setUser(enriched);
            sessionStorage.setItem('inv_user_session', JSON.stringify(enriched));
          })
          .catch(() => {
            // Si el token expiró o fue revocado, apiRequest (401) ya ejecuta logout()
          });
      }
    });
    return () => { active = false; };
  }, [token]);

  useEffect(() => {
    let timer;
    if (lockoutTime > 0) {
      timer = setInterval(() => {
        setLockoutTime(prev => {
          if (prev <= 1) {
            setFailedAttempts(0);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [lockoutTime]);

  const login = async (email, password) => {
    if (lockoutTime > 0) {
      throw new Error(`Acceso bloqueado temporalmente. Espera ${lockoutTime} segundos.`);
    }

    try {
      const res = await api.login(email, password);
      const enrichedUser = {
        ...res.usuario,
        avatar: buildAvatar(res.usuario?.nombre)
      };
      setFailedAttempts(0);
      setBackendOnline(true);
      sessionStorage.setItem('inv_user_session', JSON.stringify(enrichedUser));
      sessionStorage.setItem('inv_user_token', res.token);
      setUser(enrichedUser);
      setToken(res.token);
      return enrichedUser;
    } catch (err) {
      // Si es error de red (servidor apagado), no bloquear por intentos fallidos
      if (!err.status) {
        throw new Error('No se pudo conectar con el servidor backend. Verifica que Flask esté ejecutándose.');
      }

      const newAttempts = failedAttempts + 1;
      setFailedAttempts(newAttempts);

      if (newAttempts >= 3) {
        setLockoutTime(30);
        throw new Error('Has superado los 3 intentos permitidos. Bloqueo temporal activado por 30 segundos.');
      } else {
        const remaining = 3 - newAttempts;
        throw new Error(`Credenciales incorrectas. Te quedan ${remaining} intento(s) antes del bloqueo.`);
      }
    }
  };

  const rol = user?.rol || null;

  const can = useCallback((permiso) => {
    if (!rol) return false;
    const permisosRol = PERMISOS[rol] || [];
    return permisosRol.includes('*') || permisosRol.includes(permiso);
  }, [rol]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        rol,
        can,
        login,
        logout,
        failedAttempts,
        lockoutTime,
        backendOnline,
        testUsers: TEST_USERS,
        isAdmin: rol === 'Administrador',
        isAlmacenista: rol === 'Almacenista',
        isConsulta: rol === 'Consulta'
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
