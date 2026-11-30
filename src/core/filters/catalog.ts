/**
 * Catálogo de filtros do Estúdio (docs/02 §4).
 * Coeficientes de cinza, sépia e negativo: W3C Filter Effects Module Level 1, §13.1.
 * Todos atuam por padrão em sRGB codificado (W3C §5: "Filter Functions must operate in the sRGB color space").
 */
import { IDENTITY, lerpM, scaleV, type Mat3, type Vec3 } from '../linear-algebra/mat3';
import type { ColorSpace, MatrixOp } from '../transformations/types';

export type FilterId = 'red' | 'green' | 'blue' | 'grayscale' | 'sepia' | 'negative' | 'custom';

export interface FilterDef {
  readonly id: FilterId;
  readonly name: string;
  readonly A: Mat3;
  /** vetor de deslocamento em unidades 0–255 (só o negativo é diferente de zero) */
  readonly b: Vec3;
  readonly source: string;
  readonly explanation: string;
}

const LUMA: Vec3 = [0.2126, 0.7152, 0.0722];

export const FILTERS: Readonly<Record<Exclude<FilterId, 'custom'>, FilterDef>> = {
  red: {
    id: 'red', name: 'Filtro vermelho', A: [[1, 0, 0], [0, 0, 0], [0, 0, 0]], b: [0, 0, 0],
    source: 'Definição: projeção no eixo R',
    explanation: 'Mantém só o canal vermelho. É uma projeção: posto 1, determinante 0 — a informação de G e B é perdida e não pode ser recuperada.',
  },
  green: {
    id: 'green', name: 'Filtro verde', A: [[0, 0, 0], [0, 1, 0], [0, 0, 0]], b: [0, 0, 0],
    source: 'Definição: projeção no eixo G',
    explanation: 'Mantém só o canal verde. Projeção: aplicar duas vezes dá o mesmo resultado (A² = A).',
  },
  blue: {
    id: 'blue', name: 'Filtro azul', A: [[0, 0, 0], [0, 0, 0], [0, 0, 1]], b: [0, 0, 0],
    source: 'Definição: projeção no eixo B',
    explanation: 'Mantém só o canal azul. As colunas 1 e 2 da matriz são nulas: R e G não influenciam a saída.',
  },
  grayscale: {
    id: 'grayscale', name: 'Escala de cinza', A: [LUMA, LUMA, LUMA], b: [0, 0, 0],
    source: 'W3C Filter Effects §13.1.1 (grayscale)',
    explanation: 'As três linhas são iguais: cada canal de saída recebe a mesma média ponderada (luminância Rec. 709). Posto 1 — toda cor vira um ponto da reta dos cinzas.',
  },
  sepia: {
    id: 'sepia', name: 'Sépia',
    A: [[0.393, 0.769, 0.189], [0.349, 0.686, 0.168], [0.272, 0.534, 0.131]], b: [0, 0, 0],
    source: 'W3C Filter Effects §13.1.2 (sepia)',
    explanation: 'Mistura os três canais com pesos diferentes, puxando para tons quentes. As linhas somam mais de 1, então o branco sai do intervalo e precisa de clipping.',
  },
  negative: {
    id: 'negative', name: 'Negativo', A: [[-1, 0, 0], [0, -1, 0], [0, 0, -1]], b: [255, 255, 255],
    source: 'W3C Filter Effects §13.1.5 (invert)',
    explanation: 'T(v) = −I·v + b, com b = [255,255,255]. Como T(0) ≠ 0, é uma transformação AFIM, não linear.',
  },
};

/**
 * Intensidade t ∈ [0,1]: A(t) = (1−t)·I + t·A,  b(t) = t·b.
 * É exatamente a forma da W3C (ex.: 0,2126 + 0,7874·[1 − amount]).
 */
export function withIntensity(A: Mat3, b: Vec3, t: number): { A: Mat3; b: Vec3 } {
  return { A: lerpM(IDENTITY, A, t), b: scaleV(t, b) };
}

/** Constrói a operação do pipeline. O vetor b está em 0–255; no espaço linear é convertido para 0–1. */
export function filterOp(A: Mat3, b: Vec3, t: number, space: ColorSpace): MatrixOp {
  const w = withIntensity(A, b, t);
  return { kind: 'matrix', A: w.A, b: space === 'linear-rgb' ? scaleV(1 / 255, w.b) : w.b, space };
}
