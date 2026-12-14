import { Counter, Rate, Trend } from 'k6/metrics';

// erros da aplicação (5xx), erros 4xx do teste não contam
export const errosAplicacao = new Rate('erros_aplicacao');

export const usuariosCadastrados = new Counter('usuarios_cadastrados');
export const pedidosCriados = new Counter('pedidos_criados');

export const duracaoJornadaCompra = new Trend('duracao_jornada_compra', true);
export const duracaoListagemProdutos = new Trend('duracao_listagem_produtos', true);
export const duracaoBuscaProdutos = new Trend('duracao_busca_produtos', true);

export function registrarErroAplicacao(res, endpoint) {
  errosAplicacao.add(res.status >= 500 || res.status === 0, { endpoint });
}
