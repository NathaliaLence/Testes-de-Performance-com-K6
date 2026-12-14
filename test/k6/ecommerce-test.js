// Teste de performance da API de eCommerce
// Rodar: k6 run test/k6/ecommerce-test.js

import http from 'k6/http';
import { check, fail } from 'k6';
import { BASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD } from './config/env.js';
import { login } from './requests/auth.js';
import { identificadorUnico } from './helpers/dataGenerator.js';
import { params, url } from './helpers/http.js';

// funções usadas no "exec" de cada cenário
export { jornadaCompra } from './flows/jornadaCompra.js';
export { navegacaoCatalogo } from './flows/navegacaoCatalogo.js';
export { options } from './config/options.js';

// roda uma vez antes do teste
export function setup() {
  const status = http.get(url('/status'), params('GET /status'));
  if (!check(status, { 'setup: API disponível': (r) => r.status === 200 })) {
    fail(`API indisponível em ${BASE_URL}`);
  }

  const adminToken = login(ADMIN_EMAIL, ADMIN_PASSWORD);
  if (!adminToken) fail('Não foi possível autenticar o administrador');

  // usa o token do admin para criar uma categoria
  const categoria = http.post(
    url('/categories'),
    JSON.stringify({ name: `Categoria k6 ${identificadorUnico()}` }),
    params('POST /categories', adminToken)
  );
  check(categoria, { 'setup: categoria criada com token do admin': (r) => r.status === 201 });

  const produtos = http.get(url('/products?limit=1'), params('GET /products (setup)'));
  const totalProdutos = produtos.status === 200 ? produtos.json('total') : 5000;

  return { totalProdutos };
}
