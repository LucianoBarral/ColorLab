/**
 * Textos educativos do Simulador. Afirmações científicas limitadas ao que as fontes
 * consultadas sustentam (ver docs/03-referencias.md).
 */
import type { Vec3 } from '../../core/linear-algebra/mat3';
import type { CvdType } from '../../core/simulations';

export const CVD_INFO: Readonly<Record<CvdType, { title: string; cone: string; summary: string; model: string; confusions: string }>> = {
  protanopia: {
    title: 'Protanopia',
    cone: 'Cone L (sensível a comprimentos de onda longos)',
    summary:
      'Os cones L não contribuem para a visão de cores. A pessoa distingue cores com apenas dois tipos de cone, o que reduz o espaço de cores de três para duas dimensões.',
    model:
      'Machado, Oliveira e Fernandes (2009): uma matriz Φ por severidade, aplicada em RGB linear. Com severidade 100%, Φ é singular (determinante ≈ 0): projeta todas as cores num plano.',
    confusions: 'Vermelhos e verdes tendem a se confundir; vermelhos também aparecem mais escuros.',
  },
  deuteranopia: {
    title: 'Deuteranopia',
    cone: 'Cone M (sensível a comprimentos de onda médios)',
    summary:
      'Os cones M não contribuem para a visão de cores. Como na protanopia, o espaço de cores percebido passa a ter duas dimensões.',
    model:
      'Machado, Oliveira e Fernandes (2009): uma matriz Φ por severidade, aplicada em RGB linear. Com severidade 100%, Φ é singular (determinante ≈ 0).',
    confusions: 'Vermelhos, verdes e marrons tendem a se confundir, sem o escurecimento típico dos vermelhos na protanopia.',
  },
  tritanopia: {
    title: 'Tritanopia',
    cone: 'Cone S (sensível a comprimentos de onda curtos)',
    summary:
      'Os cones S não contribuem para a visão de cores. As confusões ocorrem principalmente entre azuis e verdes e entre amarelos e tons claros ou rosados.',
    model:
      'Brettel, Viénot e Mollon (1997): cada cor é projetada numa de duas "asas" ancoradas em 485 nm (azul-esverdeado) e 660 nm (vermelho). São duas matrizes, escolhidas conforme a cor — uma transformação linear por partes, portanto não linear. O modelo não tem parâmetro de severidade.',
    confusions: 'Azuis e verdes tendem a se confundir; amarelos podem parecer rosados ou acinzentados.',
  },
};

export interface ExamplePair {
  readonly context: string;
  readonly a: { name: string; rgb: Vec3 };
  readonly b: { name: string; rgb: Vec3 };
}

/** Pares de cores do cotidiano. O ΔE antes/depois é CALCULADO na interface, não escrito aqui. */
export const EVERYDAY: readonly ExamplePair[] = [
  { context: 'Semáforo', a: { name: 'vermelho', rgb: [220, 40, 40] }, b: { name: 'verde', rgb: [40, 170, 80] } },
  { context: 'Gráfico com duas séries', a: { name: 'série vermelha', rgb: [214, 39, 40] }, b: { name: 'série verde', rgb: [44, 160, 44] } },
  { context: 'Fruta madura × verde', a: { name: 'madura', rgb: [200, 45, 40] }, b: { name: 'verde', rgb: [110, 150, 60] } },
  { context: 'Mapa: dois tons de categoria', a: { name: 'azul', rgb: [31, 119, 180] }, b: { name: 'roxo', rgb: [148, 103, 189] } },
  { context: 'Indicador de status', a: { name: 'azul', rgb: [70, 130, 200] }, b: { name: 'verde-água', rgb: [60, 170, 150] } },
  { context: 'Destaque em texto', a: { name: 'amarelo', rgb: [240, 220, 60] }, b: { name: 'rosa-claro', rgb: [240, 190, 200] } },
];

export const REFERENCE_COLORS: readonly { name: string; rgb: Vec3 }[] = [
  { name: 'Vermelho', rgb: [255, 0, 0] },
  { name: 'Verde', rgb: [0, 255, 0] },
  { name: 'Azul', rgb: [0, 0, 255] },
  { name: 'Amarelo', rgb: [255, 255, 0] },
  { name: 'Ciano', rgb: [0, 255, 255] },
  { name: 'Magenta', rgb: [255, 0, 255] },
];
