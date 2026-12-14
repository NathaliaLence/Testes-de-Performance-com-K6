import http from 'k6/http';
import { check } from 'k6';
import { params, url } from '../helpers/http.js';
import { registrarErroAplicacao, pedidosCriados } from '../metrics/customMetrics.js';

export function criarPedido(token) {
  const endpoint = 'POST /orders';
  const res = http.post(url('/orders'), null, params(endpoint, token));
  registrarErroAplicacao(res, endpoint);

  const ok = check(res, {
    'pedido: status 201': (r) => r.status === 201,
    'pedido: status PENDING': (r) => r.status === 201 && r.json('status') === 'PENDING',
  });
  if (ok) pedidosCriados.add(1);
  return res;
}

export function listarPedidos(token) {
  const endpoint = 'GET /orders';
  const res = http.get(url('/orders'), params(endpoint, token));
  registrarErroAplicacao(res, endpoint);

  check(res, {
    'listar pedidos: status 200': (r) => r.status === 200,
  });
  return res;
}
