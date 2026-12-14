# Desafio de Testes de Performance com K6

Trabalho da disciplina de Testes de Performance. Fiz os testes na API de eCommerce
disponibilizada: https://github.com/tiagotaq/ecommerce_performance_lab_api

O teste tem dois cenários que rodam juntos:

- **jornada_compra_modelo_fechado**: um usuário novo se cadastra, faz login, olha os produtos, coloca um item no carrinho, fecha o pedido e consulta seus pedidos.
- **navegacao_catalogo_modelo_aberto**: um usuário que já existe na API faz login, lista as categorias, lista produtos com filtro, faz uma busca e consulta seus pedidos.

## Como executar

Precisa ter o Node.js e o k6 instalados.

1. Subir a API:
```
git clone https://github.com/tiagotaq/ecommerce_performance_lab_api.git
cd ecommerce_performance_lab_api
npm install
npm start
```

2. Em outro terminal, na pasta deste projeto:
```
k6 run test/k6/ecommerce-test.js
```

3. Para gerar o web dashboard em html:

PowerShell:
```
$env:K6_WEB_DASHBOARD="true"; $env:K6_WEB_DASHBOARD_EXPORT="test/k6/reports/dashboard.html"; k6 run test/k6/ecommerce-test.js
```
Bash:
```
K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=test/k6/reports/dashboard.html k6 run test/k6/ecommerce-test.js
```

Observações:
- O teste demora uns 3 minutos.
- É bom reiniciar a API antes de cada execução, porque ela guarda tudo em memória.
- O k6 termina com exit code 99 porque alguns thresholds falham. Isso é esperado: são os endpoints da API que não atendem o SLO (explico no final).

## Estrutura

```
test/k6/
  ecommerce-test.js     -> arquivo principal (setup e cenários)
  config/env.js         -> variáveis de ambiente
  config/options.js     -> cenários, stages e thresholds
  data/                 -> massa de dados (json) e leitura com SharedArray
  flows/                -> as duas jornadas de usuário
  requests/             -> uma função para cada endpoint
  helpers/              -> geração de dados, think time e funções de http
  metrics/              -> métricas customizadas
  reports/              -> dashboard html de uma execução
docs/
  BONUS-evidencias.md   -> evidências dos endpoints com problema
```

## Onde cada conceito foi aplicado

### Rampup e Rampdown (stages)
Em `config/options.js`. Os dois cenários usam `stages`: sobem até a metade da carga em
30s, sobem até o pico em mais 30s, ficam 1 minuto no pico e descem até 0 em 30s.

```js
stages: [
  { duration: '30s', target: Math.ceil(PEAK_VUS / 2) },
  { duration: '30s', target: PEAK_VUS },
  { duration: '1m', target: PEAK_VUS },
  { duration: '30s', target: 0 },
],
```

### Think Time (sleep)
Em `helpers/thinkTime.js`. Criei a função `pensar()`, que faz um `sleep` aleatório entre 1 e
3 segundos (ou outro intervalo passado por parâmetro). Ela é chamada entre os passos dos
dois fluxos (`flows/`).

### Checks
Em `requests/`. Cada request tem checks do status e, em alguns casos, do corpo da
resposta. Por exemplo, no login verifico se veio o token, e no pedido verifico se o status
é `PENDING`. O `setup()` também tem um check para ver se a API está no ar.

### Thresholds
Em `config/options.js`. Tem alguns thresholds gerais (`p(95)` da duração, taxa de checks,
taxa de erros) e, para cada endpoint, um threshold de latência média (`avg<400`) e outro de
taxa de erros (`rate<0.01`), que são os valores do SLO. Para separar por endpoint, usei a
tag `endpoint`, que coloco em todas as requests:

```js
thresholdsPorEndpoint[`http_req_duration{endpoint:${endpoint}}`] = ['avg<400'];
thresholdsPorEndpoint[`erros_aplicacao{endpoint:${endpoint}}`] = ['rate<0.01'];
```

### Geração dinâmica de dados
Em `helpers/dataGenerator.js`. A API não deixa cadastrar dois usuários com o mesmo e-mail,
então gero o e-mail juntando o número do VU, a iteração, o `Date.now()` e um texto
aleatório. O nome também é sorteado. É usado no cadastro da jornada de compra.

### Reaproveitamento de dados de outra request
- O token que volta do `POST /auth/login` é usado no header `Authorization` das requests de carrinho e de pedidos.
- O e-mail e a senha usados no cadastro são os mesmos usados no login.
- O id do produto é pego da resposta do `GET /products` e depois usado no `GET /products/:id` e no `POST /cart/items`.
- No `setup()`, o token do admin é usado para criar uma categoria.

### Variáveis de ambiente
Em `config/env.js`. A URL da API, o usuário admin, o think time e o pico de carga vêm de
`__ENV`, com valor padrão caso não sejam passados. Exemplo:
```
k6 run -e BASE_URL=http://localhost:3000 -e PEAK_VUS=10 -e PEAK_RATE=10 test/k6/ecommerce-test.js
```

### Massa de dados com SharedArray (Data Driven Test)
Em `data/massaDeTeste.js`. Os arquivos `usuarios.json` (usuários que já existem na API) e
`buscas.json` (termos de busca, categoria e faixa de preço) são lidos com `SharedArray`, que
lê o arquivo uma vez só e compartilha entre os VUs. O fluxo de navegação usa um usuário do
arquivo para fazer login e uma linha do `buscas.json` para os filtros.

### Função setup
Em `ecommerce-test.js`. Roda uma vez antes do teste. Ela verifica se a API está no ar (se
não estiver, o teste para), faz login com o admin, cria uma categoria com o token do admin e
pega o total de produtos. O total de produtos é retornado e chega na função `jornadaCompra`
como parâmetro.

### Métricas customizadas
Em `metrics/customMetrics.js`:
- `erros_aplicacao` (Rate): conta só respostas 5xx, que são erros da aplicação. Fiz assim porque o SLO fala de erros da aplicação e não de erros causados pelo teste (4xx).
- `usuarios_cadastrados` e `pedidos_criados` (Counter).
- `duracao_jornada_compra`, `duracao_listagem_produtos` e `duracao_busca_produtos` (Trend).

### Modelo fechado
Cenário `jornada_compra_modelo_fechado`, com o executor `ramping-vus`. A carga é a
quantidade de VUs (até 20), e cada VU só começa uma nova iteração quando termina a
anterior.

### Modelo aberto
Cenário `navegacao_catalogo_modelo_aberto`, com o executor `ramping-arrival-rate`. A carga é
o número de iterações por segundo (até 20/s), mesmo que a API fique lenta. Nesse caso o k6
cria mais VUs (até `maxVUs: 150`).

### Modularização
O código foi separado em pastas: configuração, massa de dados, requests (uma função por
endpoint), fluxos, helpers e métricas. O arquivo principal só importa e junta essas partes.

## Bônus: endpoints fora do SLO

Na execução do dashboard (`test/k6/reports/dashboard.html`), quatro endpoints ficaram fora
do SLO (média de até 400ms e até 1% de erros):

| Endpoint | Latência média | Erros (5xx) |
|---|---|---|
| GET /products | 1,37 s | 0% |
| GET /search/products | 1,68 s | 0% |
| GET /orders | 73 ms | 44,33% |
| POST /orders | 69 ms | 90,62% |

Os outros endpoints ficaram com média abaixo de 100ms e sem erros. Os detalhes estão em
`docs/BONUS-evidencias.md`.
