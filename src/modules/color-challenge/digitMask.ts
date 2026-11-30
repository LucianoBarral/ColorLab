/**
 * Máscara de um dígito: desenha o número num canvas oculto e lê o canal alfa.
 * Retorna uma função (u, v) ∈ [0,1]² → pertence à figura?
 */
import type { Mask } from '../../core/challenge/plate';

export function digitMask(digit: number, size = 240): Mask {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.fillStyle = '#000';
  ctx.strokeStyle = '#000';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 ' + Math.round(size * 0.62) + 'px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.lineWidth = size * 0.06;
  ctx.lineJoin = 'round';
  ctx.strokeText(String(digit), size / 2, size * 0.53);
  ctx.fillText(String(digit), size / 2, size * 0.53);
  const alpha = ctx.getImageData(0, 0, size, size).data;
  return (u, v) => {
    const x = Math.min(size - 1, Math.max(0, Math.floor(u * size)));
    const y = Math.min(size - 1, Math.max(0, Math.floor(v * size)));
    return alpha[(y * size + x) * 4 + 3] > 127;
  };
}
