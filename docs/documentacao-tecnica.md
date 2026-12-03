# Documentação Técnica — Plataforma de Apoio ao Estudante Universitário

> **Projeto:** `apoio-estudante-sdd` · **Versão da Spec:** `spec-v1.1.0` · **Data:** 03/12/2026
> **Arquitetura:** Monólito Modular TypeScript (`pnpm` + Turborepo + Next.js 15 + Prisma + PostgreSQL 16)
> **Conformidade:** Constituição `C1–C8` ([constitution.md](./constitution.md))

---

## 1. Visão Geral e Arquitetura

A **Plataforma de Apoio ao Estudante Universitário** é uma aplicação full-stack projetada com **Spec-Driven Development (SDD)** e **Agent Harness Engineering** para oferecer previsibilidade acadêmica com aritmética decimal exata, isolamento estrito por estudante (LGPD / Zero IDOR) e acessibilidade WCAG 2.1 AA.

### Diagrama de Arquitetura (Camadas e Fluxo de Dados)

```mermaid
flowchart TD
    User["Estudante (Browser Mobile / Desktop)"] --> Web["@app/web — Next.js 15 App Router"]
    Web --> API["API REST /api/v1/* (35 endpoints E01–E35)"]
    API --> Contracts["@app/contracts — Schemas Zod + RFC 9457"]
    API --> App["@app/application — Casos de Uso (usuarioId obrigatório)"]
    App --> Domain["@app/domain — Motor Puro decimal.js (Zero I/O)"]
    App --> Infra["@app/infrastructure — Auth, CSRF, Rate Limit, Logs Pino"]
    Infra --> Prisma["PrismaAppRepository (PostgreSQL 16 via @app/db)"]
    Infra --> Memory["InMemoryAppRepository (Fallback sem DATABASE_URL)"]
    Harness["harness/ — Multi-LLM M1/M2/M3 + Guardrails + Evals"] -.-> Web
```

### Princípios Arquiteturais Inegociáveis (`C1–C8`)

| Código | Princípio | Mecanismo de Garantia |
|---|---|---|
| **C1** | Spec como fonte da verdade | Requisitos `RFxx`/`RNxx`/`RNFxx` versionados em `docs/` e referenciados em commits |
| **C2** | Aritmética decimal exata no domínio | `decimal.js` em `packages/domain/src/**` + regra ESLint `sdd/no-native-float-math` |
| **C3** | Isolamento absoluto por estudante (Zero IDOR) | `usuarioId` obrigatório em todos os repositórios; recurso alheio retorna HTTP `404` (`CT04`) |
| **C4** | Zero PII ou segredos reais | Fixtures `@example.test`, Pino com redaction, `PiiAndSecretScanner` |
| **C5** | Fronteiras de escrita | Proteção de `.env*`, `docs/constitution.md`, `.github/workflows/**` e `harness/policies/**` |
| **C7** | Simplicidade arquitetural | Monólito modular sem serviços externos não justificados por ADR |
| **C8** | Rollback em `< 5 min` | Migrações expand-only + procedimento em [runbook-operacao.md](./runbook-operacao.md) |

---

## 2. Estrutura do Monorepo

| Pacote / Diretório | Nome NPM | Responsabilidade Principal |
|---|---|---|
| `packages/domain/` | `@app/domain` | Motor puro de cálculo acadêmico com `decimal.js` (Zero I/O), 12 estados de situação e testes de propriedades (`fast-check`). |
| `packages/contracts/` | `@app/contracts` | Schemas Zod compartilhados (`auth.ts`, `academico.ts`), `DomainError` (RFC 9457 Problem Details) e gerador OpenAPI 3.1. |
| `packages/db/` | `@app/db` | Schema Prisma (`schema.prisma`), migrações PostgreSQL 16 (7 tabelas, extensão `citext`, FKs compostas, trigger `trg_validar_soma_pesos`) e seed `@example.test`. |
| `packages/application/` | `@app/application` | Casos de uso (`AuthService`, `PeriodoService`, `DisciplinaService`, `AvaliacaoService`, `PainelService`) e interfaces de porta (`AppRepositoryPort`, `CryptoPort`). |
| `packages/infrastructure/` | `@app/infrastructure` | `PrismaAppRepository`, `InMemoryAppRepository` (fallback automático com seed demo), `NodeCryptoAdapter` (Argon2id + JWT HS256), CSRF double-submit, rate limiter, Pino logger e container singleton. |
| `apps/web/` | `@app/web` | Interface Next.js 15 App Router (Tailwind CSS, Lucide Icons), 35 endpoints REST (`/api/v1/*`), testes E2E Playwright + `@axe-core/playwright` e carga `k6`. |
| `harness/` | `@app/harness` | Roteador multi-LLM (`M1: gpt-5`, `M2: claude-sonnet-4-5`, `M3: gemini-2.5-flash`), `PathGuard`, `PiiAndSecretScanner`, `BudgetCircuitBreaker` e evals `EV01–EV04`. |
| `docs/` | — | Especificação SDD completa, ADRs, orçamento, evidências de release e runbook operacional. |

