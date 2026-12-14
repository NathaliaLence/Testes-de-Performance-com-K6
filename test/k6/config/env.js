// variáveis de ambiente (k6 run -e NOME=valor)

export const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

export const ADMIN_EMAIL = __ENV.ADMIN_EMAIL || 'admin@ecommerce.local';
export const ADMIN_PASSWORD = __ENV.ADMIN_PASSWORD || '123456';

// Think time (em segundos) usado entre as ações do usuário virtual.
export const THINK_TIME_MIN = Number(__ENV.THINK_TIME_MIN || 1);
export const THINK_TIME_MAX = Number(__ENV.THINK_TIME_MAX || 3);

// Pico de carga de cada modelo (permite rodar uma versão mais leve ou mais pesada).
export const PEAK_VUS = Number(__ENV.PEAK_VUS || 20); // modelo fechado
export const PEAK_RATE = Number(__ENV.PEAK_RATE || 20); // modelo aberto (iterações/s)
