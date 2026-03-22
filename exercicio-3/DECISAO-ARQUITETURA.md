# Exercício 3 — Decisão de Arquitetura

## Talent Studio by UDS Tecnologia — Integração com Gateways de Pagamento

---

## Contexto

- **Gateways:** Stripe (REST), Asaas (REST), Gateway bancário legado (SOAP)
- **Contratos:** Cada um com API completamente diferente
- **Extensibilidade:** Novos gateways poderão ser adicionados no futuro

---

## 1. Qual padrão de design usar e por quê?

### Recomendação: **Strategy + Adapter**

| Padrão      | Papel                                                          | Motivação |
|------------|-----------------------------------------------------------------|-----------|
| **Strategy** | Definir interface única de operações de pagamento               | O domínio da aplicação não deve saber qual gateway foi usado. A escolha do gateway é uma estratégia configurável (por cliente, tipo de produto, etc.). |
| **Adapter**  | Traduzir APIs heterogêneas (REST Stripe, REST Asaas, SOAP) para o mesmo contrato | Cada gateway tem formato e protocolo diferentes. O adapter encapsula essa diferença e expõe apenas o que o domínio precisa. |

### Interface do domínio (contrato abstrato)

```typescript
// payment.domain.ts — visão simplificada
interface ChargeRequest {
  amount: number;       // em centavos
  currency: string;
  customerId: string;
  idempotencyKey: string;
  metadata?: Record<string, string>;
}

interface ChargeResult {
  gatewayTransactionId: string;
  status: 'succeeded' | 'pending' | 'failed';
  rawResponse?: unknown; // para auditoria/debug
}

interface PaymentGatewayPort {
  charge(request: ChargeRequest): Promise<ChargeResult>;
  refund?(transactionId: string, amount?: number): Promise<ChargeResult>;
  getStatus?(transactionId: string): Promise<ChargeResult>;
}
```

Cada gateway (Stripe, Asaas, SOAP) implementa `PaymentGatewayPort` via um **Adapter** que traduz a API específica para esse contrato.

### Por que não outros padrões?

- **Bridge:** Mais útil quando há múltiplas dimensões de variação (ex.: forma de pagamento + forma de entrega). Aqui a variação é principalmente “qual gateway”.
- **Factory:** Usaríamos uma factory apenas para escolher qual implementação instanciar, mas a estrutura principal continua Strategy + Adapter.

---

## 2. Como isolar a lógica específica de cada gateway?

### Estrutura de módulos NestJS

```
src/
├── payment/                    # domínio da aplicação
│   ├── payment.module.ts
│   ├── payment.service.ts      # orquestra, usa PaymentGatewayPort
│   ├── ports/
│   │   └── payment-gateway.port.ts   # interface (contrato)
│   └── dto/
│       ├── charge-request.dto.ts
│       └── charge-result.dto.ts
│
├── payment-gateways/           # camada de integração (fora do domínio)
│   ├── payment-gateways.module.ts
│   ├── stripe/
│   │   ├── stripe-gateway.adapter.ts
│   │   └── stripe-gateway.module.ts
│   ├── asaas/
│   │   ├── asaas-gateway.adapter.ts
│   │   └── asaas-gateway.module.ts
│   └── legacy-bank/
│       ├── legacy-bank-gateway.adapter.ts
│       └── legacy-bank-gateway.module.ts
```

### Princípios

1. **Domínio ignora detalhes de gateway**
   - `PaymentService` depende apenas de `PaymentGatewayPort`.
   - Não há imports de Stripe/Asaas/SOAP no módulo de domínio.

2. **Adapters como módulos separados**
   - Cada adapter vive em `payment-gateways/<gateway>/`.
   - Dependências específicas (ex.: `@stripe/stripe-js`, biblioteca SOAP) ficam restritas a esses módulos.

3. **Inversão de dependência**
   - O módulo `PaymentModule` recebe o adapter via `PaymentGatewayPort` (provider injetado).
   - A escolha de qual adapter usar é feita em `PaymentGatewaysModule` (ou em um gateway selector).

### Exemplo de binding no NestJS

```typescript
// payment-gateways.module.ts
@Module({
  imports: [StripeGatewayModule, AsaasGatewayModule, LegacyBankGatewayModule],
  providers: [
    {
      provide: PaymentGatewayPort,
      useClass: StripeGatewayAdapter, // ou dinâmico via GatewaySelector
    },
  ],
  exports: [PaymentGatewayPort],
})
export class PaymentGatewaysModule {}
```

Se a escolha do gateway for dinâmica (por cliente, plano etc.), um `GatewaySelectorService` pode retornar a implementação correta com base em regras de negócio.

**Experiência análoga (provedores de email):** Já implementei alternância semelhante com provedores de e-mail — o cliente queria poder trocar o provedor quando um ficasse mais caro, alterando via campo de configuração sem precisar fazer novo build ou deploy. Para evitar lentidão na consulta da configuração a cada envio, criamos um cache do provedor escolhido. O mesmo raciocínio se aplica aqui: se a escolha do gateway for dinâmica (configurável por tenant, por exemplo), vale cachear a decisão do `GatewaySelector` para não impactar a latência de cada transação.

---

