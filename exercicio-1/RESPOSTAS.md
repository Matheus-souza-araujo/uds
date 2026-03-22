# Respostas às Perguntas de Follow-up

## 1. O que acontece se o job de agendamento cair exatamente no momento do envio de um lembrete? Como você evitaria duplicidade ou perda?

### Arquitetura atual (Cron + RabbitMQ + EmailProvider abstrato)

O fluxo está dividido em três etapas:

1. **Scheduler** (`@nestjs/schedule`): a cada minuto, busca lembretes pendentes cuja `data_agendada` já passou e publica cada um na fila RabbitMQ.
2. **Fila RabbitMQ**: mensagens persistentes, consumidas por workers.
3. **Consumer** (`LembretesQueueService`): processa a mensagem, envia o e-mail via `EmailProviderAbstract` e atualiza o status no banco em transação.

### Cenário de falha

Se o processo do consumer cair exatamente durante o processamento (por exemplo, depois de enviar o e-mail mas antes de persistir o status "enviado"):

- **Duplicidade**: o lembrete permanece como `pendente`; a mensagem na fila não foi dada ack, então pode ser reenviada ao worker (ou ir para DLQ, se configurado).
- **Perda**: o e-mail pode ter sido enviado sem registro no banco; em retry, o cliente pode receber o lembrete duas vezes.

### Estratégias implementadas

1. **Transação + lock pessimista** (no consumer)  
   O `LembreteRepository.runInTransaction` executa `findParaProcessarComLock` com `pessimistic_write`. Só uma instância processa o lembrete por vez.

2. **Condição de corrida**  
   O `findOne` dentro da transação filtra por `status: PENDENTE`. Se outro worker já tiver marcado como `enviado`, o registro não é encontrado e nada é processado.

3. **RabbitMQ com mensagens persistentes**  
   Se o broker reiniciar, as mensagens não confirmadas permanecem na fila. O consumer usa ack implícito ao concluir com sucesso; em caso de exceção, o handler pode retornar `Nack` para requeue ou enviar para DLQ.

### O que ainda poderia ser feito

- **Idempotência no envio**: incluir `id_lembrete` no e-mail e verificar no provedor de e-mail se o envio já ocorreu, para evitar reenvios.

---

## 2. Por que você escolheu a abordagem de agendamento que escolheu? Quais os trade-offs em relação a uma alternativa como AWS SQS + Lambda?

### Abordagem implementada: Cron + RabbitMQ

**Visão geral**:

- **Cron** (`@nestjs/schedule`): define _quando_ enfileirar lembretes (a cada minuto).
- **RabbitMQ**: define _como_ processar com garantias de fila (at-least-once, persistência, possibilidade de múltiplos workers).
- **Camada abstrata de e-mail**: `EmailProviderAbstract` permite trocar a implementação (simulada, SendGrid, SES, etc.) sem alterar a regra de negócio.

**Motivação**:

- Mantém simplicidade para rodar localmente (Docker com PostgreSQL e RabbitMQ).
- Separa responsabilidades: agendamento, fila e envio de e-mail.
- Uso de Repository para acesso a dados e provedor abstrato facilita testes e manutenção.
- Filas ajudando e evitar duplicidades ou perdas em caso de falha na api

**Trade-offs**:

| Aspecto            | Cron + RabbitMQ                          | AWS SQS + Lambda                     |
| ------------------ | ---------------------------------------- | ------------------------------------ |
| Simplicidade       | Boa – poucos serviços, tudo em Docker    | Menor – vários serviços AWS          |
| Escalabilidade     | Média – múltiplos consumers na fila      | Alta – Lambda escala automaticamente |
| Resiliência        | Boa – fila desacopla API e processamento | Alta – Lambda isolado                |
| Garantias de envio | Alta – mensagens persistentes na fila    | Alta – at-least-once na fila         |
| Custo operacional  | Fixo (servidor) ou baixo                 | Pay-per-use                          |
| Local/dev          | Roda com Docker Compose                  | LocalStack ou ambiente AWS           |

### Quando escolher SQS + Lambda

- Infraestrutura já em AWS e forte adoção de serverless.
- Necessidade de escala elástica extrema e custo variável.
- Preferência por gerenciamento totalmente terceirizado (sem broker próprio).

### Conclusão

Para o exercício e ambientes iniciais, **Cron + RabbitMQ** oferece bom equilíbrio entre simplicidade, resiliência e facilidade de desenvolvimento. A adoção de camadas abstratas (Repository, `EmailProviderAbstract`) prepara o código para evoluir para SQS + Lambda ou outro provedor de fila, se necessário.
