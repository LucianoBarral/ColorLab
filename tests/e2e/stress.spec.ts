/**
 * Imagens grandes, minúsculas e com transparência (somente Chromium: as imagens são
 * geradas no próprio navegador e soltas na área de arrastar). Os tempos medidos são
 * registrados como anotações do teste.
 */
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { canvasPixel, pngSize, trackErrors, waitIdle } from './helpers';

test.skip(({ browserName }) => browserName !== 'chromium', 'testes de carga no Chromium');

/** Gera um PNG w×h no navegador e o "solta" na área de importação (arrastar e soltar real). */
async function dropGenerated(page: Page, w: number, h: number, alpha = 255) {
  await page.evaluate(
    async ([w, h, alpha]) => {
      const c = new OffscreenCanvas(w, h);
      const x = c.getContext('2d')!;
      const g = x.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, 'rgba(230, 40, 40, ' + alpha / 255 + ')');
      g.addColorStop(1, 'rgba(40, 160, 70, ' + alpha / 255 + ')');
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
      const blob = await c.convertToBlob({ type: 'image/png' });
      const file = new File([blob], 'gerada-' + w + 'x' + h + '.png', { type: 'image/png' });
      const dt = new DataTransfer();
      dt.items.add(file);
      document.querySelector('.dropzone')!.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
    },
    [w, h, alpha] as const,
  );
}

test('imagem de 24 megapixels (6000×4000): pré-visualização e exportação', async ({ page }, info) => {
  test.setTimeout(180_000);
  const errors = trackErrors(page);
  await page.goto('#/estudio');
  const t0 = Date.now();
  await dropGenerated(page, 6000, 4000);
  await expect(page.getByText('6000×4000 px')).toBeVisible({ timeout: 60_000 });
  await waitIdle(page);
  const loadMs = Date.now() - t0;
  const previewMs = (await page.getByText(/pré-visualização calculada em \d+ ms/).innerText()).match(/(\d+) ms/)![1];
  const t1 = Date.now();
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 120_000 }),
    page.getByRole('button', { name: 'Exportar PNG' }).click(),
  ]);
  const size = pngSize(readFileSync((await download.path())!));
  const exportMs = Date.now() - t1;
  info.annotations.push({ type: 'medida', description: 'carregar+1ª prévia ' + loadMs + ' ms; prévia (worker) ' + previewMs + ' ms; exportação ' + exportMs + ' ms; PNG ' + size.width + '×' + size.height });
  // 24 MP excede a área máxima segura de canvas (16.777.216 px): a exportação é reduzida e o usuário é avisado
  expect(size.width * size.height).toBeLessThanOrEqual(16_777_216);
  expect(Math.abs(size.width / size.height - 1.5)).toBeLessThan(0.01);
  await expect(page.getByText('excede a área máxima')).toBeVisible();
  expect(errors).toEqual([]);
});

test('imagem de 12 megapixels (4000×3000) exporta na resolução original', async ({ page }, info) => {
  test.setTimeout(150_000);
  await page.goto('#/estudio');
  await dropGenerated(page, 4000, 3000);
  await expect(page.getByText('4000×3000 px')).toBeVisible({ timeout: 60_000 });
  await waitIdle(page);
  const t1 = Date.now();
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 120_000 }),
    page.getByRole('button', { name: 'Exportar PNG' }).click(),
  ]);
  const size = pngSize(readFileSync((await download.path())!));
  info.annotations.push({ type: 'medida', description: 'exportação 12 MP em ' + (Date.now() - t1) + ' ms' });
  expect(size).toEqual({ width: 4000, height: 3000 });
});

test('imagem de 1×1 pixel funciona', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('#/estudio');
  await dropGenerated(page, 1, 1);
  await expect(page.getByText('1×1 px')).toBeVisible();
  expect(errors).toEqual([]);
});

test('transparência (canal alfa) é preservada', async ({ page }) => {
  await page.goto('#/estudio');
  await dropGenerated(page, 300, 200, 128);
  await expect(page.getByText('300×200 px')).toBeVisible();
  await waitIdle(page);
  const before = await canvasPixel(page, 'before', 0.5, 0.5);
  const after = await canvasPixel(page, 'after', 0.5, 0.5);
  expect(after[3]).toBe(before[3]);
  expect(before[3]).toBeGreaterThan(100);
  expect(before[3]).toBeLessThan(160);
});