---

## 3. Motor de Cálculo Acadêmico (`@app/domain`)

Todo cálculo em `packages/domain/src/**` utiliza exclusivamente `Decimal` (`decimal.js`) para evitar imprecisões binárias (ex.: `0.1 + 0.2 !== 0.3`).

- **Escala e Pesos (`RN02`, `RN03`):** notas entre `0.00` e `10.00` (até 2 casas decimais); pesos `> 0` e `<= 100`, com soma máxima `100%`.
- **Configuração Completa (`RN04`):** `PONDERADA` exige soma de pesos `=== 100`; `SIMPLES` exige `>= 1` avaliação. Caso contrário, retorna `CONFIGURACAO_INCOMPLETA`.
- **Nota Pendente (`RN05`):** `nota === null` nunca é tratada como `0`; avaliações pendentes não entram na `mediaParcial`.
- **Arredondamento (`RN07`, `RN10`):**
  - Cálculos internos preservam precisão exata (`*Exata` serializada em string).
  - Exibição usa `ROUND_HALF_UP` conforme `casasDecimais` (`0`, `1` ou `2`).
  - `notaNecessaria` usa `ROUND_CEILING` (conservador) para garantir que atingir a nota exibida resulte em `mediaFinal >= alvo`.
- **Prova Substitutiva (`RN19`):** avalia todas as avaliações regulares com `elegivelSubstitutiva: true` e substitui a que maximiza o ganho ponderado `(notaSub - nota_i) * peso_i`. Se o maior ganho for `<= 0`, mantém a nota original (garantia de não-prejuízo).
- **Exame Final (`RN20`, `RN21`):** elegível quando `notaMinimaExame <= mediaRegular < notaMinimaAprovacao` (padrão `4,0` a `5,9`). Média pós-exame: `(mediaRegular + notaExame) / 2 >= mediaAprovacaoExame` (padrão `5,0`) → `APROVADO_POS_EXAME`.
- **12 Estados de Situação (`RF15`):** `CONFIGURACAO_INCOMPLETA`, `SEM_NOTAS`, `EM_ANDAMENTO`, `EM_RISCO`, `APROVACAO_GARANTIDA`, `REPROVACAO_INEVITAVEL`, `AGUARDANDO_SUBSTITUTIVA`, `EM_EXAME_FINAL`, `APROVADO`, `APROVADO_POS_EXAME`, `REPROVADO` e `REPROVADO_POS_EXAME`.

---

## 4. API REST, Autenticação e Segurança (`/api/v1/*`)

A camada HTTP em `apps/web/src/app/api/v1/` expõe **35 endpoints (`E01`–`E35`)** padronizados por `withApiHandler` (`apps/web/src/lib/http.ts`):

