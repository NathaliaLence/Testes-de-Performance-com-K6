import { group } from 'k6';
import { gerarUsuario, numeroAleatorio } from '../helpers/dataGenerator.js';
import { pensar } from '../helpers/thinkTime.js';
import { cadastrarUsuario, login } from '../requests/auth.js';
import { listarProdutos, consultarProduto } from '../requests/products.js';
import { adicionarItemCarrinho, consultarCarrinho } from '../requests/cart.js';
import { criarPedido, listarPedidos } from '../requests/orders.js';
import { duracaoJornadaCompra } from '../metrics/customMetrics.js';

// Jornada completa de um NOVO cliente: cadastro -> login -> catálogo ->
// carrinho -> pedido -> consulta de pedidos.
export function jornadaCompra(dadosSetup) {
  const inicio = Date.now();

  // 1) Dados dinâmicos e únicos para o cadastro
  const usuario = gerarUsuario();
  group('01 - cadastro', () => {
    cadastrarUsuario(usuario);
  });
  pensar();

  // 2) Login: o token gerado aqui é reaproveitado em todas as requests seguintes
  let token;
  group('02 - login', () => {
    token = login(usuario.email, usuario.password);
  });
  if (!token) return;
  pensar();

  // 3) Navegação no catálogo; o id do produto vem da resposta da listagem
  let productId = numeroAleatorio(1, dadosSetup.totalProdutos);
  group('03 - catalogo', () => {
    const res = listarProdutos({ page: numeroAleatorio(1, 50), limit: 20 });
    if (res.status === 200 && res.json('items').length > 0) {
      const itens = res.json('items');
      productId = itens[numeroAleatorio(0, itens.length - 1)].id;
    }
    pensar(0.5, 1.5);
    consultarProduto(productId);
  });
  pensar();

  // 4) Carrinho (usa o token do login e o productId da listagem)
  group('04 - carrinho', () => {
    adicionarItemCarrinho(token, productId, 1);
    consultarCarrinho(token);
  });
  pensar();

  // 5) Finalização do pedido e consulta do histórico
  group('05 - pedido', () => {
    criarPedido(token);
    pensar(0.5, 1.5);
    listarPedidos(token);
  });

  duracaoJornadaCompra.add(Date.now() - inicio);
  pensar();
}
