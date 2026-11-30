import { describe, expect, it } from 'vitest';
import {
  LEVELS, MAX_DELTA_L, nullVector, pickConfusionPair, pickControlPair, simulatedDeltaE, type Level,
} from '../../src/core/challenge/colors';
import { DEFAULT_PLATE, generatePlate } from '../../src/core/challenge/plate';
import { mulberry32 } from '../../src/core/challenge/rng';
import { tabulated } from '../../src/core/simulations/machado';
import { cvdOp, type CvdType } from '../../src/core/simulations';
import { deltaE76, linearRgbToLab } from '../../src/core/color-spaces/lab';
import { decode8 } from '../../src/core/color-spaces/srgb';
import { addV, mulMV, scaleV, type Vec3 } from '../../src/core/linear-algebra/mat3';

const TYPES: CvdType[] = ['protanopia', 'deuteranopia', 'tritanopia'];
const LVLS: Level[] = ['easy', 'medium', 'hard'];

describe('núcleo da matriz de dicromacia = linha de confusão', () => {
  it('Φ·n ≈ 0 e Φ(c + t·n) = Φ(c)', () => {
    const M = tabulated('deutan', 10);
    const n = nullVector(M);
    mulMV(M, n).forEach((x) => expect(Math.abs(x)).toBeLessThan(1e-5));
    const c: Vec3 = [0.3, 0.4, 0.2];
    const a = mulMV(M, c);
    const b = mulMV(M, addV(c, scaleV(0.2, n)));
    a.forEach((x, i) => expect(x).toBeCloseTo(b[i], 5));
  });
});

describe('escolha de pares de cores (valores MEDIDOS nas cores finais de 8 bits)', () => {
  for (const type of TYPES) {
    for (const level of LVLS) {
      it(type + ' / ' + level + ': dentro dos limiares', () => {
        const p = pickConfusionPair(type, level, mulberry32(42));
        expect(p).not.toBeNull();
        const { minNormal, maxNormal, maxSim } = LEVELS[level];
        // recalcula de forma independente a partir dos bytes devolvidos
        const f = decode8(p!.figure8);
        const b = decode8(p!.background8);
        const dN = deltaE76(linearRgbToLab(f), linearRgbToLab(b));
        expect(dN).toBeGreaterThanOrEqual(minNormal);
        expect(dN).toBeLessThanOrEqual(maxNormal);
        expect(simulatedDeltaE(cvdOp(type, 1), f, b)).toBeLessThanOrEqual(maxSim);
        expect(p!.deltaL).toBeLessThanOrEqual(MAX_DELTA_L);
      });
    }
    it(type + ': placa de controle é visível também sob a simulação', () => {
      const p = pickControlPair(type, mulberry32(7))!;
      expect(p.deltaENormal).toBeGreaterThanOrEqual(35);
      expect(p.deltaESimulated).toBeGreaterThanOrEqual(25);
    });
  }
  it('mesma semente ⇒ mesmo par (reprodutível)', () => {
    expect(pickConfusionPair('protanopia', 'medium', mulberry32(3)))
      .toEqual(pickConfusionPair('protanopia', 'medium', mulberry32(3)));
  });
});

describe('placa de pontos', () => {
  const pair = pickConfusionPair('deuteranopia', 'easy', mulberry32(1))!;
  const mask = (u: number, v: number) => Math.abs(u - 0.5) < 0.15 && Math.abs(v - 0.5) < 0.3;
  const dots = generatePlate(pair, mask, mulberry32(1));
  it('gera centenas de pontos, sem sobreposição, dentro do círculo', () => {
    expect(dots.length).toBeGreaterThan(400);
    const c = DEFAULT_PLATE.size / 2;
    for (const d of dots) expect(Math.hypot(d.x - c, d.y - c) + d.r).toBeLessThanOrEqual(c);
    for (let i = 0; i < dots.length; i += 7) {
      for (let j = i + 1; j < dots.length; j++) {
        const dist = Math.hypot(dots[i].x - dots[j].x, dots[i].y - dots[j].y);
        expect(dist).toBeGreaterThanOrEqual(dots[i].r + dots[j].r);
      }
    }
  });
  it('tem pontos de figura e de fundo, coerentes com a máscara', () => {
    const fig = dots.filter((d) => d.isFigure);
    expect(fig.length).toBeGreaterThan(30);
    expect(dots.length - fig.length).toBeGreaterThan(200);
    for (const d of fig) expect(mask(d.x / DEFAULT_PLATE.size, d.y / DEFAULT_PLATE.size)).toBe(true);
  });
});
