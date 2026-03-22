# Exercício 2 — Resposta Completa

## 3. Como o bug de isolamento passou despercebido nos testes?

### Por que testes não pegaram o vazamento de dados

1. **Ambiente com poucos dados**
   - Em dev/staging há poucos usuários e poucas faturas.
   - O `find()` é rápido e não mostra lentidão.
   - Performance parece ok.

2. **Testes com um único usuário**
   - Testes com mock de `req.user.id` fixo ou sempre preenchido.
   - Nunca é testado o cenário em que `req.user` ou `req.user.id` é `undefined`.

3. **`undefined === undefined`**
   - Se o mock deixar `req.user.id` como `undefined` e existir fatura com `userId: null`/`undefined`, o filtro pode retornar essas faturas.
   - Em banco recém-criado, isso pode simplesmente não ocorrer, então o bug não aparece.

4. **Autenticação implícita**
   - Se a rota for protegida por middleware/guard em produção, mas os testes chamarem o controller direto sem `req.user`, o teste passa e o bug fica escondido.
   - Testes de integração que não sobem o guard ou não injetam o `user` no `req` podem estar validando o fluxo errado.

5. **Falta de testes de segurança**
   - Testes não cobrem cenários como:
     - Chamada sem token
     - Token inválido/expirado
     - Confirmação de que usuário A não vê dados de usuário B
   - Sem isso, vazamentos de dados entre usuários passam despercebidos.

---

## 4. Follow-up: 500 requisições simultâneas — estratégias de performance e estabilidade

### Abordagem 1: Cache com Redis

- Cachear a resposta por `userId` por um tempo curto (ex.: 30–60 s).
- Reduz hits ao banco em picos de tráfego.
- Usar chave tipo `faturas:userId:{id}` e invalidar ao criar/alterar fatura.

```typescript
// Exemplo de uso com cache
async listarPorUsuario(userId: string): Promise<Fatura[]> {
  const cacheKey = `faturas:${userId}`;
  const cached = await this.cacheManager.get<Fatura[]>(cacheKey);
  if (cached) return cached;

  const faturas = await this.faturaRepo.find({ where: { userId } });
  await this.cacheManager.set(cacheKey, faturas, 60); // 60 segundos
  return faturas;
}
```

### Abordagem 2: Rate limiting / throttling

- Usar `@nestjs/throttler` para limitar requisições por IP ou por `userId`.
- Evita sobrecarga de um único cliente.
- Ex.: 100 req/min por IP na rota de listagem.
- Já utilizei essa estrategia em um serviço com uma rota aberta que tinhamos e funcionou perfeitamente

### Abordagem 3: Paginação

- Usar `skip`/`take` ou cursor-based pagination.
- Evita carregar muitas faturas por requisição e melhora tempo de resposta.
- Reduz memória e tempo de consulta.

```typescript
async listarPorUsuario(userId: string, page = 1, limit = 20): Promise<PaginatedResult<Fatura>> {
  const [items, total] = await this.faturaRepo.findAndCount({
    where: { userId },
    skip: (page - 1) * limit,
    take: limit,
    order: { created_at: 'DESC' },
  });
  return { items, total, page, totalPages: Math.ceil(total / limit) };
}
```

### Abordagem 4: Connection pool e índices

- Índice em `(userId, created_at)` na tabela de faturas para as consultas mais usadas.
- Configurar connection pool do banco de forma adequada para alta concorrência.

---

**Resumo:** As principais mudanças são: filtro no banco em vez de em memória, guard de autenticação obrigatório, lógica no service e paginação/cache/rate limit para lidar com picos de tráfego.
