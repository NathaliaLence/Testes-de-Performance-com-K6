import { group } from 'k6';
import { usuarios, buscas } from '../data/massaDeTeste.js';
import { pensar } from '../helpers/thinkTime.js';
import { login } from '../requests/auth.js';
import { listarCategorias, listarProdutos, buscarProdutos } from '../requests/products.js';
import { listarPedidos } from '../requests/orders.js';

// Navegação de clientes JÁ cadastrados (massa de dados externa via SharedArray):
// login -> categorias -> listagem filtrada -> busca -> histórico de pedidos.
export function navegacaoCatalogo() {
  // Data Driven Test: cada iteração usa um usuário e um termo de busca da massa
  const usuario = usuarios[(__VU + __ITER) % usuarios.length];
  const busca = buscas[Math.floor(Math.random() * buscas.length)];

  let token;
  group('01 - login', () => {
    token = login(usuario.email, usuario.password);
  });
  if (!token) return;
  pensar(0.5, 1);

  group('02 - catalogo', () => {
    listarCategorias();
    listarProdutos({ category: busca.categoria, minPrice: busca.minPrice, maxPrice: busca.maxPrice, limit: 10 });
  });
  pensar(0.5, 1);

  group('03 - busca', () => {
    buscarProdutos({ q: busca.termo, limit: 10 });
  });
  pensar(0.5, 1);

  group('04 - meus pedidos', () => {
    listarPedidos(token); // token reaproveitado do login
  });
}
