/**
 * Escolha das cores de uma placa (docs/02 §9.2) — sem tabelas externas de "linhas de confusão".
 *
 * Ideia central (álgebra linear): a matriz de dicromacia Φ é singular, logo tem NÚCLEO.
 * Se Φ·n = 0, então Φ(c + t·n) = Φ·c: cores que diferem por um múltiplo de n ficam
 * idênticas após a simulação. n é obtido pelo produto vetorial de duas linhas de Φ.
 */
import { addV, cross, scaleV, type Mat3, type Vec3 } from '../linear-algebra/mat3';
import { deltaE76, linearRgbToLab } from '../color-spaces/lab';
import { linearToByte } from '../transformations/pipeline';
import { DECODE_LUT } from '../color-spaces/srgb';
import { cvdOp, type CvdType } from '../simulations';
import type { ColorOp } from '../transformations/types';
import type { Rng } from './rng';

export type Level = 'easy' | 'medium' | 'hard';

/** Parâmetros de design educativo — NÃO são valores clínicos (docs/02 §9.3). */
export const LEVELS: Readonly<Record<Level, { minNormal: number; maxNormal: number; maxSim: number }>> = {
  easy: { minNormal: 40, maxNormal: 70, maxSim: 8 },
  medium: { minNormal: 25, maxNormal: 40, maxSim: 6 },
  hard: { minNormal: 12, maxNormal: 25, maxSim: 4 },
};
export const MAX_DELTA_L = 5;

/** Vetor (unitário) do núcleo de uma matriz de posto 2. */
export function nullVector(M: Mat3): Vec3 {
  const candidates = [cross(M[0], M[1]), cross(M[0], M[2]), cross(M[1], M[2])];
  const best = candidates.reduce((a, b) => (Math.hypot(...b) > Math.hypot(...a) ? b : a));
  const len = Math.hypot(...best);
  return scaleV(1 / len, best);
}

const inGamut = (v: Vec3) => v.every((x) => x >= 0 && x <= 1);
const labOf = (lin: Vec3) => linearRgbToLab(lin);

/** ΔE entre duas cores (RGB linear) depois de passarem pela simulação. */
export function simulatedDeltaE(op: ColorOp, a: Vec3, b: Vec3): number {
  // tracePixel trabalha com bytes; aqui usamos o valor linear exato, com clipping em [0,1]
  const sim = (v: Vec3) => {
    const t = op.kind === 'matrix' ? addV(mulM(op.A, v), op.b) : mulM(op.pieces[pieceOf(op, v)], v);
    return t.map((x) => Math.min(1, Math.max(0, x))) as unknown as Vec3;
  };
  return deltaE76(labOf(sim(a)), labOf(sim(b)));
}
const mulM = (A: Mat3, v: Vec3): Vec3 => [
  A[0][0] * v[0] + A[0][1] * v[1] + A[0][2] * v[2],
  A[1][0] * v[0] + A[1][1] * v[1] + A[1][2] * v[2],
  A[2][0] * v[0] + A[2][1] * v[1] + A[2][2] * v[2],
];
const pieceOf = (op: Extract<ColorOp, { kind: 'piecewise' }>, v: Vec3) => {
  const s = Math.sign(op.normal[0] * v[0] + op.normal[1] * v[1] + op.normal[2] * v[2]);
  return s === 0 || s === op.sideSign ? 0 : 1;
};

export interface ColorPair {
  /** cores em sRGB 8 bits */
  readonly figure8: Vec3;
  readonly background8: Vec3;
  readonly deltaENormal: number;
  readonly deltaESimulated: number;
  readonly deltaL: number;
  /** direção do núcleo usada (RGB linear) */
  readonly confusionAxis: Vec3;
}

/** Converte linear ↔ byte pelo MESMO pipeline da aplicação. */
const toByte = (lin: Vec3): Vec3 => lin.map((x) => linearToByte(Math.min(1, Math.max(0, x)))) as unknown as Vec3;
const fromByte = (v8: Vec3): Vec3 => [DECODE_LUT[v8[0]], DECODE_LUT[v8[1]], DECODE_LUT[v8[2]]];

/**
 * Procura um par (figura, fundo) que seja visível para a visão típica e difícil de distinguir
 * sob a simulação. Todos os valores devolvidos são MEDIDOS nas cores finais de 8 bits.
 */
export function pickConfusionPair(type: CvdType, level: Level, rng: Rng, attempts = 4000): ColorPair | null {
  const op = cvdOp(type, 1);
  const { minNormal, maxNormal, maxSim } = LEVELS[level];
  for (let k = 0; k < attempts; k++) {
    const bgLin: Vec3 = [0.08 + 0.6 * rng(), 0.08 + 0.6 * rng(), 0.08 + 0.6 * rng()];
    const M = op.kind === 'matrix' ? op.A : op.pieces[pieceOf(op, bgLin)];
    const n = nullVector(M);
    const t = (rng() < 0.5 ? -1 : 1) * (0.05 + 0.5 * rng());
    const figLin = addV(bgLin, scaleV(t, n));
    if (!inGamut(figLin)) continue;
    const fig8 = toByte(figLin), bg8 = toByte(bgLin);
    const f = fromByte(fig8), b = fromByte(bg8);
    const lf = labOf(f), lb = labOf(b);
    const dN = deltaE76(lf, lb);
    const dL = Math.abs(lf[0] - lb[0]);
    if (dN < minNormal || dN > maxNormal || dL > MAX_DELTA_L) continue;
    const dS = simulatedDeltaE(op, f, b);
    if (dS > maxSim) continue;
    return { figure8: fig8, background8: bg8, deltaENormal: dN, deltaESimulated: dS, deltaL: dL, confusionAxis: n };
  }
  return null;
}

/** Placa de controle: visível para todos (ΔE alto também sob a simulação). */
export function pickControlPair(type: CvdType, rng: Rng, attempts = 4000): ColorPair | null {
  const op = cvdOp(type, 1);
  for (let k = 0; k < attempts; k++) {
    const bg8: Vec3 = [rng(), rng(), rng()].map((x) => Math.round(40 + 175 * x)) as unknown as Vec3;
    const fig8: Vec3 = [rng(), rng(), rng()].map((x) => Math.round(40 + 175 * x)) as unknown as Vec3;
    const f = fromByte(fig8), b = fromByte(bg8);
    const lf = labOf(f), lb = labOf(b);
    const dN = deltaE76(lf, lb), dL = Math.abs(lf[0] - lb[0]);
    if (dN < 35 || dL > MAX_DELTA_L) continue;
    const dS = simulatedDeltaE(op, f, b);
    if (dS < 25) continue;
    return { figure8: fig8, background8: bg8, deltaENormal: dN, deltaESimulated: dS, deltaL: dL, confusionAxis: [0, 0, 0] };
  }
  return null;
}
