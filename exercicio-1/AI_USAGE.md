# Uso de IA no Projeto

Este documento descreve todas as contribuições da Inteligência Artificial (Cursor/Composer) no desenvolvimento deste exercício.

---

## 1. Implementação inicial da Régua de Cobranças

- **Entidades**: Criação das entidades `Fatura` e `LembreteAgendado`
- **Endpoint POST /faturas**: Implementação do controller, service, DTOs e validação com `class-validator`.
- **Serviço agendador**: Auxilio na elaboração do `LembretesSchedulerService` usando `@nestjs/schedule` para processar lembretes pendentes a cada minuto.
- **Configuração NestJS**: TypeORM, ConfigModule, ScheduleModule, ValidationPipe global no `main.ts`.

---

## 2. Docker e banco de dados

- **docker-compose.yml**: Definição do serviço PostgreSQL com healthcheck, volumes e variáveis de ambiente.
- **.env.example**: Template de variáveis de ambiente para conexão com banco e aplicação.

---

## 3. Arquivo RESPOSTAS.md

- Ajuda na compreensão das perguntas e na formatação e organização do arquivo

---

## 4. Implementação de RabbitMQ

- **docker-compose**: Adição do serviço RabbitMQ com imagem `rabbitmq:3.13-management-alpine` e Management UI na porta 15672.
- **LembretesQueueService**: Serviço de fila com método `publicarLembrete()` e consumer `@RabbitSubscribe` para processar mensagens.

---

## Resumo

A IA auxiliou na implementação, refatoração e correção de bugs do projeto.
