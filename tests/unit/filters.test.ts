import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { FILTERS, filterOp, withIntensity } from '../../src/core/filters/catalog';
import { applyExact, tracePixel } from '../../src/core/transformations/pipeline';
import { classify, type MatrixOp } from '../../src/core/transformations/types';
import { addV, det, IDENTITY, mulMV, type Vec3 } from '../../src/core/linear-algebra/mat3';

const v: Vec3 = [200, 100, 50];
const op = (id: keyof typeof FILTERS, t = 1): MatrixOp =>
  filterOp(FILTERS[id].A, FILTERS[id].b, t, 'srgb-encoded');

describe('filtros (W3C Filter Effects §13.1)', () => {
  it('T2 — escala de cinza', () => {
    const t = tracePixel(op('grayscale'), v);
    t.transformed.forEach((x) => expect(x).toBeCloseTo(117.65, 10));
    expect(t.output8).toEqual([118, 118, 118]);
  });
  it('T3 — sépia', () => {
    const t = tracePixel(op('sepia'), v).transformed;
    expect(t[0]).toBeCloseTo(164.95, 10);
    expect(t[1]).toBeCloseTo(146.8, 10);
    expect(t[2]).toBeCloseTo(114.35, 10);
  });
  it('T3b — sépia leva o branco para fora do intervalo: clipping necessário', () => {
    const t = tracePixel(op('sepia'), [255, 255, 255]);
    expect(t.transformed[0]).toBeCloseTo(344.505, 9);
    expect(t.transformed[2]).toBeCloseTo(238.935, 9);
    expect(t.wasClipped).toBe(true);
    expect(t.output8).toEqual([255, 255, 239]);
  });
  it('T4 — negativo', () => {
    expect(tracePixel(op('negative'), v).output8).toEqual([55, 155, 205]);
  });
  it('T5 — intensidade 0,5 do cinza: (1−t)I + tA', () => {
    const { A } = withIntensity(FILTERS.grayscale.A, [0, 0, 0], 0.5);
    expect(A[0][0]).toBeCloseTo(0.6063, 10);
    expect(A[0][1]).toBeCloseTo(0.3576, 10);
    expect(A[0][2]).toBeCloseTo(0.0361, 10);
    const r = mulMV(A, v);
    expect(r[0]).toBeCloseTo(158.825, 9);
    expect(r[1]).toBeCloseTo(108.825, 9);
    expect(r[2]).toBeCloseTo(83.825, 9);
  });
  it('intensidade 0 = identidade; intensidade 1 = matriz do filtro', () => {
    expect(withIntensity(FILTERS.sepia.A, [0, 0, 0], 0).A).toEqual(IDENTITY);
    expect(withIntensity(FILTERS.sepia.A, [0, 0, 0], 1).A).toEqual(FILTERS.sepia.A);
  });
  it('T15 — det do cinza = 0; sépia quase singular', () => {
    expect(det(FILTERS.grayscale.A)).toBeCloseTo(0, 12);
    expect(Math.abs(det(FILTERS.sepia.A))).toBeLessThan(5e-7);
  });
  it('classificação: negativo é afim, demais são lineares', () => {
    expect(classify(op('negative'))).toBe('affine');
    for (const id of ['red', 'green', 'blue', 'grayscale', 'sepia'] as const) {
      expect(classify(op(id))).toBe('linear');
    }
  });
});

describe('negativo é afim, não linear (T14)', () => {
  const T = (x: Vec3) => applyExact(op('negative'), x).value;
  it('T(0) ≠ 0', () => expect(T([0, 0, 0])).toEqual([255, 255, 255]));
  it('valores fixos', () => {
    expect(T(addV([100, 50, 25], v))).toEqual([-45, 105, 180]);
    expect(addV(T([100, 50, 25]), T(v))).toEqual([210, 360, 435]);
  });
  it('aditividade falha para TODO par: T(u)+T(v) − T(u+v) = [255,255,255]', () => {
    const n = fc.integer({ min: 0, max: 255 });
    fc.assert(fc.property(n, n, n, n, n, n, (a, b, c, d, e, f) => {
      const u: Vec3 = [a, b, c];
      const w: Vec3 = [d, e, f];
      const sum = T(addV(u, w));
      return addV(T(u), T(w)).every((x, i) => x - sum[i] === 255);
    }));
  });
});
