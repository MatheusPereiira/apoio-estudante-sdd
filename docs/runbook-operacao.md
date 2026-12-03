# Runbook Operacional e do Harness (`docs/runbook-operacao.md` — `T46`)

> **Projeto:** Plataforma de Apoio ao Estudante Universitário (`apoio-estudante-sdd`)
> **Versão da Spec:** `spec-v1.1.0` · **Conformidade:** Constituição `C1–C8` (`RNF04`, `RNF05`, `RNF19`, `T46`, `T53`)
> **Escopo:** Operação da Aplicação Web/API (Visão A) e do Harness Multi-LLM (Visão B)

---

## 1. Visão Geral da Topologia e Variáveis Críticas

| Camada | Serviço / Componente | Região / Modo | Observação |
|---|---|---|---|
| **Web + API REST** | Next.js 15 App Router (`@app/web`) | Vercel (`gru1`) ou local (`:3000`) | 35 endpoints `/api/v1/*`, headers de segurança + CSRF |
| **Banco de Dados** | PostgreSQL 16 + Prisma (`@app/db`) | Neon (`sa-east-1`) ou Docker local | Fallback automático para `InMemoryAppRepository` quando `DATABASE_URL` está ausente |
| **Rate Limit / Cache** | Upstash Redis (ou memória local) | Serverless | Bloqueio `423` após 5 falhas de login (`CT05`) |
| **Observabilidade** | Pino JSON (sem PII) + Sentry (`sendDefaultPii: false`) | Contínuo | `X-Trace-Id` propagado em todas as respostas HTTP |
| **Harness de IA** | LangGraph / Roteador `M1`/`M2`/`M3` (`harness/`) | Sandbox / CI | `PathGuard`, `PiiAndSecretScanner`, `BudgetCircuitBreaker` |

### Variáveis de Ambiente Obrigatórias em Staging / Produção

- `DATABASE_URL`: string PostgreSQL 16 com usuário de aplicação (sem permissão DDL).
- `DIRECT_URL`: string direta usada exclusivamente nas migrações (`pnpm db:migrate`).
- `JWT_SECRET`: segredo criptográfico com no mínimo 32 bytes aleatórios.
- `IP_HASH_SALT`: salt aleatório para anonimização de IP em logs e auditoria (`C4`).
- `UPSTASH_REDIS_REST_URL` e `UPSTASH_REDIS_REST_TOKEN` (opcionais em ambiente local).
- `SENTRY_DSN` (opcional em ambiente local; sempre com `sendDefaultPii: false`).

---

## 2. Verificação de Saúde e Diagnóstico Rápido

### 2.1 Healthcheck (`GET /api/v1/health`)

```bash
curl -sS -i http://localhost:3000/api/v1/health
```

**Resposta esperada (HTTP `200`):**

```json
{
  "status": "ok",
  "versao": "1.1.0",
  "commit": "local",
  "banco": "ok",
  "horario": "2026-12-03T12:00:00.000Z"
}
```

### 2.2 Triagem de Falhas Comuns

| Sintoma | Causa Provável | Ação Imediata |
|---|---|---|
| `GET /api/v1/health` retorna `503` com `"banco": "erro"` | Indisponibilidade ou credencial inválida no Neon/PostgreSQL | Validar `DATABASE_URL`, status do branch no Neon e pool de conexões |
| Pico de `423 Locked` no `/api/v1/auth/login` | Tentativa de força bruta ou erro de senha repetido (5x) | Confirmar logs por `traceId` sem PII; bloqueio expira automaticamente após a janela configurada |
| Respostas `403` em mutações (`POST`/`PUT`/`PATCH`/`DELETE`) | Ausência ou divergência do cookie/header CSRF (`x-csrf-token`) | Confirmar domínio do cookie, HTTPS e renovação de sessão via `/api/v1/auth/refresh` |
| Erro `500` em cálculo de disciplina | Regressão no domínio ou dados corrompidos | Conferir `traceId` no Sentry/logs e executar rollback (§3) |

---

## 3. Procedimento de Rollback em Menos de 5 Minutos (`C8` / `T53`)

Todas as migrações de banco seguem o padrão **expand-only** (compatíveis com a versão `N-1` da aplicação), permitindo reverter o deploy web sem downtime imediato.

### Passo a passo (Vercel — meta `< 5 min`)

1. **Identificar o incidente** via alerta de uptime (`/api/v1/health`) ou pico de erros `5xx` no Sentry.
2. **Acessar Vercel → Deployments** do projeto `apoio-estudante-sdd`.
3. **Localizar o último deployment saudável (`Ready`)** da release anterior.
4. **Clicar em `...` → `Promote to Production`** (ou via CLI: `vercel promote <deployment-url>`).
5. **Validar a recuperação imediatamente:**
   - `GET https://<dominio>/api/v1/health` retornando HTTP `200` e `"banco": "ok"`.
   - Executar fumaça E2E contra o ambiente (`BASE_URL=https://<dominio> pnpm --filter @app/web test:e2e --project=chromium`).
