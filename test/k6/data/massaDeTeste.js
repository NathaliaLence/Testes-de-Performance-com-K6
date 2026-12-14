import { SharedArray } from 'k6/data';

// SharedArray lê o arquivo uma vez e compartilha entre os VUs

export const usuarios = new SharedArray('usuarios cadastrados', function () {
  return JSON.parse(open('./usuarios.json'));
});

export const buscas = new SharedArray('termos de busca', function () {
  return JSON.parse(open('./buscas.json'));
});
