import { PEAK_VUS, PEAK_RATE } from './env.js';

// SLO da API: latência média de até 400 ms e no máximo 1% de erros por endpoint.
const SLO_LATENCIA = 'avg<400';
const SLO_ERROS = 'rate<0.01';

// Endpoints exercitados pelo teste (valor da tag `endpoint` de cada request).
const ENDPOINTS = [
  'POST /auth/register',
  'POST /auth/login',
  'GET /products',
  'GET /products/:id',
  'GET /search/products',
  'GET /categories',
  'POST /cart/items',
  'GET /cart',
  'POST /orders',
  'GET /orders',
];

// Um threshold de latência e um de erro para cada endpoint, assim o relatório
// mostra exatamente qual endpoint violou o SLO.
const thresholdsPorEndpoint = {};
for (const endpoint of ENDPOINTS) {
  thresholdsPorEndpoint[`http_req_duration{endpoint:${endpoint}}`] = [SLO_LATENCIA];
  thresholdsPorEndpoint[`erros_aplicacao{endpoint:${endpoint}}`] = [SLO_ERROS];
}

export const options = {
  scenarios: {
    // MODELO FECHADO: a carga é definida pela quantidade de usuários virtuais.
    // Um novo ciclo só começa quando o VU termina o anterior.
    jornada_compra_modelo_fechado: {
      executor: 'ramping-vus',
      exec: 'jornadaCompra',
      startVUs: 0,
      stages: [
        { duration: '30s', target: Math.ceil(PEAK_VUS / 2) }, // ramp-up
        { duration: '30s', target: PEAK_VUS }, // ramp-up até o pico
        { duration: '1m', target: PEAK_VUS }, // platô
        { duration: '30s', target: 0 }, // ramp-down
      ],
      gracefulRampDown: '10s',
      tags: { modelo: 'fechado' },
    },

    // MODELO ABERTO: a carga é definida pelo throughput (iterações por segundo),
    // independente do tempo de resposta da API.
    navegacao_catalogo_modelo_aberto: {
      executor: 'ramping-arrival-rate',
      exec: 'navegacaoCatalogo',
      startRate: 1,
      timeUnit: '1s',
      preAllocatedVUs: 20,
      maxVUs: 150,
      stages: [
        { duration: '30s', target: Math.ceil(PEAK_RATE / 2) }, // ramp-up
        { duration: '30s', target: PEAK_RATE }, // ramp-up até o pico
        { duration: '1m', target: PEAK_RATE }, // platô
        { duration: '30s', target: 0 }, // ramp-down
      ],
      tags: { modelo: 'aberto' },
    },
  },

  thresholds: {
    // Thresholds globais
    http_req_duration: ['p(95)<2000'],
    checks: ['rate>0.95'],
    erros_aplicacao: [SLO_ERROS],
    duracao_jornada_compra: ['avg<8000'],
    // Thresholds por endpoint (SLO)
    ...thresholdsPorEndpoint,
  },

  summaryTrendStats: ['avg', 'min', 'med', 'max', 'p(90)', 'p(95)'],
};
