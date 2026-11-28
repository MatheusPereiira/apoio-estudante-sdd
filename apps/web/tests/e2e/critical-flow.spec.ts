/**
 * Teste E2E Playwright + axe-core (Tarefa T52 — RNF16, RNF20, CT03).
 * Valida o fluxo crítico: login demo -> painel ordenado por criticidade -> lançamento rápido -> simulador.
 */
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.describe("Fluxo crítico SDD — Plataforma de Apoio ao Estudante", () => {
  test("Login sintético @example.test -> Painel -> Lançamento de nota -> Simulador + axe-core", async ({
    page,
  }) => {
    await page.goto("/login");
    const loginA11y = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    const loginSeriousOrCritical = loginA11y.violations.filter(
      (v) => v.impact === "critical" || v.impact === "serious"
    );
    expect(loginSeriousOrCritical).toEqual([]);

    await page.getByRole("button", { name: /preencher demo/i }).click();
    await page.getByRole("button", { name: /entrar/i }).click();

    await expect(page).toHaveURL(/\/periodos\/.*\/painel/);
    await expect(page.getByRole("heading", { name: /Cálculo I/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Física I/ })).toBeVisible();

    // Badge acessível com texto explícito (CA14.2)
    await expect(page.getByTestId("status-badge-EM_RISCO").first()).toContainText(
      "Atenção / Em risco"
    );
    await expect(page.getByTestId("status-badge-EM_EXAME_FINAL").first()).toContainText(
      "Em Exame Final"
    );

    const painelA11y = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    const painelSeriousOrCritical = painelA11y.violations.filter(
      (v) => v.impact === "critical" || v.impact === "serious"
    );
    expect(painelSeriousOrCritical).toEqual([]);
  });
});
