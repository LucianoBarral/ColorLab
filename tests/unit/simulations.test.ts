import { describe, expect, it } from 'vitest';

/** Compara matrizes numericamente (a tabela original contém "-0.000000"; −0 === 0). */
const expectMatEq = (a: readonly (readonly number[])[], b: readonly (readonly number[])[]) =>
  a.flat().forEach((x, i) => expect(x === b.flat()[i]).toBe(true));
import fc from 'fast-check';
import machadoData from '../../docs/data/machado2009.json';
import { machadoMatrix, tabulated } from '../../src/core/simulations/machado';
import { TRITAN_OP } from '../../src/core/simulations/brettel';
import { cvdOp, type CvdType } from '../../src/core/simulations';
import { applyExact, selectPiece, tracePixel } from '../../src/core/transformations/pipeline';
import { addV, det, IDENTITY, mulMV, scaleV, type Mat3, type Vec3 } from '../../src/core/linear-algebra/mat3';
import { deltaE76, linearRgbToLab } from '../../src/core/color-spaces/lab';
import { decode8 } from '../../src/core/color-spaces/srgb';

describe('Machado 2009 — dados', () => {
  it('T18 — 33 matrizes; severidade 0 = I; linhas somam 1 ± 2e-6', () => {
    const m = machadoData.matrices as unknown as Record<string, Record<string, Mat3>>;
    let count = 0;
    for (const type of Object.keys(m)) {
      for (const sev of Object.keys(m[type])) {
        count++;
        for (const row of m[type][sev]) expect(Math.abs(row[0] + row[1] + row[2] - 1)).toBeLessThan(2e-6);
      }
    }
    expect(count).toBe(33);
    expectMatEq(tabulated('protan', 0), IDENTITY);
    expectMatEq(tabulated('deutan', 0), IDENTITY);
  });
  it('protanopia 1,0 confere com a tabela publicada', () => {
    expect(tabulated('protan', 10)).toEqual([
      [0.152286, 1.052583, -0.204868],
      [0.114503, 0.786281, 0.099216],
      [-0.003882, -0.048116, 1.051998],
    ]);
  });
  it('T7 — protan/deutan 1,0 singulares (dicromacia = projeção num plano)', () => {
    expect(Math.abs(det(tabulated('protan', 10)))).toBeLessThan(1e-5);
    expect(Math.abs(det(tabulated('deutan', 10)))).toBeLessThan(1e-5);
    expect(det(tabulated('protan', 5))).toBeCloseTo(0.332, 3);
  });
  it('T9 — interpolação s = 0,873 (recomendação dos autores)', () => {
    const r = machadoMatrix('protan', 0.873)[0];
    expect(r[0]).toBeCloseTo(0.21887, 6);
    expect(r[1]).toBeCloseTo(0.972159, 6);
    expect(r[2]).toBeCloseTo(-0.19103, 6);
  });
  it('interpolação nos extremos e em níveis exatos', () => {
    expectMatEq(machadoMatrix('deutan', 0), IDENTITY);
    expect(machadoMatrix('deutan', 1)).toEqual(tabulated('deutan', 10));
    const a = machadoMatrix('protan', 0.3).flat();
    const b = tabulated('protan', 3).flat();
    a.forEach((x, i) => expect(x).toBeCloseTo(b[i], 12));
  });
});

