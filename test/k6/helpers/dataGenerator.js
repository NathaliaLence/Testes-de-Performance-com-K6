// gera dados únicos para o cadastro (VU + iteração + data + texto aleatório)

const NOMES = ['Ana', 'Bruno', 'Carla', 'Diego', 'Elisa', 'Fábio', 'Gabi', 'Hugo', 'Isis', 'João'];
const SOBRENOMES = ['Silva', 'Souza', 'Oliveira', 'Santos', 'Lima', 'Pereira', 'Costa', 'Rocha'];

function sortear(lista) {
  return lista[Math.floor(Math.random() * lista.length)];
}

export function identificadorUnico() {
  const aleatorio = Math.random().toString(36).substring(2, 8);
  // no setup não existe __VU nem __ITER
  const vu = typeof __VU !== 'undefined' ? __VU : 0;
  const iter = typeof __ITER !== 'undefined' ? __ITER : 0;
  return `${vu}${iter}${Date.now()}${aleatorio}`;
}

export function gerarUsuario() {
  const id = identificadorUnico();
  return {
    name: `${sortear(NOMES)} ${sortear(SOBRENOMES)}`,
    email: `k6.${id}@teste.local`,
    password: `Senha@${id.substring(0, 6)}`,
  };
}

export function numeroAleatorio(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export { sortear };
