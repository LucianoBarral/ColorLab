import type { Mat3, Vec3 } from '../linear-algebra/mat3';

/**
 * Espaço em que a matriz atua.
 *  - 'srgb-encoded': vetores em 0–255 (valores gravados no arquivo)
 *  - 'linear-rgb'  : vetores em 0–1, proporcionais à luz (exige decodificar/codificar)
 */
export type ColorSpace = 'srgb-encoded' | 'linear-rgb';

export type Classification = 'linear' | 'affine' | 'piecewise-linear';

/** T(v) = A·v + b  (linear se b = 0, afim caso contrário). */
export interface MatrixOp {
  readonly kind: 'matrix';
  readonly A: Mat3;
  readonly b: Vec3;
  readonly space: ColorSpace;
}

/**
 * Transformação linear por partes (Brettel 1997):
 * T(v) = pieces[0]·v  se sinal(normal·v) = sideSign (ou v está sobre a fronteira)
 *        pieces[1]·v  caso contrário.
 * Dados puros (sem funções) para poder ser enviada a um Web Worker.
 */
export interface PiecewiseOp {
  readonly kind: 'piecewise';
  readonly pieces: readonly [Mat3, Mat3];
  readonly pieceLabels: readonly [string, string];
  readonly normal: Vec3;
  readonly sideSign: number;
  readonly space: 'linear-rgb';
}

export type ColorOp = MatrixOp | PiecewiseOp;

export function classify(op: ColorOp): Classification {
  if (op.kind === 'piecewise') return 'piecewise-linear';
  return op.b.every((x) => x === 0) ? 'linear' : 'affine';
}
