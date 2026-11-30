/**
 * Entrada e saída de imagens — tudo local, no navegador.
 * Pré-visualização reduzida para tempo real; resolução original preservada na exportação.
 */
import type { Vec3 } from '../core/linear-algebra/mat3';

export interface ImageSource {
  readonly name: string;
  readonly bitmap: ImageBitmap;
  readonly width: number;
  readonly height: number;
  readonly demoId?: string;
}

export const MAX_FILE_BYTES = 60 * 1024 * 1024;
/** pré-visualização em tempo real: até ~1,5 megapixel */
export const PREVIEW_MAX_PIXELS = 1_500_000;
/** limite seguro de área de canvas (Safari/iOS) */
export const MAX_CANVAS_PIXELS = 16_777_216;

export async function loadImageFile(file: File): Promise<ImageSource> {
  if (file.type && !file.type.startsWith('image/')) {
    throw new Error('"' + file.name + '" não é uma imagem. Use PNG, JPEG ou WebP.');
  }
  if (file.size > MAX_FILE_BYTES) {
    const mb = (file.size / 1024 / 1024).toFixed(1).replace('.', ',');
    throw new Error('A imagem tem ' + mb + ' MB; o limite é 60 MB.');
  }
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new Error(
      'O navegador não conseguiu abrir "' + file.name + '". Formatos como HEIC (iPhone) não são suportados pela maioria dos navegadores: converta para JPEG ou PNG.',
    );
  }
  return { name: file.name, bitmap, width: bitmap.width, height: bitmap.height };
}

/** Dimensões reduzidas mantendo a proporção (nunca amplia). */
export function fitPixels(w: number, h: number, maxPixels: number) {
  const s = Math.min(1, Math.sqrt(maxPixels / (w * h)));
  return { width: Math.max(1, Math.round(w * s)), height: Math.max(1, Math.round(h * s)), scale: s };
}

export function context2d(w: number, h: number): CanvasRenderingContext2D {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true, colorSpace: 'srgb' });
  if (!ctx) throw new Error('Canvas 2D indisponível neste navegador.');
  return ctx;
}

export function makePreview(bitmap: ImageBitmap): ImageData {
  const { width, height } = fitPixels(bitmap.width, bitmap.height, PREVIEW_MAX_PIXELS);
  const ctx = context2d(width, height);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, width, height);
  return ctx.getImageData(0, 0, width, height, { colorSpace: 'srgb' });
}

/** Lê um pixel EXATO da imagem original (sem reamostragem), para o inspetor. */
export function readOriginalPixel(bitmap: ImageBitmap, x: number, y: number): Vec3 {
  const ctx = context2d(1, 1);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(bitmap, x, y, 1, 1, 0, 0, 1, 1);
  const d = ctx.getImageData(0, 0, 1, 1, { colorSpace: 'srgb' }).data;
  return [d[0], d[1], d[2]];
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function exportName(sourceName: string, suffix: string) {
  const base = sourceName.replace(/\.[^.]+$/, '').replace(/[^\w-]+/g, '-').slice(0, 60) || 'imagem';
  return base + '-colorlab-' + suffix + '.png';
}
