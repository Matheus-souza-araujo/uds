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

Exercício de implementação da **Régua de Cobranças** em NestJS. Ao criar uma fatura, o sistema agenda automaticamente lembretes por e-mail em D-3, D+1 e D+7.

## Pré-requisitos

- Node.js 18+
- Docker e Docker Compose

## Como executar

### 1. Subir PostgreSQL e RabbitMQ com Docker

```bash
$ docker compose up -d
```

- **PostgreSQL**: porta 5435 (evitar conflito com instâncias locais)
- **RabbitMQ**: porta 5672 (AMQP) e 15672 (Management UI em http://localhost:15672, user: rabbit, pass: rabbit)

### 2. Instalar dependências

```bash
$ npm install
```

### 3. Configurar variáveis de ambiente (opcional)

```bash
$ cp .env.example .env
```

Os valores padrão já funcionam com o Docker Compose fornecido.

### 4. Iniciar a aplicação

```bash
# desenvolvimento (watch mode)
$ npm run start:dev
```

### 5. Testar o endpoint

```bash
# Criar uma fatura (vencimento em 2025-03-30 como exemplo)
$ curl -X POST http://localhost:3000/faturas \
  -H "Content-Type: application/json" \
  -d '{
    "numero": "FAT-2025-001",
    "devedor_nome": "João Silva",
    "devedor_email": "joao@exemplo.com",
    "valor": 150.50,
    "data_vencimento": "2025-03-30",
    "descricao": "Serviço de consultoria"
  }'
```

### Endpoints

| Método | Rota | Descrição |
|--------|------|-----------|
| POST | /faturas | Cria fatura e registra os 3 lembretes (D-3, D+1, D+7) |
| GET | /faturas/:id | Retorna fatura com seus lembretes |

### Fluxo com RabbitMQ

1. O **scheduler** roda a cada minuto, busca lembretes pendentes cuja `data_agendada` já passou e **publica** cada um na fila RabbitMQ (`lembretes.processar`).
2. O **consumer** (`LembretesQueueService`) consome as mensagens, envia o e-mail (simulado) e atualiza o status para `enviado` ou `falhou`.
3. Mensagens persistentes garantem que não se perca trabalho se o consumer cair durante o processamento.

## Project setup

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

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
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