| Grupo | Rotas Principais | Controles Aplicados |
|---|---|---|
| **Saúde (`E01`)** | `GET /api/v1/health` | Status da aplicação, versão `1.1.0` e conectividade com repositório |
| **Autenticação (`E02–E05`)** | `POST /auth/register`, `/login`, `/refresh`, `/logout` | Argon2id (`m=19 MiB, t=2, p=1`), JWT HS256 (`15m`), refresh rotativo (`7d`), bloqueio `423` após 5 falhas (`CT05`) |
| **Perfil e LGPD (`E06–E09`)** | `GET/PATCH/DELETE /me`, `GET /me/export` | Portabilidade JSON completa (`RF03`) e exclusão definitiva em cascata com confirmação |
| **Períodos (`E10–E14`, `E31`)** | `GET/POST /periodos`, `GET/PATCH/DELETE /periodos/[id]`, `GET /periodos/[id]/painel` | Isolamento por `usuarioId`, controle de concorrência otimista (`versao`), painel ordenado por criticidade |
| **Disciplinas (`E15–E19`, `E27–E30`, `E32–E35`)** | CRUD `/disciplinas`, `/desempenho`, `/nota-necessaria`, `/simulacoes`, `/previa-criterios`, `/substitutiva`, `/exame-final` | Prévia não persistida (`E30`), confirmação obrigatória `409` ao alterar critérios com notas (`RN12`), simulação sem persistência (`RN13`) |
| **Avaliações e Notas (`E20–E26`)** | CRUD `/avaliacoes`, `PUT /avaliacoes/ordem`, `PUT/DELETE /avaliacoes/[id]/nota`, `GET /avaliacoes/[id]/historico` | Reordenação atômica (`E23`), histórico imutável de alterações (`RN11`, rotas de edição/exclusão de histórico retornam `405`) |

### Cookies de Sessão e Correção HTTP Local vs. HTTPS Produção

Em `apps/web/src/lib/http.ts`, os cookies `access_token` (`HttpOnly`), `refresh_token` (`HttpOnly`, restrito a `/api/v1/auth`) e `csrf_token` (`HttpOnly: false` para double-submit no header `X-CSRF-Token`) utilizam `SameSite=Lax` e a função `isSecureRequest(req)`:

- Em **HTTPS** (`https://` ou header `x-forwarded-proto: https`, como na Vercel): grava `Secure: true`.
- Em **HTTP local** (`http://localhost:3000` ou IP de rede local `http://192.168.x.x:3000` mesmo rodando `next start` com `NODE_ENV=production`): grava `Secure: false`, evitando que navegadores descartem os cookies de sessão após o login e gerem erro `401 Não autenticado`.

### Padronização de Erros e Observabilidade

- Todas as falhas retornam `application/problem+json; charset=utf-8` (RFC 9457) com `type`, `title`, `status`, `detail`, `code` e `traceId`.
- Toda resposta inclui o cabeçalho `X-Trace-Id` e, quando aplicável, `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset` e `Retry-After`.
- Logs estruturados via Pino nunca registram senhas, tokens ou e-mails reais (`C4`).

---

## 5. Persistência e Banco de Dados (`@app/db`)

- **Modo PostgreSQL 16 (quando `DATABASE_URL` está definido):**
  - 7 tabelas definidas em `packages/db/prisma/schema.prisma`: `usuario`, `sessao`, `periodo_letivo`, `disciplina`, `avaliacao`, `historico_nota` e `auditoria_evento`.
  - Integridade defensiva: chaves estrangeiras compostas `(id, usuario_id)` para reforçar isolamento no banco e constraint trigger `trg_validar_soma_pesos` garantindo soma de pesos `<= 100`.
- **Modo Memória (padrão local sem `DATABASE_URL`):**
  - `createContainer()` instancia automaticamente `InMemoryAppRepository` e executa `seedDemoIfMemory()` uma única vez no singleton global (`globalThis.__apoioEstudanteContainer`), criando a conta demonstrativa com 1 período (`2026.2`) e 4 disciplinas em estados variados (`EM_EXAME_FINAL`, `EM_RISCO`, `CONFIGURACAO_INCOMPLETA` e `APROVADO`).

---

## 6. Interface Web (`@app/web`) e Acessibilidade

- **Rotas implementadas:**
  - Públicas: `/` (redirect para `/login`), `/login`, `/cadastro`, `/termos` (Termos de Uso e Política de Privacidade v`2026-11`), `/ajuda` (Guia Rápido e FAQ).
  - Autenticadas: `/periodos`, `/periodos/[periodoId]/painel`, `/disciplinas/[disciplinaId]`, `/perfil`.
