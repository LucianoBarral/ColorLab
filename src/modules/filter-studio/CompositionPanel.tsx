/**
 * Composição de transformações: produto de matrizes, efeito da ordem e diferença entre
 * a composição matemática e a aplicação sequencial com clipping/arredondamento.
 */
import { useEffect, useMemo, useState } from 'react';
import { ArrowDown, Plus, Trash2 } from 'lucide-react';
import { compose, maxAbsDiff, type Mat3 } from '../../core/linear-algebra/mat3';
import { FILTERS } from '../../core/filters/catalog';
import type { ColorSpace, MatrixOp } from '../../core/transformations/types';
import { fmt, MatrixView } from '../../components/mathematics/MathViews';
import { Notice } from '../../components/ui/Controls';

/** Matrizes didáticas extras para mostrar ordem e clipping (docs/02 §7). */
const STEPS: Record<string, { name: string; A: Mat3 }> = {
  red: { name: FILTERS.red.name, A: FILTERS.red.A },
  green: { name: FILTERS.green.name, A: FILTERS.green.A },
  blue: { name: FILTERS.blue.name, A: FILTERS.blue.A },
  grayscale: { name: FILTERS.grayscale.name, A: FILTERS.grayscale.A },
  sepia: { name: FILTERS.sepia.name, A: FILTERS.sepia.A },
  swapRG: { name: 'Troca R ↔ G', A: [[0, 1, 0], [1, 0, 0], [0, 0, 1]] },
  double: { name: 'Dobrar (2·I)', A: [[2, 0, 0], [0, 2, 0], [0, 0, 2]] },
  half: { name: 'Metade (½·I)', A: [[0.5, 0, 0], [0, 0.5, 0], [0, 0, 0.5]] },
};
type StepId = keyof typeof STEPS;

const PRESETS: { label: string; steps: StepId[] }[] = [
  { label: 'Ordem importa: vermelho → troca', steps: ['red', 'swapRG'] },
  { label: 'Clipping: dobrar → metade', steps: ['double', 'half'] },
  { label: 'Sépia → cinza', steps: ['sepia', 'grayscale'] },
];

const opOf = (A: Mat3, space: ColorSpace): MatrixOp => ({ kind: 'matrix', A, b: [0, 0, 0], space });

