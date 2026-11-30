/**
 * Varredura automática de acessibilidade (axe-core, critérios WCAG 2.x A/AA),
 * nos temas claro e escuro, com conteúdo carregado. Falha em violações sérias ou críticas.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { openWithDemo } from './helpers';

async function scan(page: Page) {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  return r.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => v.id + ' (' + v.impact + '): ' + v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | '));
}

for (const theme of ['light', 'dark'] as const) {
  test.describe('acessibilidade — tema ' + theme, () => {
    test.skip(({ browserName }) => browserName !== 'chromium', 'axe roda uma vez, no Chromium');
    test.beforeEach(async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem('colorlab-theme', t), theme);
    });

    test('início e sobre', async ({ page }) => {
      for (const h of ['#/', '#/sobre']) {
        await page.goto(h);
        expect(await scan(page), h).toEqual([]);
      }
    });

    test('estúdio com imagem e painéis', async ({ page }) => {
      await openWithDemo(page, '#/estudio');
      expect(await scan(page)).toEqual([]);
      for (const tab of ['Propriedades', 'Composição', 'Linear × afim × não linear']) {
        await page.getByRole('tab', { name: tab }).click();
        expect(await scan(page), tab).toEqual([]);
      }
    });

    test('simulador com imagem', async ({ page }) => {
      await openWithDemo(page, '#/simulador');
      expect(await scan(page)).toEqual([]);
    });

    test('desafio: configuração e placa', async ({ page }) => {
      await page.goto('#/desafio');
      expect(await scan(page)).toEqual([]);
      await page.getByRole('button', { name: 'Começar' }).click();
      await expect(page.locator('.plate-canvas')).toBeVisible();
      expect(await scan(page)).toEqual([]);
    });
  });
}
