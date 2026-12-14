import http from 'k6/http';
import { check } from 'k6';
import { params, url } from '../helpers/http.js';
import { registrarErroAplicacao } from '../metrics/customMetrics.js';

export function adicionarItemCarrinho(token, productId, quantity) {
  const endpoint = 'POST /cart/items';
  const res = http.post(url('/cart/items'), JSON.stringify({ productId, quantity }), params(endpoint, token));
  registrarErroAplicacao(res, endpoint);

  check(res, {
    'carrinho: item adicionado (201)': (r) => r.status === 201,
  });
  return res;
}

export function consultarCarrinho(token) {
  const endpoint = 'GET /cart';
  const res = http.get(url('/cart'), params(endpoint, token));
  registrarErroAplicacao(res, endpoint);

  check(res, {
    'carrinho: status 200': (r) => r.status === 200,
    'carrinho: possui itens': (r) => r.status === 200 && r.json('items').length > 0,
  });
  return res;
}
