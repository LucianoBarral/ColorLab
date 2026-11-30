import { expect, type Page } from '@playwright/test';

/** Coleta erros de console e exceções não tratadas durante o teste. */
export function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push('console: ' + m.text());
  });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  return errors;
}

export async function openWithDemo(page: Page, route: string, demo = 'Espectro e primárias') {
  await page.goto(route);
  await page.getByRole('button', { name: demo }).first().click();
  await expect(page.locator('.compare')).toBeVisible();
  await waitIdle(page);
}

/** Espera o worker terminar a pré-visualização em andamento. */
export async function waitIdle(page: Page) {
  await expect(page.locator('.compare-tag.right')).not.toContainText('calculando');
  await page.waitForTimeout(150);
}

/** Lê um pixel do canvas "antes" ou "depois" em coordenadas relativas (u, v). */
export function canvasPixel(page: Page, which: 'before' | 'after', u: number, v: number) {
  return page.evaluate(
    ([w, uu, vv]) => {
      const sel = w === 'before' ? '.compare > canvas' : '.compare-after canvas';
      const c = document.querySelector(sel) as HTMLCanvasElement;
      const x = Math.floor((uu as number) * c.width);
      const y = Math.floor((vv as number) * c.height);
      return Array.from(c.getContext('2d')!.getImageData(x, y, 1, 1).data);
    },
    [which, u, v] as const,
  );
}

/** Clica na imagem em coordenadas relativas (longe da divisória central). */
export async function clickImage(page: Page, u: number, v: number) {
  const el = page.locator('.compare');
  const box = (await el.boundingBox())!;
  // locator.click rola a página até o ponto antes de clicar
  await el.click({ position: { x: box.width * u, y: box.height * v } });
}

/** Largura e altura de um PNG a partir do cabeçalho IHDR. */
export function pngSize(buf: Buffer) {
  expect(buf.subarray(1, 4).toString('ascii')).toBe('PNG');
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}
