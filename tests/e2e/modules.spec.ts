import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { canvasPixel, clickImage, openWithDemo, pngSize, trackErrors, waitIdle } from './helpers';

// pixel do retângulo vermelho puro na demonstração "Espectro" (faixa inferior, 1ª coluna)
const RED = { u: 0.05, v: 0.85 };
// pixel do retângulo amarelo (6ª coluna)
const YELLOW = { u: 0.61, v: 0.85 };

test.describe('navegação', () => {
  test('todas as páginas carregam sem erros no console', async ({ page }) => {
    const errors = trackErrors(page);
    const pages: [string, RegExp][] = [
      ['#/', /ColorLab/],
      ['#/estudio', /Estúdio de Filtros/],
      ['#/simulador', /Simulador de Daltonismo/],
      ['#/desafio', /Desafio das Cores/],
      ['#/sobre', /Sobre o ColorLab/],
    ];
    for (const [hash, title] of pages) {
      await page.goto(hash);
      await expect(page.locator('h1')).toHaveText(title);
    }
    expect(errors).toEqual([]);
  });

  test('respeita prefers-reduced-motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('#/');
    const d = await page.locator('.module-card').first().evaluate((el) => parseFloat(getComputedStyle(el).transitionDuration));
    expect(d).toBeLessThan(0.01);
  });

  test('tema escuro persiste após recarregar', async ({ page }) => {
    await page.goto('#/');
    const start = await page.evaluate(() => document.documentElement.dataset.theme);
    await page.locator('.header .icon-btn').click();
    const after = await page.evaluate(() => document.documentElement.dataset.theme);
    expect(after).not.toBe(start);
    await page.reload();
    expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe(after);
  });
});

test.describe('Estúdio de Filtros', () => {
  test('cada filtro produz o resultado matemático esperado', async ({ page }) => {
    const errors = trackErrors(page);
    await openWithDemo(page, '#/estudio');
    const before = await canvasPixel(page, 'before', YELLOW.u, YELLOW.v);
    const [r, g, b] = before;
    const gray = Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b);
    const cases: [string, number[]][] = [
      ['Vermelho', [r, 0, 0]],
      ['Verde', [0, g, 0]],
      ['Azul', [0, 0, b]],
      ['Cinza', [gray, gray, gray]],
      ['Negativo', [255 - r, 255 - g, 255 - b]],
      ['Sépia', [
        Math.min(255, Math.round(0.393 * r + 0.769 * g + 0.189 * b)),
        Math.min(255, Math.round(0.349 * r + 0.686 * g + 0.168 * b)),
        Math.min(255, Math.round(0.272 * r + 0.534 * g + 0.131 * b)),
      ]],
    ];
    for (const [name, expected] of cases) {
      await page.getByRole('group', { name: 'Filtro' }).getByRole('button', { name, exact: true }).click();
      await expect.poll(async () => (await canvasPixel(page, 'after', YELLOW.u, YELLOW.v)).slice(0, 3), { message: name }).toEqual(expected);
    }
    expect(errors).toEqual([]);
  });

  test('intensidade 0% = imagem original', async ({ page }) => {
    await openWithDemo(page, '#/estudio');
    await page.getByLabel('Intensidade t').fill('0');
    const before = await canvasPixel(page, 'before', YELLOW.u, YELLOW.v);
    await expect.poll(() => canvasPixel(page, 'after', YELLOW.u, YELLOW.v)).toEqual(before);
  });

  test('inspetor de pixel mostra a conta do pixel clicado', async ({ page }) => {
    await openWithDemo(page, '#/estudio');
    await clickImage(page, RED.u, RED.v);
    const lines = page.locator('.calc-lines[aria-label="Conta passo a passo"] > div');
    await expect(lines).toHaveCount(3);
    await expect(lines.first()).toContainText('R′ = 0,2126·');
  });

  test('matriz personalizada com valores extremos: clipping sinalizado, entrada inválida marcada', async ({ page }) => {
    const errors = trackErrors(page);
    await openWithDemo(page, '#/estudio');
    await page.getByRole('group', { name: 'Filtro' }).getByRole('button', { name: 'Personalizada' }).click();
    await page.getByLabel('Peso de R na saída R').fill('10');
    await page.getByLabel('Peso de G na saída G').fill('-10');
    await waitIdle(page);
    await clickImage(page, YELLOW.u, YELLOW.v);
    await expect(page.getByText('foi limitado (clipping)', { exact: false })).toBeVisible();
    const after = await canvasPixel(page, 'after', YELLOW.u, YELLOW.v);
    expect(after.slice(0, 2)).toEqual([255, 0]); // 10·255 → 255 ; −10·255 → 0
    const field = page.getByLabel('Peso de B na saída B');
    await field.fill('abc');
    await expect(field).toHaveAttribute('aria-invalid', 'true');
    await field.fill('99');
    await expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(errors).toEqual([]);
  });

  test('propriedades: vale para cinza (linear) e falha para o negativo (afim)', async ({ page }) => {
    await openWithDemo(page, '#/estudio');
    await page.getByRole('tab', { name: 'Propriedades' }).click();
    await expect(page.getByText('a aditividade vale')).toBeVisible();
    await expect(page.getByText('a homogeneidade vale')).toBeVisible();
    await page.getByRole('group', { name: 'Filtro' }).getByRole('button', { name: 'Negativo' }).click();
    await expect(page.getByText('a aditividade NÃO vale')).toBeVisible();
    await expect(page.getByText('a homogeneidade NÃO vale')).toBeVisible();
  });

  test('composição: dobrar → metade gera pixels divergentes por clipping', async ({ page }) => {
    await openWithDemo(page, '#/estudio');
    await page.getByRole('tab', { name: 'Composição' }).click();
    await page.getByRole('button', { name: 'Clipping: dobrar → metade' }).click();
    const notice = page.locator('.notice', { hasText: 'pixels (' });
    await expect(notice).toBeVisible();
    const n = Number((await notice.locator('strong').first().innerText()).replace(/\D/g, ''));
    expect(n).toBeGreaterThan(0);
    await page.getByRole('button', { name: 'Ordem importa: vermelho → troca' }).click();
    await expect(page.getByText('não é comutativa')).toBeVisible();
  });

  test('exportação em PNG na resolução original', async ({ page }, info) => {
    test.skip(info.project.name === 'mobile', 'download coberto pelos perfis desktop');
    await openWithDemo(page, '#/estudio');
    const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Exportar PNG' }).click()]);
    const path = await download.path();
    expect(pngSize(readFileSync(path!))).toEqual({ width: 1200, height: 800 });
    await expect(page.getByText('resolução original')).toBeVisible();
  });

  test('arquivo que não é imagem mostra erro claro', async ({ page }) => {
    await page.goto('#/estudio');
    await page.locator('input[type=file]').setInputFiles({ name: 'notas.txt', mimeType: 'text/plain', buffer: Buffer.from('oi') });
    await expect(page.getByText('não é uma imagem')).toBeVisible();
  });

  test('teclado: setas escolhem pixel e movem a divisória', async ({ page }, info) => {
    test.skip(info.project.name === 'mobile', 'teclado físico');
    await openWithDemo(page, '#/estudio');
    await page.locator('.compare').focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('.calc-lines[aria-label="Conta passo a passo"]')).toBeVisible();
    const knob = page.getByRole('slider', { name: 'Divisória entre original e resultado' });
    await knob.focus();
    await page.keyboard.press('End');
    await expect(knob).toHaveAttribute('aria-valuenow', '100');
  });
});