export function CompositionPanel(props: {
  space: ColorSpace;
  hasImage: boolean;
  countComposition: (ops: MatrixOp[], space: ColorSpace) => Promise<{ differing: number; total: number } | null>;
  onApply: (C: Mat3) => void;
}) {
  const [steps, setSteps] = useState<StepId[]>(['red', 'swapRG']);
  const [count, setCount] = useState<{ differing: number; total: number } | null>(null);
  const [counting, setCounting] = useState(false);

  const mats = steps.map((s) => STEPS[s].A);
  const C = useMemo(() => compose(mats), [steps]); // eslint-disable-line react-hooks/exhaustive-deps
  const Crev = useMemo(() => compose([...mats].reverse()), [steps]); // eslint-disable-line react-hooks/exhaustive-deps
  const orderMatters = maxAbsDiff(C[0], Crev[0]) + maxAbsDiff(C[1], Crev[1]) + maxAbsDiff(C[2], Crev[2]) > 1e-12;
  const { countComposition, space, hasImage } = props;

  useEffect(() => {
    if (!hasImage || steps.length < 2) {
      setCount(null);
      return;
    }
    let alive = true;
    setCounting(true);
    countComposition(steps.map((s) => opOf(STEPS[s].A, space)), space)
      .then((r) => alive && setCount(r))
      .catch(() => alive && setCount(null))
      .finally(() => alive && setCounting(false));
    return () => {
      alive = false;
    };
  }, [steps, space, hasImage, countComposition]);

  const product = steps.map((_, i) => 'A' + (steps.length - i)).join('·');
  return (
    <div className="stack">
      <p className="muted">
        Aplicar A₁ e depois A₂ equivale a multiplicar pela matriz <strong>C = A₂·A₁</strong> — a primeira transformação fica
        mais à direita.
      </p>
      <div className="row" role="group" aria-label="Exemplos prontos">
        {PRESETS.map((p) => (
          <button key={p.label} type="button" className="btn btn-sm" onClick={() => setSteps(p.steps)}>
            {p.label}
          </button>
        ))}
      </div>
      <ol className="stack" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
        {steps.map((s, i) => (
          <li key={i} className="row">
            <span className="mono faint">A{i + 1}</span>
            <select
              className="num-input"
              style={{ width: 'auto', textAlign: 'left' }}
              value={s}
              aria-label={'Transformação ' + (i + 1)}
              onChange={(e) => setSteps(steps.map((x, j) => (j === i ? (e.target.value as StepId) : x)))}
            >
              {Object.entries(STEPS).map(([id, st]) => (
                <option key={id} value={id}>{st.name}</option>
              ))}
            </select>
            <MatrixView m={STEPS[s].A} digits={3} label={'Matriz A' + (i + 1)} />
            {steps.length > 1 && (
              <button type="button" className="icon-btn" aria-label={'Remover A' + (i + 1)} onClick={() => setSteps(steps.filter((_, j) => j !== i))}>
                <Trash2 size={15} aria-hidden="true" />
              </button>
            )}
          </li>
        ))}
      </ol>
      {steps.length < 3 && (
        <button type="button" className="btn btn-sm" style={{ justifySelf: 'start' }} onClick={() => setSteps([...steps, 'grayscale'])}>
          <Plus size={15} aria-hidden="true" /> Adicionar transformação
        </button>
      )}
      <div className="card stack">
        <h3>
          <ArrowDown size={15} aria-hidden="true" style={{ display: 'inline', verticalAlign: '-2px' }} /> Matriz composta C = {product}
        </h3>
        <MatrixView m={C} digits={4} label="Matriz composta C" />
        {steps.length > 1 &&
          (orderMatters ? (
            <Notice tone="warn">
              <p>Invertendo a ordem, o produto muda: a multiplicação de matrizes <strong>não é comutativa</strong> neste caso.</p>
            </Notice>
          ) : (
            <Notice tone="info">
              <p>Invertendo a ordem, o produto é o mesmo (estas matrizes comutam — o que não acontece em geral).</p>
            </Notice>
          ))}
        <button type="button" className="btn" onClick={() => props.onApply(C)}>
          Aplicar C no estúdio (como matriz personalizada)
        </button>
      </div>
      <div className="card stack">
        <h3>Composição matemática × filtros aplicados um por um</h3>
        <p className="muted">
          Um editor de imagens comum aplica cada filtro e grava o resultado em 8 bits: a cada etapa há clipping (0–255) e
          arredondamento, que não são lineares. A composição matemática faz isso uma única vez, no final.
        </p>
        {!hasImage && <Notice tone="info"><p>Escolha uma imagem para contar as diferenças.</p></Notice>}
        {hasImage && steps.length < 2 && <Notice tone="info"><p>Adicione pelo menos duas transformações.</p></Notice>}
        {counting && (
          <div className="loading" role="status">
            <span className="spinner" aria-hidden="true" /> Contando pixels…
          </div>
        )}
        {!counting && count && (
          <Notice tone={count.differing === 0 ? 'ok' : 'warn'} live>
            <p>
              <strong>{count.differing.toLocaleString('pt-BR')}</strong> de {count.total.toLocaleString('pt-BR')} pixels (
              {fmt((100 * count.differing) / count.total, 2)}%) da pré-visualização ficam diferentes entre C·v e a aplicação
              sequencial.{' '}
              {count.differing === 0
                ? 'Nenhum valor intermediário saiu do intervalo nem perdeu precisão relevante.'
                : 'A diferença vem do clipping e do arredondamento entre as etapas.'}
            </p>
          </Notice>
        )}
      </div>
    </div>
  );
}
