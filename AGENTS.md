# AGENTS.md — Instruções Operacionais para Agentes de IA

Este arquivo define o contexto arquitetural, as restrições invioláveis e os comandos de verificação da **Plataforma de Apoio ao Estudante Universitário** (`apoio-estudante-sdd`, Spec `v1.1.0`). Leia estas instruções integralmente antes de planejar, editar arquivos ou executar comandos.

---

## 1. Visão Geral e Estrutura do Monorepo

Monorepo TypeScript gerenciado com **pnpm** e **Turborepo** (Monólito Modular):

- `packages/domain/` (`@app/domain`): Motor puro de cálculo acadêmico. **Zero I/O**. Usa `decimal.js` obrigatoriamente.
- `packages/contracts/` (`@app/contracts`): Schemas Zod compartilhados (front/back), erros `DomainError` (RFC 9457 Problem Details) e gerador OpenAPI 3.1.
- `packages/db/` (`@app/db`): Schema Prisma (`schema.prisma`), migrações PostgreSQL 16 (extensão `citext`, FKs compostas `(id, usuario_id)`, trigger `trg_validar_soma_pesos`) e seed sintético.
- `packages/application/` (`@app/application`): Casos de uso (`AuthService`, `PeriodoService`, `DisciplinaService`, `AvaliacaoService`, `PainelService`) e interfaces de repositório (`AppRepositoryPort`).
- `packages/infrastructure/` (`@app/infrastructure`): Implementações `PrismaAppRepository` e `InMemoryAppRepository` (fallback automático sem `DATABASE_URL`), Argon2id (`hash-wasm`), JWT (`jose`), CSRF double-submit, rate limiter e logger Pino sem PII.
- `apps/web/` (`@app/web`): Next.js 15 (App Router), 35 endpoints REST em `/api/v1/*` (`E01`–`E35`), UI mobile-first WCAG 2.1 AA em `pt-BR`, testes E2E Playwright + `axe-core` (`tests/e2e/`) e carga k6 (`tests/perf/`).
- `harness/`: Orquestrador multi-LLM (`M1: gpt-5`, `M2: claude-sonnet-4-5`, `M3: gemini-2.5-flash`), guardrails (`PathGuard`, `PiiAndSecretScanner`, `BudgetCircuitBreaker`) e suíte de evals (`EV01`–`EV04`).
- `docs/`: Especificação SDD versionada (`constitution.md`, `prd.md`, `architecture.md`, `data-model.md`, `api-spec.md`, `tasks.md`, `test-plan.md`, `release-evidence-v1.0.0.md`, `runbook-operacao.md`).

---

## 2. Regras Invioláveis (Constituição C1–C8)

Qualquer alteração que viole os princípios abaixo será bloqueada pelos gates determinísticos ou na revisão de PR:

1. **C1 — Spec é a Fonte da Verdade:** Nunca altere regras de negócio sem consultar e referenciar o requisito (`RFxx`, `RNxx`, `RNFxx`), a tarefa (`Txx`) e a versão `spec-v1.1.0` nas mensagens de commit (padrão Conventional Commits, ex.: `feat(web): adicionar modal previa criterios E30 (T35, RF07)`).
2. **C2 — Aritmética Decimal Exata no Domínio:** Em `packages/domain/src/**`, é **estritamente proibido** usar ponto flutuante nativo (`number`) para cálculos de notas, pesos, médias, substitutiva, exame final ou nota necessária. Use sempre `Decimal` (`decimal.js`). Arredondamento `HALF_UP` apenas na exibição (`RN07`); `CEILING` para nota necessária (`RN10`). A regra ESLint `sdd/no-native-float-math` bloqueia o build em caso de violação.
3. **C3 — Isolamento Absoluto por Estudante (Zero IDOR):** Todo método de repositório e caso de uso acadêmico exige `usuarioId` obrigatório (`RN01`). Tentativas de acesso a recursos de outro usuário **devem** retornar HTTP `404` (`NAO_ENCONTRADO`), nunca `403`.
4. **C4 — Zero PII ou Segredos Reais:** Nunca insira e-mails reais, CPFs, tokens ou credenciais no código, logs ou prompts. Fixtures e seeds devem usar exclusivamente o domínio `@example.test` (ex.: `ana@example.test`, `bruno@example.test`).
5. **C5 — Fronteiras de Escrita (Arquivos Protegidos):** Nunca modifique `.env*`, `docs/constitution.md`, `.github/workflows/**` ou `harness/policies/**` sem autorização humana explícita.
6. **C7 — Simplicidade Arquitetural:** Não adicione novos provedores de IA, filas externas, ORMs ou microsserviços sem um ADR aprovado em `docs/adr/`.

