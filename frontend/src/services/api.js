// API Service conectado al backend Flask con autenticación JWT real

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

let unauthorizedHandler = null;

function getToken() {
  try {
    return sessionStorage.getItem('inv_user_token') || '';
  } catch {
    return '';
  }
}

async function apiRequest(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  const token = getToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    signal: options.signal || AbortSignal.timeout(8000)
  });

  if (res.status === 401 && path !== '/auth/login') {
    if (typeof unauthorizedHandler === 'function') {
      unauthorizedHandler();
    }
  }

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();

  if (!res.ok) {
    const msg = typeof data === 'object' && data !== null ? data.error || data.mensaje : null;
    const err = new Error(msg || `Error HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }

  return data;
}

export const api = {
  setUnauthorizedHandler(fn) {
    unauthorizedHandler = fn;
  },

  async checkBackend() {
    try {
      const res = await fetch(`${API_BASE_URL}/health`, { signal: AbortSignal.timeout(3000) });
      return res.ok;
    } catch {
      return false;
    }
  },

  async login(email, password) {
    return apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
  },

  async getMe() {
    const data = await apiRequest('/auth/me');
    return data.usuario;
  },

  // Productos
  async getProducts() {
    const data = await apiRequest('/productos');
    return data.map(p => ({
      id: p.id,
      sku: p.sku,
      nombre: p.nombre,
      categoria_id: p.categoria_id,
      categoria: p.categoria,
      stock: p.stock,
      minimo: p.stock_minimo,
      estado: p.estado,
      costo: p.precio_costo,
      activo: p.activo,
      desc: p.descripcion || ''
    }));
  },

  async createProduct(payload) {
    const data = await apiRequest('/productos', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return data.producto;
  },

  async updateProduct(id, payload) {
    const data = await apiRequest(`/productos/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
    return data.producto;
  },

  async deleteProduct(id) {
    return apiRequest(`/productos/${id}`, {
      method: 'DELETE'
    });
  },

  // Categorías
  async getCategories() {
    const data = await apiRequest('/categorias');
    return data.map(c => ({
      id: c.id,
      nombre: c.nombre,
      desc: c.descripcion || '',
      skus: c.total_productos || 0
    }));
  },

  async createCategory(payload) {
    const data = await apiRequest('/categorias', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return data.categoria;
  },

  async deleteCategory(id) {
    return apiRequest(`/categorias/${id}`, {
      method: 'DELETE'
    });
  },

  // Movimientos
  async getMovements() {
    const data = await apiRequest('/movimientos');
    return data.map(m => ({
      id: m.id,
      fecha: m.fecha,
      sku: m.sku,
      producto: m.producto,
      tipo: m.tipo,
      cant: m.cantidad,
      stockResultante: m.stock_resultante,
      motivo: m.motivo,
      usuario: m.usuario
    }));
  },

  async createMovement(payload) {
    return apiRequest('/movimientos', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }
};
