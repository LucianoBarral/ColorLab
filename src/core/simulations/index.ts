import { machadoMatrix } from './machado';
import { TRITAN_OP } from './brettel';
import type { ColorOp } from '../transformations/types';

export type CvdType = 'protanopia' | 'deuteranopia' | 'tritanopia';

/** Severidade só existe nos modelos que a suportam (Machado). Na tritanopia é ignorada. */
export function cvdOp(type: CvdType, severity: number): ColorOp {
  if (type === 'tritanopia') return TRITAN_OP;
  const A = machadoMatrix(type === 'protanopia' ? 'protan' : 'deutan', severity);
  return { kind: 'matrix', A, b: [0, 0, 0], space: 'linear-rgb' };
}

export const supportsSeverity = (type: CvdType) => type !== 'tritanopia';