## 3. Como tratar falhas parciais (ex: timeout após débito confirmado)?

### Cenário

- Sistema chama o gateway → débito é processado no banco.
- O gateway demora e retorna timeout antes da resposta chegar.
- O sistema pode não saber se a cobrança foi confirmada ou não.

### Estratégias combinadas

| Estratégia                   | Descrição                                                      | Papel |
|-----------------------------|-----------------------------------------------------------------|-------|
| **Idempotência**            | Usar `idempotencyKey` em toda transação                         | Evita cobrança duplicada em retentativas. |
| **Eventos + reconciliação** | Persistir evento “cobrança solicitada” e um job de reconciliação | Garante que o estado interno reflita o que o gateway fez. |
| **Webhooks**                | Receber callbacks do gateway (Stripe, Asaas)                    | Fonte de verdade para status final. |
| **Polling de status**       | Para gateway legado sem webhook, consultar status após timeout  | Alternativa ao webhook. |

### Fluxo proposto

1. **Antes de chamar o gateway**
   - Gerar `idempotencyKey` (ex.: hash de `customerId + amount + timestamp` ou UUID por tentativa).
   - Persistir `PaymentAttempt` com status `PENDING` e `idempotencyKey`.

2. **Na chamada ao gateway**
   - Enviar `idempotencyKey` sempre que o gateway suportar.
   - Em caso de timeout:
     - Não assumir sucesso nem falha.
     - Marcar `PaymentAttempt` como `UNKNOWN` e disparar job de reconciliação.

3. **Reconciliação (job assíncrono)**
   - Consultar status da transação no gateway usando `idempotencyKey` ou `gatewayTransactionId` (se existir).
   - Atualizar `PaymentAttempt` com o resultado real.
   - Em caso de débito confirmado sem confirmação prévia: creditar o usuário no sistema e ajustar saldo.

4. **Webhooks**
   - Registrar endpoint (ex.: `POST /webhooks/stripe`, `/webhooks/asaas`).
   - Validar assinatura do payload.
   - Atualizar `PaymentAttempt` e disparar eventos internos (ex.: “pagamento confirmado”).

### Para o gateway legado (SOAP, sem webhook)

- Após timeout, job de reconciliação consulta o banco/legado por `idempotencyKey` ou referência interna.
- Se não houver API de consulta, pode ser necessário processo manual ou integração batch com o banco.

---

## 4. Onde e como armazenar as credenciais de cada gateway?

### Opções (por ambiente)

| Abordagem           | Ambiente   | Uso recomendado |
|---------------------|-----------|------------------|
| **Variáveis de ambiente** | Dev       | Simples, suficiente para desenvolvimento local. |
| **Secrets do Kubernetes** | Produção (K8s) | Bom quando já se usa K8s. |
| **HashiCorp Vault** | Produção  | Rotação automática, auditoria, controle fino. |
| **AWS Secrets Manager / Azure Key Vault** | Cloud | Alternativa nativa das clouds. |

### Recomendação prática

- **Dev:** `.env` com prefixos por gateway:
  ```
  STRIPE_SECRET_KEY=sk_test_...
  ASAAS_API_KEY=...
  LEGACY_BANK_SOAP_USER=...
  LEGACY_BANK_SOAP_PASSWORD=...
  ```
- **Produção:** Secrets manager (Vault, AWS Secrets Manager, etc.) e variáveis injetadas no processo, sem nunca commitar credenciais.

### Princípios de segurança

1. **Nunca logar credenciais** — nem parcialmente.
2. **Princípio do menor privilégio** — cada gateway com credenciais restritas ao necessário.
3. **Rotação** — suportar troca de chaves sem downtime (ex.: ler de secrets manager no boot ou sob demanda).
4. **Segregação** — chaves de produção separadas de testes/sandbox.

### Configuração no NestJS

```typescript
// Cada adapter recebe config via ConfigService
@Injectable()
export class StripeGatewayAdapter implements PaymentGatewayPort {
  constructor(
    private readonly config: ConfigService,
  ) {
    // Chave vem de STRIPE_SECRET_KEY (env ou secrets manager)
    Stripe.config(this.config.get('STRIPE_SECRET_KEY'));
  }
}
```

O `ConfigModule` pode carregar de env ou de um loader customizado que busca em Vault/Secrets Manager.

---

## Resumo e trade-offs

| Aspecto              | Decisão principal                                      | Trade-off |
|----------------------|--------------------------------------------------------|-----------|
| Padrão               | Strategy + Adapter                                    | Mais classes e indireção, mas domínio limpo e fácil adicionar gateways. |
| Isolamento           | Módulos separados, portas no domínio                   | Curva de entendimento inicial maior. |
| Falhas parciais      | Idempotência + reconciliação + webhooks                | Jobs assíncronos e eventual consistency; não é forte o tempo todo. |
| Credenciais          | Env em dev, Secrets Manager em prod                    | Produção exige infra adicional para secrets. |

---

## Referências úteis

- [Stripe Idempotency](https://stripe.com/docs/api/idempotent_requests)
- [Asaas API](https://docs.asaas.com/)
- NestJS: `@nestjs/config`, `ConfigModule`
- Padrão Strategy e Adapter em aplicações NestJS
