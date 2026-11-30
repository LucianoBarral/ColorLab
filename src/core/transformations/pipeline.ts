/**
 * Pipeline completo de um pixel, com cada etapa separada e nomeada.
 * A interface (inspetor de pixel) e o processamento da imagem usam AS MESMAS
 * funções daqui — não existe uma "versão de exibição" da matemática.
 *
 *   v₈ → [decodificar*] → T(v)=A·v+b → [clipping] → [codificar*] → [arredondar] → v'₈
 *        não linear       linear/afim   não linear    não linear     não linear
 *   (* só no espaço RGB linear)
 */
import { addV, dot, mulMV, type Mat3, type Vec3 } from '../linear-algebra/mat3';
import { DECODE_LUT, encode } from '../color-spaces/srgb';
import type { ColorOp, PiecewiseOp } from './types';

const clamp = (x: number, lo: number, hi: number) => (x < lo ? lo : x > hi ? hi : x);

/** Índice da parte usada por uma transformação linear por partes. */
export function selectPiece(op: PiecewiseOp, v: Vec3): 0 | 1 {
  const s = Math.sign(dot(op.normal, v));
  return s === 0 || s === op.sideSign ? 0 : 1;
}

/** Aplica a transformação ao vetor no espaço de trabalho, SEM clipping (valor matemático exato). */
export function applyExact(op: ColorOp, v: Vec3): { value: Vec3; piece?: 0 | 1 } {
  if (op.kind === 'matrix') return { value: addV(mulMV(op.A, v), op.b) };
  const piece = selectPiece(op, v);
  return { value: mulMV(op.pieces[piece], v), piece };
}

// Tabela linear [0,1] → byte codificado. 65 536 entradas: erro < 0,06 nível antes do arredondamento.
const ENC_N = 65535;
const ENCODE_LUT: Uint8Array = (() => {
  const t = new Uint8Array(ENC_N + 1);
  for (let i = 0; i <= ENC_N; i++) t[i] = Math.round(encode(i / ENC_N) * 255);
  return t;
})();
/** linear [0,1] (já limitado) → byte. Usada tanto no inspetor quanto na imagem. */
export const linearToByte = (l: number): number => ENCODE_LUT[Math.round(l * ENC_N)];

export interface PixelTrace {
  readonly input8: Vec3;
  /** vetor no espaço de trabalho (0–255 ou linear 0–1) */
  readonly working: Vec3;
  /** T(v) exato, antes de qualquer operação não linear */
  readonly transformed: Vec3;
  readonly clipped: Vec3;
  /** valor final na tela/arquivo */
  readonly output8: Vec3;
  readonly wasClipped: boolean;
  readonly piece?: 0 | 1;
}

export function tracePixel(op: ColorOp, input8: Vec3): PixelTrace {
  const linear = op.space === 'linear-rgb';
  const working: Vec3 = linear
    ? [DECODE_LUT[input8[0]], DECODE_LUT[input8[1]], DECODE_LUT[input8[2]]]
    : input8;
  const { value, piece } = applyExact(op, working);
  const hi = linear ? 1 : 255;
  const clipped = value.map((x) => clamp(x, 0, hi)) as unknown as Vec3;
  const output8 = clipped.map((x) => (linear ? linearToByte(x) : Math.round(x))) as unknown as Vec3;
  return {
    input8,
    working,
    transformed: value,
    clipped,
    output8,
    wasClipped: value.some((x, i) => x !== clipped[i]),
    piece,
  };
}

/**
 * Processa um buffer RGBA (Uint8ClampedArray de ImageData). Alfa é preservado.
 * Laço "achatado" por desempenho, mas matematicamente idêntico a tracePixel
 * (verificado em tests/unit/pipeline.test.ts).
 */
export function applyToBuffer(op: ColorOp, src: Uint8ClampedArray, dst = new Uint8ClampedArray(src.length)) {
  const linear = op.space === 'linear-rgb';
  const hi = linear ? 1 : 255;
  const mats: readonly Mat3[] = op.kind === 'matrix' ? [op.A] : op.pieces;
  const b = op.kind === 'matrix' ? op.b : [0, 0, 0];
  const n = op.kind === 'piecewise' ? op.normal : [0, 0, 0];
  const sideSign = op.kind === 'piecewise' ? op.sideSign : 1;
  const piecewise = op.kind === 'piecewise';
  for (let i = 0; i < src.length; i += 4) {
    let r = src[i], g = src[i + 1], bl = src[i + 2];
    if (linear) { r = DECODE_LUT[r]; g = DECODE_LUT[g]; bl = DECODE_LUT[bl]; }
    let m = mats[0];
    if (piecewise) {
      const s = Math.sign(n[0] * r + n[1] * g + n[2] * bl);
      if (s !== 0 && s !== sideSign) m = mats[1];
    }
    const o0 = clamp(m[0][0] * r + m[0][1] * g + m[0][2] * bl + b[0], 0, hi);
    const o1 = clamp(m[1][0] * r + m[1][1] * g + m[1][2] * bl + b[1], 0, hi);
    const o2 = clamp(m[2][0] * r + m[2][1] * g + m[2][2] * bl + b[2], 0, hi);
    if (linear) {
      dst[i] = linearToByte(o0); dst[i + 1] = linearToByte(o1); dst[i + 2] = linearToByte(o2);
    } else {
      dst[i] = Math.round(o0); dst[i + 1] = Math.round(o1); dst[i + 2] = Math.round(o2);
    }
    dst[i + 3] = src[i + 3];
  }
  return dst;
}