describe('Machado 2009 — pipeline em RGB linear', () => {
  it('T8 — protanopia do vermelho puro', () => {
    const t = tracePixel(cvdOp('protanopia', 1), [255, 0, 0]);
    expect(t.transformed[0]).toBeCloseTo(0.152286, 6);
    expect(t.transformed[2]).toBeCloseTo(-0.003882, 6);
    expect(t.output8).toEqual([109, 95, 0]);
  });
  it('T8b — deuteranopia do verde puro', () => {
    expect(tracePixel(cvdOp('deuteranopia', 1), [0, 255, 0]).output8).toEqual([239, 214, 58]);
  });
  it('T8x — aplicar a matriz SEM converter a gama dá resultado diferente (erro didático)', () => {
    const wrong = tracePixel(
      { kind: 'matrix', A: tabulated('protan', 10), b: [0, 0, 0], space: 'srgb-encoded' },
      [255, 0, 0],
    );
    expect(wrong.output8).toEqual([39, 29, 0]);
  });
  it('T17 — ΔE entre vermelho e verde-oliva cai sob deuteranopia', () => {
    const dE = (type: CvdType) => {
      const a = tracePixel(cvdOp(type, 1), [200, 60, 60]).clipped;
      const b = tracePixel(cvdOp(type, 1), [110, 140, 60]).clipped;
      return deltaE76(linearRgbToLab(a), linearRgbToLab(b));
    };
    expect(dE('protanopia')).toBeCloseTo(28.53, 1);
    expect(dE('deuteranopia')).toBeCloseTo(3.3, 1);
    const normal = deltaE76(linearRgbToLab(decode8([200, 60, 60])), linearRgbToLab(decode8([110, 140, 60])));
    expect(normal).toBeCloseTo(79.74, 2);
  });
});

describe('Brettel 1997 — tritanopia linear por partes', () => {
  const T = (v: Vec3) => applyExact(TRITAN_OP, v).value;
  it('T21 — as duas matrizes são singulares e preservam o branco', () => {
    for (const M of TRITAN_OP.pieces) {
      expect(Math.abs(det(M))).toBeLessThan(1e-9);
      mulMV(M, [1, 1, 1]).forEach((x) => expect(x).toBeCloseTo(1, 9));
    }
  });
  it('T19 — aditividade FALHA com verde (asa 485) + vermelho (asa 660)', () => {
    const u: Vec3 = [0, 1, 0];
    const v: Vec3 = [1, 0, 0];
    expect(selectPiece(TRITAN_OP, u)).toBe(0);
    expect(selectPiece(TRITAN_OP, v)).toBe(1);
    const lhs = T(addV(u, v));
    const rhs = addV(T(u), T(v));
    [1.156076, 0.863961, 0.887943].forEach((x, i) => expect(lhs[i]).toBeCloseTo(x, 5));
    [1.209333, 0.817542, 1.190931].forEach((x, i) => expect(rhs[i]).toBeCloseTo(x, 5));
  });
  it('T20 — homogeneidade vale para k ≥ 0', () => {
    const c = fc.double({ min: 0, max: 1, noNaN: true });
    const k = fc.double({ min: 0, max: 10, noNaN: true });
    fc.assert(fc.property(c, c, c, k, (r, g, b, kk) => {
      const v: Vec3 = [r, g, b];
      const tv = T(v);
      return T(scaleV(kk, v)).every((x, i) => Math.abs(x - kk * tv[i]) < 1e-9);
    }));
  });
  it('T22 — valores sRGB 8 bits', () => {
    const out = (v: Vec3) => tracePixel(TRITAN_OP, v).output8;
    expect(out([255, 0, 0])).toEqual([255, 0, 76]);
    expect(out([0, 255, 0])).toEqual([123, 235, 255]);
    expect(out([0, 0, 255])).toEqual([0, 96, 133]);
    expect(out([255, 255, 255])).toEqual([255, 255, 255]);
  });
  it('T23 — continuidade: as duas asas coincidem sobre o plano divisório', () => {
    const n = TRITAN_OP.normal;
    const a: Vec3 = [n[1], -n[0], 0];
    const b: Vec3 = [n[0] * n[2], n[1] * n[2], -(n[0] * n[0] + n[1] * n[1])];
    for (const [s, t] of [[0.3, 0.2], [0.7, -0.1], [0.1, 0.5]]) {
      const v = addV(scaleV(s, a), scaleV(t, b));
      const p = mulMV(TRITAN_OP.pieces[0], v);
      const q = mulMV(TRITAN_OP.pieces[1], v);
      expect(Math.max(...p.map((x, i) => Math.abs(x - q[i])))).toBeLessThan(1e-12);
    }
  });
});
