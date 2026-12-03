# Evidências de Release `v1.0.0` (`release-evidence-v1.0.0.md`)

> **Projeto:** Plataforma de Apoio ao Estudante Universitário (`apoio-estudante-sdd`)
> **Versão da Spec:** `spec-v1.1.0` · **Data de Consolidação:** 03/12/2026
> **Ambiente Validado:** Homologação Local (`http://localhost:3000` / `:3100`)

---

## 1. Identificação da Equipe

| Integrante | Papel Principal | Escopo de Atuação |
|---|---|---|
| **Matheus Pereira** | FDE / Coordenação SDD | Especificação SDD (`C1`–`C8`), regras de negócio e critérios de aceite |
| **André** | Software Engineer | Domínio `@app/domain`, casos de uso e rotas `/api/v1/*` |
| **Flávio** | AI Engineer | Harness multi-LLM (`M1`/`M2`/`M3`), guardrails e suíte de evals (`EV01`–`EV04`) |
| **Wdson** | Platform / LLMOps Engineer | Prisma/PostgreSQL, CI/CD, E2E Playwright + `axe-core` e evidências de operação |

---

## 2. Gates Determinísticos Locais (`AGENTS.md` §4)

| Gate | Comando | Resultado | Observações |
|---|---|---|---|
| Dependências | `pnpm install` | Passou | Workspace sincronizado (`pnpm v12.23.0`) |
| Prisma Client | `pnpm db:generate` | Passou | Prisma Client `v6.19.3` gerado |
| Análise Estática | `pnpm lint` | Passou | `eslint .` (inclui regra anti-float `sdd/no-native-float-math` — `C2`) |
| Tipagem Strict | `pnpm typecheck` | Passou | `11/11` alvos (`tsc --noEmit`) |
| Testes Automatizados | `pnpm test` | Passou | `@app/domain` (`27` testes), `@app/infrastructure` (`5` testes), `@app/harness` (`5` evals `EV01`–`EV04`) |
| Build de Produção | `pnpm build` | Passou | `7/7` pacotes (`next build` concluído) |

---

## 3. Conformidade Constitucional (`C1`–`C8`)

- **C1 (Spec como Fonte da Verdade):** Documentação e testes alinhados à `spec-v1.1.0`.
- **C2 (Aritmética Decimal Exata):** Regra `sdd/no-native-float-math` aprovada sem violações em `packages/domain/src/**`.
- **C3 (Zero IDOR):** Suíte de integração `@app/infrastructure` aprovada (`5/5`).
- **C4 (Zero PII):** Fixtures e testes E2E utilizam exclusivamente `@example.test`.
- **C5 (Arquivos Protegidos):** `.env*`, `docs/constitution.md`, `.github/workflows/**` e `harness/policies/**` preservados intactos.

---

## 4. Artefatos de Homologação e Fechamento R4

- Configuração E2E: [playwright.config.ts](../apps/web/playwright.config.ts)
- Spec E2E + Acessibilidade: [critical-flow.spec.ts](../apps/web/tests/e2e/critical-flow.spec.ts)
- Modal de Prévia de Critérios (`E30` / `RF07`): [EditarCriteriosModal.tsx](../apps/web/src/components/EditarCriteriosModal.tsx)
- Reordenação de Avaliações (`E23` / `RF06`): [disciplinaId/page.tsx](../apps/web/src/app/(app)/disciplinas/[disciplinaId]/page.tsx)
- Termos de Uso e Privacidade (`T13` / `/termos`): [termos/page.tsx](../apps/web/src/app/termos/page.tsx)
- Guia Rápido e FAQ (`T42` / `/ajuda`): [ajuda/page.tsx](../apps/web/src/app/ajuda/page.tsx)
- Runbook Operacional e do Harness (`T46`): [runbook-operacao.md](./runbook-operacao.md)
- Orçamento e Mudanças: [budget-and-changes.md](./budget-and-changes.md)

---

## 5. Resultados em Homologação Local (`http://localhost:3000` / `:3100`)

| Verificação | Alvo / Comando | Resultado Real Obtido | Status |
|---|---|---|---|
| **Healthcheck (`GET /api/v1/health`)** | `http://localhost:3100/api/v1/health` (fallback local; porta `3000` ocupada pelo Grafana no host) | HTTP `200` — `{"status":"ok","versao":"1.1.0","commit":"local","banco":"ok","horario":"2026-11-28T21:25:18.681Z"}` | **Passou** |
| **Playwright + `@axe-core/playwright` (Chromium)** | `BASE_URL=http://localhost:3100 pnpm --filter @app/web test:e2e --project=chromium` | `1 passed` (`5.2s`); fluxo `/login` → `/periodos/*/painel`; **`0` violações `critical`/`serious`** WCAG 2.1 AA | **Passou** |
| **Playwright (WebKit)** | `pnpm --filter @app/web test:e2e --project=webkit` | Navegador baixado, porém execução bloqueada no host por ausência da dependência de sistema `libavif13` | **Bloqueado (Host)** |
| **Teste de Carga / Latência Local** | `k6` ausente no host; executado benchmark concorrente Node (`200` reqs, `50` VUs em `/api/v1/health`) | `200/200` HTTP `200`; `p95 = 405,11 ms`, `p99 = 563,13 ms` | **Parcial (Local)** |
| **Ensaio de Rollback / PITR (`T53`)** | Simulação em nuvem (Vercel / Neon PITR) | Não executado nesta rodada 100% local (sem deploy externo / `DATABASE_URL` Neon) | **Pendente (Staging Externo)** |
