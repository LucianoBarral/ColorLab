/**
 * Função de transferência sRGB (IEC 61966-2-1), conforme o código de
 * referência da W3C CSS Color 4 §19 (lin_sRGB / gam_sRGB).
 * NÃO LINEAR: é uma função por partes com potência 2,4.
 */
import type { Vec3 } from '../linear-algebra/mat3';

/** valor codificado em [0,1] → RGB linear em [0,1] */
export function decode(c: number): number {
  const s = c < 0 ? -1 : 1;
  const a = Math.abs(c);
  return a <= 0.04045 ? c / 12.92 : s * Math.pow((a + 0.055) / 1.055, 2.4);
}

/** RGB linear em [0,1] → valor codificado em [0,1] */
export function encode(l: number): number {
  const s = l < 0 ? -1 : 1;
  const a = Math.abs(l);
  return a > 0.0031308 ? s * (1.055 * Math.pow(a, 1 / 2.4) - 0.055) : 12.92 * l;
}

/** pixel 0–255 → RGB linear 0–1 */
export const decode8 = (v: Vec3): Vec3 => [decode(v[0] / 255), decode(v[1] / 255), decode(v[2] / 255)];
/** RGB linear 0–1 → 0–255 (real, sem arredondar nem limitar) */
export const encode8 = (v: Vec3): Vec3 => [encode(v[0]) * 255, encode(v[1]) * 255, encode(v[2]) * 255];

/** Tabela de decodificação exata para os 256 valores possíveis de um canal de 8 bits. */
export const DECODE_LUT: Float32Array = (() => {
  const t = new Float32Array(256);
  for (let i = 0; i < 256; i++) t[i] = decode(i / 255);
  return t;
})();
