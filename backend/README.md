# Backend do Reserva Hub

Use Node.js 24 e PostgreSQL 16. Copie `.env.example` para `.env` dentro de
`backend`. Defina `POSTGRES_PASSWORD`, `DATABASE_URL` e um `JWT_SECRET`
aleatório com pelo menos 32 bytes. Para o Compose local, a URL segue o formato
`postgresql://reserva:<senha-codificada>@127.0.0.1:5432/reserva_hub`.
Se o volume já foi inicializado, use a senha configurada no banco existente.
O PostgreSQL usa `POSTGRES_PASSWORD` do Compose apenas na inicialização de um
volume vazio. Para trocar a senha de um volume existente, altere a senha do
usuário no PostgreSQL, atualize `POSTGRES_PASSWORD` e `DATABASE_URL` no
ambiente local e reinicie a API. Use uma senha própria em cada instalação.

A partir da raiz do repositório:

```powershell
docker compose --env-file backend/.env up -d postgres
cd backend
npm ci
npm run db:migrate
npm run build
npm run start:prod
```

Para provisionar contas, após o build, defina `RESERVA_USER_EMAIL`,
`RESERVA_USER_PASSWORD` e, para administradores, `RESERVA_USER_ROLE=ADMIN`
no ambiente do processo. Execute `npm run user:create`. O perfil padrão é
`EMPLOYEE`. As senhas precisam ter de 12 a 256 caracteres e são armazenadas
como hashes scrypt. Em seguida, remova a senha do ambiente do terminal.

## Contrato da API

A URL local padrão é `http://localhost:3000`. As rotas começam na raiz.
Envie `Content-Type: application/json` nas requisições com corpo JSON e
`Authorization: Bearer <accessToken>` nas rotas protegidas. Para chamadas de
um navegador em outra origem, a configuração atual exige um proxy na
mesma origem ou a configuração de CORS no backend.

| Método e rota | Acesso | Entrada | Sucesso | Erros previstos |
| --- | --- | --- | --- | --- |
| `GET /` | Público | — | `200` com texto `Hello World!` | — |
| `POST /auth/login` | Público | JSON com `email` e `password` | `200` com `{ "accessToken": "…" }` | `400`, `401`, `429` |
| `GET /auth/me` | Autenticado | — | `200` com `{ id, email, role }` da sessão | `401` |
| `GET /resources` | Autenticado | — | `200` com array de recursos ativos, ordenados por nome e ID | `401` |
| `GET /resources/manage` | Administrador | — | `200` com array de recursos ativos e inativos, ordenados por nome e ID | `401`, `403` |
| `POST /resources` | Administrador | JSON com `name` e `type` | `201` com o recurso criado, inicialmente ativo | `400`, `401`, `403` |
| `PATCH /resources/:id` | Administrador | UUID do recurso na rota e JSON com pelo menos um dos campos `name`, `type` ou `active` | `200` com o recurso atualizado | `400`, `401`, `403`, `404` |
| `GET /resources/:id/availability` | Autenticado | UUID do recurso na rota e `startsAt` e `endsAt` na query | `200` com `{ "available": true }` ou `{ "available": false }` | `400`, `401`, `404` |
| `GET /reservations` | Autenticado | — | `200` com as reservas do titular, incluindo as canceladas, ordenadas por início e ID | `401` |
| `POST /reservations` | Autenticado | JSON com `resourceId`, `startsAt` e `endsAt` | `201` com a reserva criada | `400`, `401`, `404`, `409` |
| `DELETE /reservations/:id` | Titular da reserva | UUID da reserva na rota | `204` com corpo vazio | `400`, `401`, `404` |

### Autenticação

Corpo de `POST /auth/login`:

```json
{ "email": "funcionario@example.com", "password": "<senha>" }
```

O e-mail é normalizado para minúsculas, sem espaços nas extremidades, e
tem até 254 caracteres. O login aceita senhas de 1 a 256 caracteres.
O JWT dura 15 minutos. O fluxo atual usa novo login após a expiração.
O limite é de 15 tentativas por minuto por IP em cada instância da API.
O perfil é consultado pelo backend nas requisições autenticadas. Use
`GET /auth/me` para obter o UUID, o e-mail e o perfil `EMPLOYEE` ou `ADMIN`.

### Recursos

Corpos de criação e atualização, respectivamente:

```json
{ "name": "Sala Horizonte", "type": "ROOM" }
```

```json
{ "active": false }
```

O nome tem de 1 a 120 caracteres após a remoção de espaços nas extremidades.
`type` aceita `ROOM`, `EQUIPMENT` ou `WORKSTATION`. `active` é booleano
e pode ser enviado na atualização. Desativar mantém as reservas existentes.
A listagem retorna `[]` quando não há recursos ativos. Use a listagem
administrativa para localizar e reativar recursos inativos. Criação,
atualização e itens das listagens usam o mesmo formato:

```json
{
  "id": "53d52cc3-f5a7-4488-93ac-ef6fad9a5614",
  "name": "Sala Horizonte",
  "type": "ROOM",
  "active": true
}
```

### Disponibilidade e reservas

Exemplo de consulta:

```http
GET /resources/53d52cc3-f5a7-4488-93ac-ef6fad9a5614/availability?startsAt=2035-06-01T12:00:00Z&endsAt=2035-06-01T13:00:00Z
```

