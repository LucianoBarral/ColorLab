import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { applyToBuffer, tracePixel } from '../../src/core/transformations/pipeline';
import { composeOps, countCompositionDifferences, sequentialWithClipping } from '../../src/core/transformations/composition';
import { FILTERS, filterOp } from '../../src/core/filters/catalog';
import { cvdOp } from '../../src/core/simulations';
import { encode } from '../../src/core/color-spaces/srgb';
import { mulMV, type Vec3 } from '../../src/core/linear-algebra/mat3';
import type { ColorOp, MatrixOp } from '../../src/core/transformations/types';

const byte = fc.integer({ min: 0, max: 255 });
const ops: Record<string, ColorOp> = {
  sepia: filterOp(FILTERS.sepia.A, FILTERS.sepia.b, 1, 'srgb-encoded'),
  negativeHalf: filterOp(FILTERS.negative.A, FILTERS.negative.b, 0.5, 'srgb-encoded'),
  grayLinear: filterOp(FILTERS.grayscale.A, FILTERS.grayscale.b, 1, 'linear-rgb'),
  negativeLinear: filterOp(FILTERS.negative.A, FILTERS.negative.b, 1, 'linear-rgb'),
  protan07: cvdOp('protanopia', 0.7),
  tritan: cvdOp('tritanopia', 1),
};

describe('imagem inteira = mesma matemática do inspetor de pixel', () => {
  for (const [name, op] of Object.entries(ops)) {
    it(`applyToBuffer ≡ tracePixel (${name})`, () => {
      fc.assert(fc.property(fc.array(fc.tuple(byte, byte, byte, byte), { minLength: 1, maxLength: 64 }), (px) => {
        const src = new Uint8ClampedArray(px.flat());
        const dst = applyToBuffer(op, src);
        return px.every(([r, g, b, a], k) => {
          const t = tracePixel(op, [r, g, b]).output8;
          return dst[4 * k] === t[0] && dst[4 * k + 1] === t[1] && dst[4 * k + 2] === t[2] && dst[4 * k + 3] === a;
        });
      }));
    });
  }
  it('codificação por tabela difere do cálculo exato em no máximo 1 nível', () => {
    let worst = 0;
    for (let i = 0; i <= 2000; i++) {
      const l = i / 2000;
      const exact = Math.round(encode(l) * 255);
      const viaPipeline = tracePixel(
        { kind: 'matrix', A: [[l, 0, 0], [0, 0, 0], [0, 0, 0]], b: [0, 0, 0], space: 'linear-rgb' },
        [255, 0, 0],
      ).output8[0];
      worst = Math.max(worst, Math.abs(exact - viaPipeline));
    }
    expect(worst).toBeLessThanOrEqual(1);
  });
  it('negativo no espaço linear: b é convertido para 0–1 (branco → preto)', () => {
    expect(tracePixel(ops.negativeLinear, [255, 255, 255]).output8).toEqual([0, 0, 0]);
    expect(tracePixel(ops.negativeLinear, [0, 0, 0]).output8).toEqual([255, 255, 255]);
  });
});

describe('composição × filtros em sequência (T11)', () => {
  const double: MatrixOp = { kind: 'matrix', A: [[2, 0, 0], [0, 2, 0], [0, 0, 2]], b: [0, 0, 0], space: 'srgb-encoded' };
  const half: MatrixOp = { kind: 'matrix', A: [[0.5, 0, 0], [0, 0.5, 0], [0, 0, 0.5]], b: [0, 0, 0], space: 'srgb-encoded' };
  const v: Vec3 = [200, 100, 50];
  it('(½I)(2I)v = v, mas ½I·clip(2I·v) perde informação', () => {
    expect(mulMV(composeOps([double, half]), v)).toEqual([200, 100, 50]);
    expect(tracePixel(double, v).output8).toEqual([255, 200, 100]);
    // 127,5 → arredondado para 128 na saída de 8 bits
    expect(sequentialWithClipping([double, half], v)).toEqual([128, 100, 50]);
  });
  it('contagem real de pixels divergentes', () => {
    const img = new Uint8ClampedArray([200, 100, 50, 255, 100, 50, 25, 255, 10, 10, 10, 255]);
    expect(countCompositionDifferences([double, half], img, 'srgb-encoded')).toEqual({ differing: 1, total: 3 });
  });
});

describe('contagem rápida de divergências = contagem de referência', () => {
  it('mesmo resultado para filtros aleatórios e pixels aleatórios', async () => {
    const { countCompositionDifferencesFast } = await import('../../src/core/transformations/composition');
    const b = fc.integer({ min: 0, max: 255 });
    const filt = fc.constantFrom('red', 'green', 'blue', 'grayscale', 'sepia');
    fc.assert(fc.property(fc.array(fc.tuple(b, b, b), { minLength: 1, maxLength: 40 }), fc.array(filt, { minLength: 1, maxLength: 3 }), fc.constantFrom('srgb-encoded', 'linear-rgb'), (px, ids, space) => {
      const img = new Uint8ClampedArray(px.flatMap(([r, g, bb]) => [r, g, bb, 255]));
      const ops = ids.map((id) => filterOp(FILTERS[id as 'red'].A, [0, 0, 0], 1, space as 'srgb-encoded'));
      const slow = countCompositionDifferences(ops, img, space as 'srgb-encoded');
      const fast = countCompositionDifferencesFast(ops, img, space as 'srgb-encoded');
      return slow.differing === fast.differing && slow.total === fast.total;
    }));
  });
});
