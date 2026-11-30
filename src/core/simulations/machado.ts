/**
 * Machado, Oliveira & Fernandes (2009) — matrizes Φ_CVD da Tabela 1 da página suplementar.
 * Fonte única dos dados: docs/data/machado2009.json (transcrição verificada, ver docs/02 §5.2).
 * As matrizes atuam em RGB LINEAR (docs/02 §5.3).
 */
import data from '../../../docs/data/machado2009.json';
import { lerpM, type Mat3 } from '../linear-algebra/mat3';

export type MachadoType = 'protan' | 'deutan';
type Table = Record<string, Mat3>;
const tables = data.matrices as unknown as Record<MachadoType | 'tritan', Table>;

/** Matriz tabelada exatamente (severidade múltipla de 0,1). */
export const tabulated = (type: MachadoType, step: number): Mat3 => tables[type][(step / 10).toFixed(1)];

/**
 * Severidade contínua s ∈ [0,1], por interpolação entre os níveis vizinhos,
 * como recomendam os autores ("0.873 → interpolar 0.8 e 0.9 com peso 0.73").
 */
export function machadoMatrix(type: MachadoType, s: number): Mat3 {
  const x = Math.min(1, Math.max(0, s)) * 10;
  const i = Math.min(9, Math.floor(x));
  const w = x - i;
  return lerpM(tabulated(type, i), tabulated(type, i + 1), w);
}

export const MACHADO_SOURCE = data.source;