6. **Registrar o incidente** (horário de início, duração do rollback, `traceId` e causa raiz) antes de preparar o hotfix em branch dedicada.

---

## 4. Restauração Point-in-Time Recovery — PITR (`RNF05` / `T53`)

O Neon PostgreSQL 16 mantém histórico PITR de **7 dias** para recuperação contra exclusão acidental ou corrupção lógica.

1. **Parar escritas destrutivas** (se aplicável, reverter primeiro o deploy web conforme §3).
2. **Criar branch efêmero de recuperação no Neon:**
   - Em **Neon Console → Branches → Create Branch**, selecionar o branch `main` e escolher **Time** (timestamp imediatamente anterior ao incidente).
3. **Validar integridade no branch efêmero:**
   - Conferir contagem de tabelas críticas (`usuario`, `periodo_letivo`, `disciplina`, `avaliacao`, `historico_nota`) e integridade da trigger `trg_validar_soma_pesos`.
4. **Promover ou restaurar:**
   - Atualizar `DATABASE_URL` / `DIRECT_URL` na Vercel (ou usar a função *Restore* do Neon sobre o branch alvo) e validar `GET /api/v1/health` retornando HTTP `200`.
5. **Documentar a evidência** de data/hora, RPO e tempo total de restauração em `docs/release-evidence-v1.0.0.md`.

---

## 5. Operação do Harness Multi-LLM (`harness/`)

O harness opera com três modelos segregados por papel (`M1: gpt-5` arquitetura/spec, `M2: claude-sonnet-4-5` código/testes, `M3: gemini-2.5-flash` triagem/resumo).

### 5.1 Retomada de Checkpoint

- Caso uma execução seja interrompida por erro transitório de rede ou limite de iterações, inspecione o estado salvo do ciclo (`Txx`, etapa atual e artefatos validados) e retome a partir do último gate determinístico verde (`lint` → `typecheck` → `test` → `build`).
- Nunca pule gates determinísticos para forçar aprovação.

### 5.2 Fallback de Provedor (`M2 → M3` / `M1`)

- Em caso de indisponibilidade ou `429 Rate Limit` do provedor de `M2`, roteie tarefas de triagem e análise de logs para `M3` (`gemini-2.5-flash`) e reserve `M1` (`gpt-5`) apenas para revisão arquitetural ou bloqueios críticos.
- Reexecute obrigatoriamente `pnpm test:harness` (`EV01–EV04`) após qualquer ajuste de roteamento.

### 5.3 Rotação de Chaves LLM e Segredos

1. Gerar nova chave no console do respectivo provedor (`OpenAI`, `Anthropic` ou `Google AI`).
2. Atualizar o *Secret* correspondente no GitHub Actions / ambiente de execução (nunca commitar em `.env*` — regra `C4`/`C5`).
3. Executar a suíte de evals (`pnpm --filter @app/harness test`) para validar funcionamento.
4. Revogar a chave antiga no provedor imediatamente após confirmação.

### 5.4 Disparo do `BudgetCircuitBreaker`

- Se o disjuntor de orçamento bloquear uma execução por atingir o teto de tokens/custo da tarefa:
  1. Verificar o motivo do loop no log do ciclo (ex.: teste falhando repetidamente sem mudança de hipótese).
  2. Acionar `M3` para resumir o erro de forma concisa em vez de reenviar logs brutos.
  3. Somente após aprovação humana (FDE / AI Engineer), reiniciar a tarefa com escopo reduzido.

---

## 6. Resposta a Incidentes de Segurança (`C3` / `C4`)

- **Suspeita de vazamento de `JWT_SECRET`:** rotacionar `JWT_SECRET` imediatamente na Vercel; todas as sessões ativas serão invalidadas e exigirão novo login.
- **Suspeita de exposição de dados entre contas (IDOR):** congelar releases, executar `pnpm test:idor` (`CT04`), auditar a rota afetada garantindo filtro obrigatório por `usuarioId` e retorno HTTP `404` (`NAO_ENCONTRADO`).
- **Suspeita de PII em logs/repositório:** executar scanner (`PiiAndSecretScanner` / `gitleaks`), remover a ocorrência e rotacionar qualquer credencial exposta.

---

## 7. Checklist Rápido de Verificação Local Pré-Release

```bash
pnpm install
pnpm db:generate
pnpm lint
pnpm typecheck
pnpm --filter @app/domain test:coverage
pnpm test
pnpm build
pnpm --filter @app/web test:e2e --project=chromium
```
