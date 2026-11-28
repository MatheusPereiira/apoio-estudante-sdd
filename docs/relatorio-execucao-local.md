# Relatório Completo de Execução e Homologação Local

> **Projeto:** `apoio-estudante-sdd` (`spec-v1.1.0`)
> **Data:** 28/11/2026
> **Conformidade:** Regras da Constituição `C1–C8` (`AGENTS.md`) mantidas integralmente.

---

## 1. Resumo dos Comandos Executados

| Etapa | Comando Executado | Resultado | Detalhes |
|---|---|---|---|
| **Instalação do `pnpm`** | `npm install -g pnpm` | Passou | Instalado `pnpm v12.23.0` no ambiente Node `v22.22.3` |
| **Dependências do monorepo** | `pnpm install` | Passou | Workspace sincronizado (`340` pacotes base + dependências E2E) |
| **Prisma Client** | `pnpm db:generate` | Passou | Prisma Client `v6.19.3` gerado em `node_modules/.pnpm/@prisma+client...` |
| **Análise Estática (Lint)** | `pnpm lint` | Passou | `eslint .` sem erros (incluindo regra anti-float `sdd/no-native-float-math` — `C2`) |
| **Tipagem Strict** | `pnpm typecheck` | Passou | `11/11` alvos (`tsc --noEmit`) aprovados |
| **Testes Unitários, Integração e Evals** | `pnpm test` | Passou | `@app/domain`: `27` testes; `@app/infrastructure`: `5` testes; `@app/harness`: `5` evals (`EV01–EV04`) |
| **Build de Produção** | `pnpm build` | Passou | `7/7` pacotes (`next build` concluído) |
| **Dependências E2E em `@app/web`** | `pnpm --filter @app/web add -D @playwright/test @axe-core/playwright` | Passou | Instalados `@playwright/test@1.65.1` e `@axe-core/playwright@4.14.1` |
| **Navegadores Playwright** | `pnpm --filter @app/web exec playwright install chromium webkit` | Passou (com aviso) | Chromium e WebKit baixados; host sem `libavif13` para rodar WebKit |
| **Healthcheck Local** | `GET http://localhost:3100/api/v1/health` | Passou | HTTP `200` — `{"status":"ok","versao":"1.1.0","commit":"local","banco":"ok","horario":"2026-11-28T21:25:18.681Z"}` |
| **E2E + Acessibilidade WCAG 2.1 AA** | `BASE_URL=http://localhost:3100 pnpm --filter @app/web test:e2e --project=chromium` | Passou | `1 passed` (`5.2s`); **`0` violações `critical`/`serious`** no `axe-core` em `/login` e `/periodos/*/painel` |
| **Benchmark Concorrente Local** | Script Node (`200` reqs, `50` VUs em `http://localhost:3100/api/v1/health`) | Passou (Parcial) | `200/200` HTTP `200`; `p95 = 405,11 ms`, `p99 = 563,13 ms` |

---

## 2. Arquivos Criados e Modificados

| Arquivo | Ação | O que foi feito |
|---|---|---|
| [`apps/web/package.json`](../apps/web/package.json) | Modificado | Adicionados `@playwright/test` e `@axe-core/playwright` em `devDependencies` e script `"test:e2e": "playwright test"` |
| [`apps/web/playwright.config.ts`](../apps/web/playwright.config.ts) | Criado | Configurado Playwright para `tests/e2e` com projetos `chromium` e `webkit`, `baseURL` padrão `http://localhost:3100` e `webServer` (`next start -p 3100 -H 127.0.0.1`) |
| [`apps/web/tests/e2e/critical-flow.spec.ts`](../apps/web/tests/e2e/critical-flow.spec.ts) | Modificado | Corrigida ambiguidade de seletores (*strict mode*) usando `getByRole("heading", ...)` e `.first()`; adicionada auditoria `@axe-core/playwright` (WCAG 2.1 AA) em `/login` e `/periodos/*/painel` |
| [`docs/release-evidence-v1.0.0.md`](./release-evidence-v1.0.0.md) | Criado | Preenchida §1 com a equipe (**Matheus Pereira, André, Flávio e Wdson**), gates (§2), conformidade `C1–C8` (§3) e resultados reais da homologação local (§5) |
| [`docs/budget-and-changes.md`](./budget-and-changes.md) | Modificado | Adicionada linha de identificação da equipe (**Matheus Pereira, André, Flávio e Wdson**) no cabeçalho |
| [`pnpm-lock.yaml`](../pnpm-lock.yaml) | Modificado | Atualizado automaticamente pela instalação de `@playwright/test` e `@axe-core/playwright` |

---

## 3. Pontos de Atenção / Pendências do Ambiente Host

1. **Porta `3000` ocupada no host:** A porta `3000` estava em uso por uma instância local do Grafana (`EADDRINUSE`), motivo pelo qual a homologação local rodou na porta `3100` (`http://localhost:3100`).
2. **WebKit no Playwright:** O binário do WebKit foi baixado, porém o sistema operacional não possui `libavif13`. Para habilitar o projeto `webkit`, execute:
   ```bash
   sudo apt-get install libavif13
   ```
3. **`k6` não instalado:** Como o binário `k6` não estava disponível no host, a medição local de concorrência (`50` VUs) foi feita via script Node em `/api/v1/health`.
4. **Rollback / PITR em Nuvem (`T53`):** Não executado nesta rodada 100% local por depender de ambiente externo (Vercel / Neon).
5. **Arquivos Protegidos (`C5`):** `.env*`, `docs/constitution.md`, `.github/workflows/**` e `harness/policies/**` não foram alterados.
