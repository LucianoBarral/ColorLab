import { describe, expect, it } from 'vitest';
import { decode, decode8, encode, DECODE_LUT } from '../../src/core/color-spaces/srgb';
import { deltaE76, linearRgbToLab } from '../../src/core/color-spaces/lab';

describe('sRGB ↔ linear (W3C CSS Color 4 §19)', () => {
  it('T6 — pontos de referência', () => {
    expect(decode(0)).toBe(0);
    expect(decode(10 / 255)).toBeCloseTo(0.0030353, 7);
    expect(decode(128 / 255)).toBeCloseTo(0.2158605, 7);
    expect(decode(1)).toBeCloseTo(1, 12);
  });
  it('T6b — ida e volta nos 256 valores com erro < 1e-12', () => {
    let worst = 0;
    for (let i = 0; i < 256; i++) worst = Math.max(worst, Math.abs(encode(decode(i / 255)) * 255 - i));
    expect(worst).toBeLessThan(1e-12);
  });
  it('LUT de decodificação coincide com a fórmula (precisão Float32)', () => {
    for (let i = 0; i < 256; i++) expect(DECODE_LUT[i]).toBeCloseTo(decode(i / 255), 6);
  });
  it('a gama NÃO é linear: decode(0,25+0,25) ≠ decode(0,25)+decode(0,25)', () => {
    expect(Math.abs(decode(0.5) - 2 * decode(0.25))).toBeGreaterThan(0.05);
  });
});

describe('CIELAB D65 e ΔE76', () => {
  it('T16 — branco e vermelho sRGB', () => {
    const w = linearRgbToLab([1, 1, 1]);
    expect(w[0]).toBeCloseTo(100, 4);
    expect(w[1]).toBeCloseTo(0, 4);
    expect(w[2]).toBeCloseTo(0, 4);
    const r = linearRgbToLab([1, 0, 0]);
    expect(r[0]).toBeCloseTo(53.24, 2);
    expect(r[1]).toBeCloseTo(80.09, 2);
    expect(r[2]).toBeCloseTo(67.2, 2);
  });
  it('T17 (visão típica) — ΔE entre [200,60,60] e [110,140,60] = 79,74', () => {
    const a = linearRgbToLab(decode8([200, 60, 60]));
    const b = linearRgbToLab(decode8([110, 140, 60]));
    expect(deltaE76(a, b)).toBeCloseTo(79.74, 2);
  });
});
