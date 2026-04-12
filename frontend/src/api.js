const BASE = import.meta.env.VITE_API_URL || '/api';

export async function apiFetch(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export const getProducts    = ()             => apiFetch('/products');
export const createProduct  = (data)         => apiFetch('/products', { method: 'POST', body: JSON.stringify(data) });
export const updateProduct  = (id, data)     => apiFetch(`/products/${id}`, { method: 'PUT', body: JSON.stringify(data) });
export const deleteProduct  = (id)           => apiFetch(`/products/${id}`, { method: 'DELETE' });

export const getInquiries   = ()             => apiFetch('/inquiries');
export const updateInquiry  = (id, status)   => apiFetch(`/inquiries/${id}/status?status=${status}`, { method: 'PUT' });

export const getOrders      = ()             => apiFetch('/orders');
export const updateOrder    = (id, status)   => apiFetch(`/orders/${id}/status?status=${status}`, { method: 'PUT' });

export const getInsights    = ()             => apiFetch('/insights');