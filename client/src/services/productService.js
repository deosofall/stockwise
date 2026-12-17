import api from './api';

/** All product API calls live here, so components never build URLs themselves. */

export async function getProducts(params = {}) {
  // Drop empty filters so the URL stays clean.
  const query = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== '' && value !== undefined)
  );
  const { data } = await api.get('/products', { params: query });
  return data.data;
}

export async function getStats() {
  const { data } = await api.get('/products/stats');
  return data.data;
}

export async function getCategories() {
  const { data } = await api.get('/products/categories');
  return data.data;
}

export async function createProduct(product) {
  const { data } = await api.post('/products', product);
  return data;
}

export async function updateProduct(id, changes) {
  const { data } = await api.put(`/products/${id}`, changes);
  return data;
}

export async function adjustStock(id, change) {
  const { data } = await api.patch(`/products/${id}/stock`, { change });
  return data;
}

export async function deleteProduct(id) {
  const { data } = await api.delete(`/products/${id}`);
  return data;
}
