import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiFetch } from '../api';

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [customer, setCustomer] = useState(null);
  const [admin, setAdmin] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [cart, setCart] = useState({ items: [], subtotal: 0, count: 0 });
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => setToast(null), 3200);
  }, []);

  const refreshCart = useCallback(async () => {
    try {
      const data = await apiFetch('/store/cart');
      setCart(data);
    } catch {
      // ignore initial errors
    }
  }, []);

  const refreshAuth = useCallback(async () => {
    try {
      if (localStorage.getItem('customer_token')) {
        try {
          const data = await apiFetch('/auth/me', { auth: 'customer' });
          setCustomer(data.customer);
        } catch {
          localStorage.removeItem('customer_token');
          setCustomer(null);
        }
      }
      if (localStorage.getItem('admin_token')) {
        try {
          const data = await apiFetch('/auth/admin/me', { auth: 'admin' });
          setAdmin(data.admin);
        } catch {
          localStorage.removeItem('admin_token');
          setAdmin(null);
        }
      }
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshCart();
    refreshAuth();
  }, [refreshCart, refreshAuth]);

  const addToCart = async (productId, qty = 1, size = '') => {
    await apiFetch('/store/cart', {
      method: 'POST',
      body: { product_id: productId, qty, size },
    });
    await refreshCart();
    showToast('Added to cart');
  };

  const logoutCustomer = () => {
    localStorage.removeItem('customer_token');
    setCustomer(null);
    showToast('Logged out');
  };

  const logoutAdmin = () => {
    localStorage.removeItem('admin_token');
    setAdmin(null);
    showToast('Admin logged out');
  };

  return (
    <StoreContext.Provider
      value={{
        customer,
        setCustomer,
        admin,
        setAdmin,
        authLoading,
        cart,
        refreshCart,
        addToCart,
        logoutCustomer,
        logoutAdmin,
        toast,
        showToast,
      }}
    >
      {children}
      {toast && (
        <div className={`toast-banner ${toast.type}`}>
          {toast.message}
        </div>
      )}
    </StoreContext.Provider>
  );
}

export function useStore() {
  return useContext(StoreContext);
}
