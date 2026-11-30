/**
 * MÓDULO 3 — Desafio das Cores.
 * Placas de pontos ORIGINAIS geradas proceduralmente, inspiradas nas placas de Ishihara.
 * Não é teste clínico e a pontuação não é diagnóstico.
 */
import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Eye, RotateCcw, XCircle } from 'lucide-react';
import { LEVELS, pickConfusionPair, pickControlPair, type ColorPair, type Level } from '../../core/challenge/colors';
import { generatePlate, DEFAULT_PLATE, type Dot } from '../../core/challenge/plate';
import { mulberry32 } from '../../core/challenge/rng';
import { cvdOp, type CvdType } from '../../core/simulations';
import { applyToBuffer } from '../../core/transformations/pipeline';
import { fmt, Swatch } from '../../components/mathematics/MathViews';
import { Notice, Segmented, Switch } from '../../components/ui/Controls';
import { digitMask } from './digitMask';

type Focus = CvdType | 'mixed';
type Answer = number | 'none';

interface Plate {
  digit: number;
  type: CvdType;
  control: boolean;
  pair: ColorPair;
  dots: Dot[];
}

const TYPE_NAME: Record<CvdType, string> = { protanopia: 'protanopia', deuteranopia: 'deuteranopia', tritanopia: 'tritanopia' };
const ROUND_SIZE = 8;
const CONTROL_POSITIONS = [0, 5];

function buildRound(level: Level, focus: Focus, seed: number): Plate[] {
  const order: CvdType[] = ['protanopia', 'deuteranopia', 'tritanopia'];
  const plates: Plate[] = [];
  for (let i = 0; i < ROUND_SIZE; i++) {
    const rng = mulberry32(seed + i * 7919);
    const type = focus === 'mixed' ? order[i % 3] : focus;
    const control = CONTROL_POSITIONS.includes(i);
    let pair: ColorPair | null = null;
    for (let tries = 0; !pair && tries < 5; tries++) pair = control ? pickControlPair(type, rng) : pickConfusionPair(type, level, rng);
    if (!pair) throw new Error('não foi possível gerar cores para a placa');
    const digit = Math.floor(rng() * 10);
    plates.push({ digit, type, control, pair, dots: generatePlate(pair, digitMask(digit), rng) });
  }
  return plates;
}

function PlateCanvas({ plate, simulate }: { plate: Plate; simulate: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const S = DEFAULT_PLATE.size;
    c.width = Math.round(S * dpr);
    c.height = Math.round(S * dpr);
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, S, S);
    for (const d of plate.dots) {
      ctx.fillStyle = 'rgb(' + d.color8.join(' ') + ')';
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
    if (simulate) {
      const img = ctx.getImageData(0, 0, c.width, c.height);
      applyToBuffer(cvdOp(plate.type, 1), img.data, img.data);
      ctx.putImageData(img, 0, 0);
    }
  }, [plate, simulate]);
  return (
    <canvas
      ref={ref}
      className="plate-canvas"
      role="img"
      aria-label={'Placa de pontos coloridos' + (simulate ? ', vista através da simulação de ' + TYPE_NAME[plate.type] : '') + '. Identifique o número escondido.'}
    />
  );
}

