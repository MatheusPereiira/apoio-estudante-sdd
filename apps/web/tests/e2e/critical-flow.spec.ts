/**
 * Teste E2E Playwright + axe-core (Tarefa T52 — RNF16, RNF20, CT03).
 * Valida o fluxo crítico: login demo -> painel ordenado por criticidade ->
 * detalhe da disciplina -> modal prévia de critérios (E30) -> reordenação (E23) ->
 * páginas públicas /termos e /ajuda + auditoria WCAG 2.1 AA.
 */
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function expectNoSeriousA11yViolations(page: import("@playwright/test").Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  const seriousOrCritical = results.violations.filter(
    (v) => v.impact === "critical" || v.impact === "serious"
  );
  expect(seriousOrCritical).toEqual([]);
}

test.describe("Fluxo crítico SDD — Plataforma de Apoio ao Estudante", () => {
  test("Login sintético @example.test -> Painel -> Disciplina (E30 + E23) + axe-core", async ({
    page,
  }) => {
    await page.goto("/login");
    await expectNoSeriousA11yViolations(page);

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
    await expectNoSeriousA11yViolations(page);

    // Abrir detalhes de Cálculo I para validar modal E30 e reordenação E23
    await page
      .locator("article", { hasText: "Cálculo I" })
      .getByRole("link", { name: /avaliações, simulador e histórico/i })
      .click();
    await expect(page).toHaveURL(/\/disciplinas\/.+/);
    await expect(page.getByRole("button", { name: /editar critérios/i })).toBeVisible();

    // Testar modal de prévia de critérios (E30)
    await page.getByRole("button", { name: /editar critérios/i }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("button", { name: /ver prévia do impacto/i }).click();
    await expect(page.getByText(/Comparativo: Antes vs\. Depois/i)).toBeVisible();
    await expectNoSeriousA11yViolations(page);
    await page.getByRole("button", { name: /cancelar/i }).click();
    await expect(page.getByRole("dialog")).not.toBeVisible();

    // Testar reordenação de avaliações (E23) se houver botão disponível
    const moveDownBtn = page.getByRole("button", { name: /mover .* para baixo/i }).first();
    if (await moveDownBtn.isVisible()) {
      await moveDownBtn.click();
      await expect(page.getByText(/ordem das avaliações atualizada/i)).toBeVisible();
    }
  });

  test("Páginas públicas /termos e /ajuda carregam sem violações WCAG 2.1 AA", async ({
    page,
  }) => {
    await page.goto("/termos");
    await expect(
      page.getByRole("heading", { name: /Termos de Uso e Política de Privacidade/i })
    ).toBeVisible();
    await expectNoSeriousA11yViolations(page);

    await page.goto("/ajuda");
    await expect(
      page.getByRole("heading", { name: /Como funcionam os cálculos das suas notas/i })
    ).toBeVisible();
    await expectNoSeriousA11yViolations(page);
  });
});
