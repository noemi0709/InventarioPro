import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { api } from '../services/api';
import { useAuth } from './AuthContext';

const InventoryContext = createContext(null);

export function InventoryProvider({ children }) {
  const { user, token } = useAuth();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(false);

  const refreshAll = useCallback(async () => {
    if (!user || !token) {
      setProducts([]);
      setCategories([]);
      setMovements([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [prods, cats, movs] = await Promise.all([
        api.getProducts(),
        api.getCategories(),
        api.getMovements()
      ]);
      setProducts(prods);
      setCategories(cats);
      setMovements(movs);
    } catch {
      // Si la API devuelve 401, apiRequest cierra sesión automáticamente
    } finally {
      setLoading(false);
    }
  }, [user, token]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  // KPIs calculados en tiempo real sobre los datos reales de la BD
  const stats = useMemo(() => {
    const activeProducts = products.filter(p => p.activo);
    const totalSkus = activeProducts.length;
    const totalUnits = activeProducts.reduce((acc, p) => acc + (Number(p.stock) || 0), 0);
    const totalValue = activeProducts.reduce((acc, p) => acc + ((Number(p.stock) || 0) * (Number(p.costo) || 0)), 0);

    const okCount = activeProducts.filter(p => p.stock > p.minimo).length;
    const lowCount = activeProducts.filter(p => p.stock > 0 && p.stock <= p.minimo).length;
    const outCount = activeProducts.filter(p => p.stock === 0).length;
    const alertCount = lowCount + outCount;

    return {
      totalSkus,
      totalUnits,
      totalValue,
      okCount,
      lowCount,
      outCount,
      alertCount
    };
  }, [products]);

  const addProduct = async (prodData) => {
    const cat = categories.find(c => c.nombre === prodData.categoria);
    const created = await api.createProduct({
      sku: prodData.sku.trim().toUpperCase(),
      nombre: prodData.nombre.trim(),
      categoria_id: prodData.categoria_id || cat?.id,
      stock_inicial: Number(prodData.stock) || 0,
      stock_minimo: Number(prodData.minimo) || 0,
      precio_costo: Number(prodData.costo) || 0,
      descripcion: prodData.desc || ''
    });
    await refreshAll();
    return created;
  };

  const updateProduct = async (sku, updatedData) => {
    const prod = products.find(p => p.sku === sku);
    if (!prod) throw new Error('Producto no encontrado');
    const cat = categories.find(c => c.nombre === updatedData.categoria);
    const updated = await api.updateProduct(prod.id, {
      nombre: updatedData.nombre,
      categoria_id: updatedData.categoria_id || cat?.id || prod.categoria_id,
      stock_minimo: Number(updatedData.minimo),
      precio_costo: Number(updatedData.costo),
      descripcion: updatedData.desc ?? ''
    });
    await refreshAll();
    return updated;
  };

  const deleteProduct = async (sku) => {
    const prod = products.find(p => p.sku === sku);
    if (!prod) throw new Error('Producto no encontrado');
    await api.deleteProduct(prod.id);
    await refreshAll();
  };

  const addCategory = async (catData) => {
    const created = await api.createCategory({
      nombre: catData.nombre.trim(),
      descripcion: catData.desc || ''
    });
    await refreshAll();
    return created;
  };

  const addMovement = async (movData) => {
    const result = await api.createMovement({
      sku: movData.sku,
      tipo: movData.tipo,
      cantidad: Number(movData.cant),
      motivo: movData.motivo || 'Operación de almacén'
    });
    await refreshAll();
    return result;
  };

  return (
    <InventoryContext.Provider
      value={{
        products: products.filter(p => p.activo),
        allProducts: products,
        categories,
        movements,
        stats,
        loading,
        refreshAll,
        addProduct,
        updateProduct,
        deleteProduct,
        addCategory,
        addMovement
      }}
    >
      {children}
    </InventoryContext.Provider>
  );
}

export const useInventory = () => useContext(InventoryContext);
