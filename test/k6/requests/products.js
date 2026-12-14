import http from 'k6/http';
import { check } from 'k6';
import { params, url } from '../helpers/http.js';
import {
  registrarErroAplicacao,
  duracaoListagemProdutos,
  duracaoBuscaProdutos,
} from '../metrics/customMetrics.js';

function queryString(filtros) {
  return Object.keys(filtros)
    .filter((k) => filtros[k] !== undefined && filtros[k] !== '')
    .map((k) => `${k}=${encodeURIComponent(filtros[k])}`)
    .join('&');
}

export function listarProdutos(filtros = {}) {
  const endpoint = 'GET /products';
  const res = http.get(url(`/products?${queryString(filtros)}`), params(endpoint));
  registrarErroAplicacao(res, endpoint);
  duracaoListagemProdutos.add(res.timings.duration);

  check(res, {
    'listar produtos: status 200': (r) => r.status === 200,
    'listar produtos: retorna lista paginada': (r) => r.status === 200 && Array.isArray(r.json('items')),
  });
  return res;
}

export function buscarProdutos(filtros = {}) {
  const endpoint = 'GET /search/products';
  const res = http.get(url(`/search/products?${queryString(filtros)}`), params(endpoint));
  registrarErroAplicacao(res, endpoint);
  duracaoBuscaProdutos.add(res.timings.duration);

  check(res, {
    'buscar produtos: status 200': (r) => r.status === 200,
    'buscar produtos: retorna lista': (r) => r.status === 200 && Array.isArray(r.json('items')),
  });
  return res;
}

export function consultarProduto(id) {
  const endpoint = 'GET /products/:id';
  const res = http.get(url(`/products/${id}`), params(endpoint));
  registrarErroAplicacao(res, endpoint);

  check(res, {
    'consultar produto: status 200': (r) => r.status === 200,
    'consultar produto: id correto': (r) => r.status === 200 && r.json('id') === Number(id),
  });
  return res;
}

export function listarCategorias() {
  const endpoint = 'GET /categories';
  const res = http.get(url('/categories'), params(endpoint));
  registrarErroAplicacao(res, endpoint);

  check(res, {
    'listar categorias: status 200': (r) => r.status === 200,
  });
  return res;
}