Use ISO 8601 com fuso explícito (`Z` ou deslocamento como `-03:00`),
segundos e até três casas decimais. Use `URLSearchParams` para codificar os
parâmetros da query. O término deve ser posterior ao início. O início é
inclusivo e o término é exclusivo, permitindo horários adjacentes.
`available: false` indica recurso inativo ou sobreposição. Como a consulta
retrata aquele instante, trate o `409` da criação mesmo após receber
`available: true`.

Corpo de `POST /reservations`:

```json
{
  "resourceId": "53d52cc3-f5a7-4488-93ac-ef6fad9a5614",
  "startsAt": "2035-06-01T09:00:00-03:00",
  "endsAt": "2035-06-01T10:00:00-03:00"
}
```

Resposta `201`, com datas em UTC:

```json
{
  "id": "19cd4300-f661-429d-a0a4-160212a79ad4",
  "resourceId": "53d52cc3-f5a7-4488-93ac-ef6fad9a5614",
  "startsAt": "2035-06-01T12:00:00.000Z",
  "endsAt": "2035-06-01T13:00:00.000Z"
}
```

A listagem do titular devolve os mesmos campos da criação e acrescenta
`cancelledAt` (data UTC ou `null`) e `resource: { name }` com o nome atual
do recurso. Use o `id` no `DELETE /reservations/:id`. O cancelamento
libera o intervalo e retorna corpo vazio.

### Erros

Use o status HTTP para controlar o fluxo. Respostas JSON incluem
`statusCode` e `message`, que pode ser string ou array de strings.
Dependendo da origem do erro, também podem incluir `error` ou `errorCode`.

- `400` indica dados inválidos, como UUID malformado, intervalo inválido,
  campos extras, valor `null` ou atualização vazia.
- `401` indica credenciais de login incorretas ou token ausente, inválido
  ou expirado. Rotas protegidas podem enviar `WWW-Authenticate: Bearer`.
- `403` indica que a operação exige perfil de administrador.
- `404` indica recurso inexistente ou reserva inexistente, já cancelada
  ou pertencente a outro usuário.
- `409` indica sobreposição ou recurso inativo na criação da reserva.
- `429` indica que o limite de tentativas de login foi atingido.

Exemplos de erro de validação e de conflito:

```json
{ "statusCode": 400, "error": "Bad Request", "message": ["email: Invalid email address"] }
```

```json
{ "statusCode": 409, "error": "Conflict", "message": "Reservation overlaps an existing booking" }
```

## Validação local

Para os testes de integração, crie um banco PostgreSQL separado e defina
`TEST_DATABASE_URL` no ambiente. Aplique a migração nele antes de rodar os testes.

```powershell
$env:DATABASE_URL = $env:TEST_DATABASE_URL
npm run db:migrate
Remove-Item Env:DATABASE_URL
npm run db:generate
npm test
npm run test:e2e
npm run lint
npm run build
```

<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

## Project setup

```bash
$ npm install
```

## Compile and run the project

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```

## Run tests

```bash
# unit tests
$ npm run test

# e2e tests
$ npm run test:e2e

# test coverage
$ npm run test:cov
```

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ npm install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Observability

In production applications, observability is essential for understanding how your system behaves, detecting issues early, and maintaining reliable performance.

[NestJS Observe](https://observe.nestjs.com) automatically instruments your NestJS application, giving you deep visibility into your system with minimal setup:

- **Distributed tracing:** Follow requests across services and understand how they flow through your system.
- **Waterfall analysis:** Visualize request execution and identify slow operations, bottlenecks, and unexpected delays.
- **Performance analysis:** Analyze application performance in real time and quickly pinpoint areas that need optimization.
- **Metrics:** Track key application and infrastructure metrics to understand system health and performance trends.
- **Logging:** Centralize and correlate logs with traces and other telemetry to make debugging easier.
- **Error tracking:** Detect errors quickly and investigate their root causes with the surrounding context.
- **SLA monitoring:** Track service-level objectives and identify when your application is approaching or exceeding defined thresholds.
- **Alarms and alerts:** Set up alerts for critical errors, performance degradation, SLA violations, and other anomalies so your team can react quickly.

This project is already instrumented. To connect it, run this and approve the code it prints at [observe.nestjs.com/link](https://observe.nestjs.com/link) - signing up for free if you have no account:

```bash
$ npx @nestjs/observe link
```

It writes the app key and secret into `.env` and makes every `nest start` script (`start`, `start:dev`, `start:debug`) load it. In production, set `OBSERVE_APP_KEY` and `OBSERVE_APP_SECRET` in the environment instead.

Or do it by hand: create an application and an API key at [observe.nestjs.com](https://observe.nestjs.com), and set the pair as `OBSERVE_APP_KEY` and `OBSERVE_APP_SECRET` in the environment the app runs in.

The free plan needs no payment details and covers 300,000 events a month. You can also browse the [live demo](https://www.observe-demo.nestjs.com/dashboard) first - the whole dashboard over a busy service's data, with nothing to install.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Auto-instrument your application with [NestJS Observe](https://observe.nestjs.com). Distributed tracing, metrics, and logging made easy. Error tracking and performance monitoring for your NestJS applications.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
