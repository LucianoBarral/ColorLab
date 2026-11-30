/**
 * Geração procedural de uma placa de pontos (inspirada nas placas de Ishihara — NÃO é teste clínico).
 * Núcleo puro: a forma escondida vem de uma função-máscara fornecida pela interface
 * (o dígito é desenhado num canvas oculto), o que mantém este módulo testável sem DOM.
 */
import { scaleV, type Vec3 } from '../linear-algebra/mat3';
import { DECODE_LUT } from '../color-spaces/srgb';
import { linearToByte } from '../transformations/pipeline';
import type { ColorPair } from './colors';
import type { Rng } from './rng';

export interface Dot {
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly color8: Vec3;
  readonly isFigure: boolean;
}

/** Máscara em coordenadas normalizadas [0,1]²: true = o ponto pertence à figura. */
export type Mask = (u: number, v: number) => boolean;

export interface PlateOptions {
  /** lado do quadrado, em px */
  readonly size: number;
  readonly minR: number;
  readonly maxR: number;
  /** ex.: 0,18 ⇒ fator de brilho em [0,82; 1,18] */
  readonly brightnessJitter: number;
  readonly maxAttempts: number;
}

export const DEFAULT_PLATE: PlateOptions = {
  size: 420,
  minR: 3.5,
  maxR: 9,
  brightnessJitter: 0.18,
  maxAttempts: 30000,
};

/**
 * Variação de brilho por ponto: multiplicar uma cor LINEAR por k é homogeneidade —
 * Φ(k·c) = k·Φ(c). Figura e fundo variam igualmente, então o brilho deixa de ser pista,
 * e a relação "figura ≈ fundo sob a simulação" se mantém.
 */
function jitter(color8: Vec3, k: number): Vec3 {
  const lin: Vec3 = [DECODE_LUT[color8[0]], DECODE_LUT[color8[1]], DECODE_LUT[color8[2]]];
  return scaleV(k, lin).map((x) => linearToByte(Math.min(1, Math.max(0, x)))) as unknown as Vec3;
}

/** Disposição por "dart throwing" com grade espacial: pontos sem sobreposição dentro de um círculo. */
export function generatePlate(pair: ColorPair, mask: Mask, rng: Rng, o: PlateOptions = DEFAULT_PLATE): Dot[] {
  const c = o.size / 2;
  const R = o.size / 2 - 2;
  const cell = o.maxR * 2;
  const cols = Math.ceil(o.size / cell);
  const grid: Dot[][] = Array.from({ length: cols * cols }, () => []);
  const dots: Dot[] = [];
  const gap = 1.2;
  for (let k = 0; k < o.maxAttempts; k++) {
    const r = o.minR + (o.maxR - o.minR) * Math.pow(rng(), 1.6);
    const x = rng() * o.size;
    const y = rng() * o.size;
    if (Math.hypot(x - c, y - c) + r > R) continue;
    const gx = Math.floor(x / cell);
    const gy = Math.floor(y / cell);
    let free = true;
    for (let i = gx - 1; i <= gx + 1 && free; i++) {
      for (let j = gy - 1; j <= gy + 1 && free; j++) {
        if (i < 0 || j < 0 || i >= cols || j >= cols) continue;
        for (const d of grid[j * cols + i]) {
          if (Math.hypot(d.x - x, d.y - y) < d.r + r + gap) {
            free = false;
            break;
          }
        }
      }
    }
    if (!free) continue;
    const isFigure = mask(x / o.size, y / o.size);
    const base = isFigure ? pair.figure8 : pair.background8;
    const kBright = 1 + o.brightnessJitter * (2 * rng() - 1);
    const dot: Dot = { x, y, r, color8: jitter(base, kBright), isFigure };
    dots.push(dot);
    grid[gy * cols + gx].push(dot);
  }
  return dots;
}
