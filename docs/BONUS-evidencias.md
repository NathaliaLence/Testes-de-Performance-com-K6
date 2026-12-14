# Bônus: endpoints com lentidão e erros

SLO: latência média de até 400ms e no máximo 1% de erros da aplicação.

Execução do dia 13/12/2026 (por volta de 2min40s, 11.254 requests, pico de mais ou menos
110 requests por segundo). O dashboard dessa execução está em
`test/k6/reports/dashboard.html` e a saída do terminal em
`test/k6/reports/resultado-terminal.txt`.

## Endpoints encontrados

| Endpoint | Problema | Resultado | SLO |
|---|---|---|---|
| GET /products | lentidão | média 1,37s (p95 2,54s) | até 400ms |
| GET /search/products | lentidão | média 1,68s (p95 2,08s) | até 400ms |
| GET /orders | erros | 44,33% de 503 (954 de 2152) | até 1% |
| POST /orders | erros | 90,62% de 503 (145 de 160) | até 1% |

Para contar os erros usei a métrica customizada `erros_aplicacao`, que só considera
respostas 5xx. Assim, um erro 4xx causado pelo teste não entraria na conta.

## Requests feitas

As requests estão em `test/k6/requests/products.js` e `test/k6/requests/orders.js`:

```js
// GET /products  (ex: /products?category=Computers&minPrice=100&maxPrice=3000&limit=10)
http.get(url(`/products?${queryString(filtros)}`), params('GET /products'));

// GET /search/products  (ex: /search/products?q=notebook&limit=10)
http.get(url(`/search/products?${queryString(filtros)}`), params('GET /search/products'));

// GET /orders  (com header Authorization: Bearer <token do login>)
http.get(url('/orders'), params('GET /orders', token));

// POST /orders  (com token e com 1 item no carrinho)
http.post(url('/orders'), null, params('POST /orders', token));
```

O `POST /orders` sempre é feito depois do `POST /cart/items`, que teve 100% de sucesso
(201). Ou seja, o carrinho tinha item e a request estava certa, o erro foi da API.

## Comparação sem carga

Testei os mesmos endpoints sem carga, uma request por vez (média de 5 chamadas):

| Endpoint | Média sem carga |
|---|---|
| GET /products?limit=10 | 84 ms |
| GET /search/products?q=notebook | 64 ms |
| GET /orders | 61 ms (status 200) |

Sem carga os endpoints respondem bem. O problema só aparece quando a carga aumenta.

## Resultado do k6

Thresholds que falharam:
```
    erros_aplicacao
      {endpoint:GET /orders}
      ✗ 'rate<0.01' rate=44.33%
      {endpoint:POST /orders}
      ✗ 'rate<0.01' rate=90.62%

    http_req_duration
      {endpoint:GET /products}
      ✗ 'avg<400' avg=1.37s
      {endpoint:GET /search/products}
      ✗ 'avg<400' avg=1.68s
```

Métricas desses endpoints:
```
http_req_duration
  { endpoint:GET /products }..........: avg=1.37s   min=51.11ms med=824.4ms max=2.7s   p(90)=2.51s  p(95)=2.54s
  { endpoint:GET /search/products }...: avg=1.68s   min=53.05ms med=2.01s   max=2.21s  p(90)=2.07s  p(95)=2.08s
  { endpoint:GET /orders }............: avg=73.32ms min=48.6ms  med=59.98ms max=326ms  p(90)=117ms  p(95)=142ms
  { endpoint:POST /orders }...........: avg=69.49ms min=50.36ms med=60.55ms max=168ms  p(90)=99ms   p(95)=121ms

erros_aplicacao
  { endpoint:GET /orders }............: 44.33% 954 out of 2152
  { endpoint:POST /orders }...........: 90.62% 145 out of 160

checks
  ✗ listar pedidos: status 200  ↳ 55% — ✓ 1198 / ✗ 954
  ✗ pedido: status 201          ↳  9% — ✓ 15 / ✗ 145
```

Os outros endpoints, na mesma execução, ficaram assim:
```
  { endpoint:GET /cart }..............: avg=6.33ms
  { endpoint:GET /categories }........: avg=10.16ms
  { endpoint:GET /products/:id }......: avg=9.48ms
  { endpoint:POST /auth/login }.......: avg=19.61ms
  { endpoint:POST /auth/register }....: avg=90.95ms
  { endpoint:POST /cart/items }.......: avg=9.89ms
  (todos com 0% de erros da aplicação)
```

## Dashboard

![Dashboard k6](evidencias/dashboard-overview.png)

No dashboard dá para ver que:
- o número de requests por segundo sobe até uns 110/s;
- a duração das requests (p90/p95) sobe para 2 a 2,5s quando passa de uns 60 req/s, e volta ao normal no rampdown. Isso vem do `GET /products` e do `GET /search/products`;
- a taxa de falhas sobe junto com a carga e chega perto de 13%. São os 503 do `GET /orders` e do `POST /orders`;
- teve 121 `dropped_iterations`: no modelo aberto, por causa da lentidão, o k6 não conseguiu começar todas as iterações.

## Análise

- **GET /products**: sem carga responde em uns 84ms. Com carga, a mediana foi 824ms e o p95 2,54s. A latência vai piorando aos poucos conforme a carga sobe. Não deu erro, só ficou lento.
- **GET /search/products**: a mediana (2,01s) ficou muito perto do p95 (2,08s), e o mínimo foi 53ms. Quase não tem valor no meio: passa de rápido para lento de uma vez quando a carga passa de um certo ponto.
- **GET /orders**: a latência ficou boa, mas 44% das respostas foram `503 - Falha temporária ao processar a solicitação`.
- **POST /orders**: foi o pior. 90% dos pedidos deram 503 e só 15 de 160 foram criados (`pedidos_criados = 15`). Na prática, quase ninguém consegue finalizar a compra.

Olhando o código da API (`src/utils/performance.js`), esses quatro endpoints usam uma
função que coloca atraso ou erro conforme as requisições por segundo, o que confirma o que
o teste mostrou:

```js
if (profile === 'gradual-latency') delay = rate <= 30 ? 50 : rate <= 60 ? 200 : rate <= 100 ? 800 : 2500; // GET /products
if (profile === 'abrupt-latency')  delay = rate <= 60 ? 50 : 2000;                                          // GET /search/products
if (profile === 'gradual-errors')  { errorChance = rate <= 30 ? 0 : rate <= 60 ? .15 : rate <= 100 ? .30 : .80; } // GET /orders
if (profile === 'abrupt-errors')   { errorChance = rate <= 10 ? 0 : .90; }                                  // POST /orders
```

## Conclusão

Encontrei 4 endpoints fora do SLO: `GET /products` e `GET /search/products` por latência
média acima de 400ms, e `GET /orders` e `POST /orders` por taxa de erros acima de 1%. Todos
funcionam bem sem carga e pioram quando a carga aumenta.