export function ColorChallenge() {
  const [phase, setPhase] = useState<'setup' | 'loading' | 'playing' | 'results'>('setup');
  const [level, setLevel] = useState<Level>('easy');
  const [focus, setFocus] = useState<Focus>('mixed');
  const [plates, setPlates] = useState<Plate[]>([]);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [simulate, setSimulate] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const start = () => {
    setPhase('loading');
    setError(null);
    // gera fora do ciclo de renderização para o indicador de carregamento aparecer
    setTimeout(() => {
      try {
        setPlates(buildRound(level, focus, Math.floor(Math.random() * 1e9)));
        setIndex(0);
        setAnswers([]);
        setSimulate(false);
        setPhase('playing');
      } catch (e) {
        setError('Não foi possível gerar as placas: ' + (e instanceof Error ? e.message : String(e)));
        setPhase('setup');
      }
    }, 30);
  };

  const plate = plates[index];
  const answered = answers.length > index;
  const given = answers[index];
  const correct = answered && given === plate?.digit;
  const score = answers.filter((a, i) => a === plates[i]?.digit).length;

  const answer = (a: Answer) => {
    if (answered) return;
    setAnswers([...answers, a]);
  };
  const next = () => {
    setSimulate(false);
    if (index + 1 >= plates.length) setPhase('results');
    else setIndex(index + 1);
  };

  return (
    <div className="container page">
      <div className="page-head">
        <div className="eyebrow">Módulo 3</div>
        <h1>Desafio das Cores</h1>
        <p>
          Placas de pontos coloridos, geradas na hora, escondem um número. As cores da figura e do fundo são escolhidas
          pela própria matemática do simulador: elas diferem por um vetor do <strong>núcleo</strong> da matriz de
          dicromacia, então ficam quase idênticas depois da simulação.
        </p>
        <Notice tone="info">
          <p>
            Atividade educativa inspirada nas placas de Ishihara. <strong>Não é um teste clínico</strong> e a pontuação não
            indica daltonismo: a cor exibida depende da tela, do brilho e da iluminação do ambiente.
          </p>
        </Notice>
      </div>

      {(phase === 'setup' || phase === 'loading') && (
        <div className="card stack" style={{ maxWidth: 640 }}>
          <h2 className="card-title">Configurar desafio</h2>
          <div className="field">
            <span className="field-label">Dificuldade</span>
            <Segmented
              label="Dificuldade"
              value={level}
              onChange={setLevel}
              options={[
                { value: 'easy', label: 'Fácil' },
                { value: 'medium', label: 'Médio' },
                { value: 'hard', label: 'Difícil' },
              ]}
            />
            <span className="faint">
              Diferença de cor (ΔE*ab) entre figura e fundo na visão típica: {LEVELS[level].minNormal}–{LEVELS[level].maxNormal}.
              Quanto menor, mais difícil. Estes limites são parâmetros de design educativo, não valores clínicos.
            </span>
          </div>
          <div className="field">
            <span className="field-label">Tipo de confusão explorada</span>
            <Segmented
              label="Tipo de confusão"
              value={focus}
              onChange={setFocus}
              options={[
                { value: 'mixed', label: 'Misto' },
                { value: 'protanopia', label: 'Protan' },
                { value: 'deuteranopia', label: 'Deutan' },
                { value: 'tritanopia', label: 'Tritan' },
              ]}
            />
          </div>
          <p className="faint" style={{ margin: 0 }}>
            {ROUND_SIZE} placas por rodada, incluindo {CONTROL_POSITIONS.length} placas de controle (visíveis também sob as
            simulações).
          </p>
          {error && <Notice tone="err" live><p>{error}</p></Notice>}
          <button type="button" className="btn btn-primary" onClick={start} disabled={phase === 'loading'} style={{ justifySelf: 'start' }}>
            {phase === 'loading' ? <span className="spinner" aria-hidden="true" /> : null}
            {phase === 'loading' ? 'Gerando placas…' : 'Começar'}
          </button>
        </div>
      )}

      {phase === 'playing' && plate && (
        <div className="workspace">
          <div className="card stack">
            <div className="row">
              <span className="mono faint">Placa {index + 1} de {plates.length}</span>
              <span className="spacer" />
              <span className="mono faint" aria-live="polite">Acertos: {score}</span>
            </div>
            <div className="progress" aria-hidden="true">
              <div style={{ width: ((index + (answered ? 1 : 0)) / plates.length) * 100 + '%' }} />
            </div>
            <div className="plate-wrap">
              <PlateCanvas plate={plate} simulate={simulate} />
            </div>
            <Switch
              label={'Ver através da simulação de ' + TYPE_NAME[plate.type]}
              checked={simulate}
              onChange={setSimulate}
            />
          </div>

          <aside className="workspace-side stack" aria-label="Resposta">
            <div className="card stack">
              <h2 className="card-title">Qual número você vê?</h2>
              <div className="answers" role="group" aria-label="Opções de resposta">
                {Array.from({ length: 10 }, (_, d) => (
                  <button
                    key={d}
                    type="button"
                    className={'btn answer-btn' + (answered && d === plate.digit ? ' is-correct' : '') + (answered && given === d && d !== plate.digit ? ' is-wrong' : '')}
                    onClick={() => answer(d)}
                    disabled={answered && d !== plate.digit && given !== d}
                    aria-pressed={given === d}
                  >
                    {d}
                  </button>
                ))}
              </div>
              <button type="button" className={'btn' + (answered && given === 'none' ? ' answer-btn is-wrong' : '')} onClick={() => answer('none')} disabled={answered && given !== 'none'}>
                Não vejo número
              </button>
              {answered && (
                <div className="stack" role="status">
                  {correct ? (
                    <Notice tone="ok"><p><strong>Correto!</strong> O número era {plate.digit}.</p></Notice>
                  ) : (
                    <Notice tone="err"><p><strong>Não foi desta vez.</strong> O número era {plate.digit}.</p></Notice>
                  )}
                  <div className="card stack" style={{ background: 'var(--surface-2)' }}>
                    <div className="row">
                      <Swatch v={plate.pair.figure8} label="cor da figura" />
                      <span className="mono">figura [{plate.pair.figure8.join(', ')}]</span>
                    </div>
                    <div className="row">
                      <Swatch v={plate.pair.background8} label="cor do fundo" />
                      <span className="mono">fundo [{plate.pair.background8.join(', ')}]</span>
                    </div>
                    <dl className="kv">
                      <dt>ΔE visão típica</dt>
                      <dd>{fmt(plate.pair.deltaENormal, 1)}</dd>
                      <dt>ΔE com {TYPE_NAME[plate.type]}</dt>
                      <dd>{fmt(plate.pair.deltaESimulated, 1)}</dd>
                    </dl>
                    <p className="faint" style={{ margin: 0 }}>
                      {plate.control
                        ? 'Placa de controle: as cores continuam diferentes também sob a simulação, então quase todos conseguem ler o número.'
                        : 'A diferença entre figura e fundo foi escolhida na direção do núcleo da matriz de ' + TYPE_NAME[plate.type] + ': depois da transformação, o contraste quase desaparece. Ative "ver através da simulação" para conferir.'}
                    </p>
                  </div>
                  <button type="button" className="btn btn-primary" onClick={next}>
                    {index + 1 >= plates.length ? 'Ver resultados' : 'Próxima placa'}
                  </button>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}

      {phase === 'results' && (
        <div className="card stack">
          <h2>Resultado: {score} de {plates.length} placas</h2>
          <Notice tone="info">
            <p>
              Lembre-se: este desafio é educativo. Errar placas não significa ter daltonismo, e acertar todas não significa
              o contrário. Para uma avaliação, procure um profissional de saúde ocular.
            </p>
          </Notice>
          <div className="table-scroll" tabIndex={0} role="region" aria-label="Resultado por placa">
            <table className="data">
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">Tipo</th>
                  <th scope="col">Número</th>
                  <th scope="col">Sua resposta</th>
                  <th scope="col">ΔE típico</th>
                  <th scope="col">ΔE simulado</th>
                </tr>
              </thead>
              <tbody>
                {plates.map((p, i) => {
                  const a = answers[i];
                  const ok = a === p.digit;
                  return (
                    <tr key={i}>
                      <td className="num">{i + 1}</td>
                      <td>{p.control ? 'controle' : TYPE_NAME[p.type]}</td>
                      <td className="num">{p.digit}</td>
                      <td>
                        <span className="row" style={{ gap: 6, color: ok ? 'var(--ok)' : 'var(--err)' }}>
                          {ok ? <CheckCircle2 size={15} aria-hidden="true" /> : <XCircle size={15} aria-hidden="true" />}
                          {a === 'none' ? 'não viu' : a} — {ok ? 'certo' : 'errado'}
                        </span>
                      </td>
                      <td className="num">{fmt(p.pair.deltaENormal, 1)}</td>
                      <td className="num">{fmt(p.pair.deltaESimulated, 1)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="row">
            <button type="button" className="btn btn-primary" onClick={start}>
              <RotateCcw size={15} aria-hidden="true" /> Jogar de novo
            </button>
            <button type="button" className="btn" onClick={() => setPhase('setup')}>
              <Eye size={15} aria-hidden="true" /> Mudar configuração
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