test.describe('Simulador de Daltonismo', () => {
  test('tritanopia: valores conferem com a fundamentação (T22) e severidade desativada', async ({ page }) => {
    const errors = trackErrors(page);
    await openWithDemo(page, '#/simulador');
    await page.getByRole('button', { name: 'Tritanopia', exact: true }).click();
    await expect(page.getByLabel('Severidade')).toBeDisabled();
    const rows = page.locator('aside table.data tbody tr');
    await expect(rows.nth(0)).toContainText('255,0,76');
    await expect(rows.nth(1)).toContainText('123,235,255');
    await expect(rows.nth(2)).toContainText('0,96,133');
    expect(errors).toEqual([]);
  });

  test('protanopia: vermelho puro → [109, 95, 0] e o erro de gama dá outro resultado', async ({ page }) => {
    await openWithDemo(page, '#/simulador');
    await page.getByRole('button', { name: 'Protanopia', exact: true }).click();
    await expect(page.locator('aside table.data tbody tr').first()).toContainText('109,95,0');
    await page.getByText('Demonstrar o erro: ignorar a gama').click();
    await expect(page.locator('aside table.data tbody tr').first()).toContainText('39,29,0');
  });
});

test.describe('Desafio das Cores', () => {
  test('rodada completa até a tela de resultados', async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto('#/desafio');
    await page.getByRole('button', { name: 'Começar' }).click();
    await expect(page.locator('.plate-canvas')).toBeVisible();
    for (let i = 0; i < 8; i++) {
      if (i === 1) {
        const a = await page.locator('.plate-canvas').evaluate((c: HTMLCanvasElement) => c.toDataURL());
        await page.getByRole('switch').click();
        await expect.poll(() => page.locator('.plate-canvas').evaluate((c: HTMLCanvasElement) => c.toDataURL())).not.toBe(a);
      }
      await page.getByRole('group', { name: 'Opções de resposta' }).getByRole('button', { name: '3', exact: true }).click();
      await expect(page.locator('[role=status] .notice').first()).toContainText('O número era');
      await page.getByRole('button', { name: i === 7 ? 'Ver resultados' : 'Próxima placa' }).click();
    }
    await expect(page.getByRole('heading', { name: /Resultado: \d de 8 placas/ })).toBeVisible();
    await expect(page.locator('table.data tbody tr')).toHaveCount(8);
    expect(errors).toEqual([]);
  });
});
