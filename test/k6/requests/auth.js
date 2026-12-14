import http from 'k6/http';
import { check } from 'k6';
import { params, url } from '../helpers/http.js';
import { registrarErroAplicacao, usuariosCadastrados } from '../metrics/customMetrics.js';

export function cadastrarUsuario(usuario) {
  const endpoint = 'POST /auth/register';
  const res = http.post(url('/auth/register'), JSON.stringify(usuario), params(endpoint));
  registrarErroAplicacao(res, endpoint);

  const ok = check(res, {
    'cadastro: status 201': (r) => r.status === 201,
    'cadastro: retorna id do usuário': (r) => r.status === 201 && r.json('user.id') !== undefined,
  });
  if (ok) usuariosCadastrados.add(1);
  return res;
}

// Faz login e devolve o token JWT, que será reaproveitado nas próximas requests.
export function login(email, password) {
  const endpoint = 'POST /auth/login';
  const res = http.post(url('/auth/login'), JSON.stringify({ email, password }), params(endpoint));
  registrarErroAplicacao(res, endpoint);

  check(res, {
    'login: status 200': (r) => r.status === 200,
    'login: retorna token': (r) => r.status === 200 && typeof r.json('token') === 'string',
  });
  return res.status === 200 ? res.json('token') : null;
}
