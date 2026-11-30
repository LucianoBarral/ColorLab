/**
 * Composição matemática × filtros em sequência (docs/02 §7).
 */
import { compose, type Mat3, type Vec3 } from '../linear-algebra/mat3';
import { applyToBuffer, tracePixel } from './pipeline';
import type { MatrixOp } from './types';

/** C = Aₙ···A₂·A₁ (A₁ aplicada primeiro). Só para operações lineares (b = 0). */
export const composeOps = (ops: readonly MatrixOp[]): Mat3 => compose(ops.map((o) => o.A));

/** Via "editor de imagens": aplica cada filtro, faz clipping e arredonda entre as etapas. */
export function sequentialWithClipping(ops: readonly MatrixOp[], input8: Vec3): Vec3 {
  return ops.reduce<Vec3>((v, op) => tracePixel(op, v).output8, input8);
}

/**
 * Conta, numa imagem RGBA, quantos pixels diferem entre a composição matemática
 * (clipping só no fim) e a aplicação sequencial (clipping a cada etapa).
 */
export function countCompositionDifferences(ops: readonly MatrixOp[], rgba: Uint8ClampedArray, space: MatrixOp['space']) {
  const composite: MatrixOp = { kind: 'matrix', A: composeOps(ops), b: [0, 0, 0], space };
  let differing = 0;
  const total = rgba.length / 4;
  for (let i = 0; i < rgba.length; i += 4) {
    const v: Vec3 = [rgba[i], rgba[i + 1], rgba[i + 2]];
    const a = tracePixel(composite, v).output8;
    const s = sequentialWithClipping(ops, v);
    if (a[0] !== s[0] || a[1] !== s[1] || a[2] !== s[2]) differing++;
  }
  return { differing, total };
}

/**
 * Versão rápida (usada no Web Worker): mesmo resultado de countCompositionDifferences,
 * mas processando o buffer inteiro com applyToBuffer (equivalência coberta por teste).
 */
export function countCompositionDifferencesFast(ops: readonly MatrixOp[], rgba: Uint8ClampedArray, space: MatrixOp['space']) {
  const composite: MatrixOp = { kind: 'matrix', A: composeOps(ops), b: [0, 0, 0], space };
  const a = applyToBuffer(composite, rgba);
  let s = rgba;
  for (const op of ops) s = applyToBuffer(op, s);
  let differing = 0;
  for (let i = 0; i < a.length; i += 4) {
    if (a[i] !== s[i] || a[i + 1] !== s[i + 1] || a[i + 2] !== s[i + 2]) differing++;
  }
  return { differing, total: rgba.length / 4 };
}
