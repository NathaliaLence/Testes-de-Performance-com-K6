import { BASE_URL } from '../config/env.js';

// headers, token e tag do endpoint (pra agrupar /products/1, /products/2... num nome só)
export function params(endpoint, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  return { headers, tags: { endpoint, name: endpoint } };
}

export function url(path) {
  return `${BASE_URL}${path}`;
}
