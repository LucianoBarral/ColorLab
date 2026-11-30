/**
 * Brettel, Viénot & Mollon (1997) — tritanopia, linear por partes.
 * Matrizes calculadas para sRGB em docs/data/brettel1997_tritan_srgb.json (ver docs/02 §5.6).
 */
import data from '../../../docs/data/brettel1997_tritan_srgb.json';
import { mulMV, transpose, type Mat3, type Vec3 } from '../linear-algebra/mat3';
import type { PiecewiseOp } from '../transformations/types';

const RGB_TO_LMS = data.rgb_to_lms as unknown as Mat3;
const SEP_LMS = data.sep_plane_normal_lms as unknown as Vec3;

/**
 * sinal(n_lms · (R·v)) = sinal((Rᵀ·n_lms) · v): a normal é levada para o espaço RGB
 * linear, para que o teste de lado seja feito direto no pixel.
 */
export const TRITAN_OP: PiecewiseOp = {
  kind: 'piecewise',
  pieces: [data.M_485 as unknown as Mat3, data.M_660 as unknown as Mat3],
  pieceLabels: ['asa 485 nm (azul-esverdeado)', 'asa 660 nm (vermelho)'],
  normal: mulMV(transpose(RGB_TO_LMS), SEP_LMS),
  sideSign: data.anchor_485_side_sign,
  space: 'linear-rgb',
};

export const BRETTEL_SOURCE = data.source;