---

## 3. Regras de Negócio Críticas de Cálculo (Resumo Rápido)

- **Escala e Validação (`RN02`, `RN03`):** Notas de `0.00` a `10.00` (até 2 casas); pesos `> 0` e `<= 100` (soma máxima `100`).
- **Configuração Completa (`RN04`):** `PONDERADA` exige soma de pesos `=== 100`; `SIMPLES` exige `>= 1` avaliação. Caso contrário: `CONFIGURACAO_INCOMPLETA`.
- **Nota Pendente (`RN05`):** `nota === null` não é zero; não entra na `mediaParcial`.
- **Prova Substitutiva (`RN19`):** Substitui a avaliação elegível (`elegivelSubstitutiva: true`) que maximiza o ganho ponderado `(notaSub - nota_i) * peso_i`. Se o ganho for `<= 0`, mantém a nota original (nunca prejudica o estudante).
- **Exame Final (`RN20`, `RN21`):** Se `notaMinimaExame <= mediaRegular < notaMinimaAprovacao` (padrão `4.0` a `5.9`), entra em `EM_EXAME_FINAL`. Pós-exame: `(mediaRegular + notaExame) / 2 >= mediaAprovacaoExame` (padrão `5.0`) → `APROVADO_POS_EXAME`.
- **Histórico Imutável (`RN11`):** Toda criação, edição ou remoção de nota grava `historico_nota` na mesma transação. Rotas de edição/exclusão de histórico retornam `405`.

---

## 4. Comandos de Verificação (Gates Determinísticos)

Execute estes comandos na ordem abaixo sempre que alterar código:

```bash
# 1. Instalar dependências e gerar Prisma Client
pnpm install
pnpm db:generate

# 2. Análise estática (inclui regra anti-float C2) e tipagem strict (11/11 alvos)
pnpm lint
pnpm typecheck

# 3. Cobertura do motor de cálculo (exige >= 95% de linhas em @app/domain - RNF14)
pnpm --filter @app/domain test:coverage

# 4. Suíte completa: integração, Zero IDOR (CT04), Auth/CSRF (CT05), rotas API e Evals (EV01-EV04)
pnpm test

# 5. Build de produção (Next.js 15 + pacotes internos)
pnpm build
```

### Comandos de Validação E2E, Acessibilidade e Carga (Staging / Local)

```bash
# Testes E2E Playwright + auditoria WCAG 2.1 AA (@axe-core/playwright - RNF16)
pnpm --filter @app/web test:e2e

# Teste de carga k6 (50 VUs, volume máximo RN14: p95 leitura < 300ms, escrita < 500ms)
k6 run -e BASE_URL=http://localhost:3000 apps/web/tests/perf/load-test.js
```

---

## 5. Checklist de Fechamento da Entrega Final (R4)

Ao atuar neste repositório para finalizar a entrega `v1.0.0`, siga esta sequência:

1. **Validar Gates Locais:** Rodar `pnpm lint && pnpm typecheck && pnpm test && pnpm build` e corrigir eventuais erros de tipagem, importação ou asserção nos novos arquivos de UI (`/termos`, `/ajuda`, modal `E30`, reordenação `E23`) e testes (`api-routes.spec.ts`, `critical-flow.spec.ts`).
2. **Validar Banco e Staging:** Com `DATABASE_URL` configurado (PostgreSQL 16 / Neon), validar `pnpm db:migrate`, `pnpm db:seed` e `GET /api/v1/health` retornando HTTP `200`.
3. **Consolidar Evidências:** Preencher os resultados reais obtidos em `docs/release-evidence-v1.0.0.md` e manter `docs/runbook-operacao.md` atualizado.
4. **Contingência MR-01 (Apenas se solicitado):** Caso seja solicitada a implementação da mudança de requisito de frequência (`MR-01` em `docs/tasks.md` §8.1), adicionar `carga_horaria_aulas`, `faltas_registradas` e `frequencia_minima_pct` com precedência de `REPROVADO_POR_FALTA` (< 75% de presença) no `@app/domain` e endpoint `PUT /api/v1/disciplinas/{id}/faltas`.