- **Componentes chave:**
  - `Navbar.tsx`: barra fixa com navegação para Períodos, Ajuda, Perfil e Sair.
  - `StatusBadge.tsx`: badges acessíveis para os 12 estados de situação (`data-testid="status-badge-*"`).
  - `SimuladorPanel.tsx`: simulador *"E se?"* conectado a `POST /simulacoes` (`E29`).
  - `EditarCriteriosModal.tsx`: modal acessível (`role="dialog"`, fechamento com `Escape`) conectado a `POST /previa-criterios` (`E30`) para exibir o comparativo **Antes vs. Depois** antes de confirmar `PATCH /disciplinas/[id]` (`E18`).
  - Reordenação de avaliações (`E23`): botões ↑/↓ com `aria-label` descritivo conectados a `PUT /avaliacoes/ordem`.
- **Acessibilidade WCAG 2.1 AA:** alvos de toque mínimos de `44px`, contraste validado `>= 4,5:1` (incluindo ajuste do botão *"Salvar Exame"* para `bg-orange-700`, contraste `5,18:1`) e auditoria automatizada com `@axe-core/playwright` (`0` violações `critical`/`serious`).

---

## 7. Execução Local, Performance e Credenciais de Teste

### Instalação e Preparação

```bash
pnpm install
pnpm db:generate
```

> **Windows (PowerShell com política restrita a `.ps1`):** caso `pnpm` seja bloqueado pela ExecutionPolicy do PowerShell, utilize `pnpm.cmd` ou `corepack pnpm`.

### Modo Desenvolvimento vs. Modo Produção Local (Desempenho)

- **Desenvolvimento com hot-reload:** `pnpm dev` (`next dev`). No Windows, a primeira visita a cada rota compila módulos sob demanda (~1s–5s na 1ª abertura).
- **Produção local otimizada (recomendado para testes rápidos e demonstração):**
  ```bash
  pnpm --filter @app/web build
  pnpm --filter @app/web start
  ```
  As 18 rotas ficam pré-compiladas e respondem em poucos milissegundos em `http://localhost:3000`.

### Credenciais de Teste Local

- **Conta sintética demo oficial (`C4`):** `ana@example.test` / `SenhaForte2026`.
- **Atalho temporário de teste local:** `123` / `123` (mapeado na tela `/login` e na rota `POST /api/v1/auth/login` para a conta demo `ana@example.test`, mantendo `LoginSchema`, `SenhaForteSchema` e toda a suíte de segurança/testes intactos). *Remover este atalho antes de eventual publicação em produção externa.*

---

## 8. Verificação e Qualidade (Gates Determinísticos)

Resultados verificados na build atual (`03/12/2026`):

| Gate | Comando | Resultado |
|---|---|---|
| **Análise estática (inclui anti-float `C2`)** | `pnpm lint` | **Passou** (`0` erros) |
| **Tipagem strict** | `pnpm typecheck` | **Passou** (`11/11` alvos) |
| **Cobertura do domínio (`RNF14 >= 95%`)** | `pnpm --filter @app/domain test:coverage` | **Passou** (`27/27` testes; `95%` linhas / `96,42%` funções) |
| **Testes unitários, integração, IDOR e evals** | `pnpm test` | **Passou** (`37/37`: `@app/domain` 27, `@app/infrastructure` 5, `@app/harness` 5) |
| **Build de produção** | `pnpm build` | **Passou** (`7/7` pacotes; `18/18` rotas Next.js) |
| **E2E Playwright + WCAG 2.1 AA (`axe-core`)** | `pnpm --filter @app/web test:e2e --project=chromium` | **Passou** (`2/2` specs em `5,8s`; `0` violações `critical`/`serious`) |

---

## 9. Documentação Complementar no Repositório

- [constitution.md](./constitution.md) — Princípios constitucionais `C1–C8`
- [prd.md](./prd.md) — Requisitos funcionais (`RF01–RF15`), regras de negócio (`RN01–RN21`) e RNFs
- [architecture.md](./architecture.md) — Decisões arquiteturais e stack
- [data-model.md](./data-model.md) — Modelagem PostgreSQL 16 e DER
- [api-spec.md](./api-spec.md) — Especificação dos 35 endpoints REST (`E01–E35`)
- [runbook-operacao.md](./runbook-operacao.md) — Operação, rollback `< 5 min`, PITR e Harness
- [release-evidence-v1.0.0.md](./release-evidence-v1.0.0.md) — Evidências consolidadas de release
