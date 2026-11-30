/**
 * MÓDULO 1 — Estúdio de Filtros.
 * Cada filtro é uma matriz aplicada a cada pixel: T(v) = A·v (+ b).
 */
import { useMemo, useState } from 'react';
import { Download, Eye, RotateCcw, Sigma } from 'lucide-react';
import { FILTERS, filterOp, withIntensity, type FilterId } from '../../core/filters/catalog';
import { classify } from '../../core/transformations/types';
import { det, rank, type Mat3, type Vec3 } from '../../core/linear-algebra/mat3';
import { useImage } from '../../state/imageStore';
import { useImagePipeline } from '../../hooks/useImagePipeline';
import { downloadBlob, exportName, readOriginalPixel } from '../../lib/imageIO';
import { ImageSourcePicker } from '../../components/image/ImageSourcePicker';
import { CompareView, type Pick } from '../../components/image/CompareView';
import { fmt, MatrixEditor, MatrixView, VectorView } from '../../components/mathematics/MathViews';
import { LinearityBadge, Notice, Segmented, Slider, Switch, Tabs } from '../../components/ui/Controls';
import { PixelInspector } from './PixelInspector';
import { PropertiesPanel } from './PropertiesPanel';
import { CompositionPanel } from './CompositionPanel';
import { ClassificationPanel } from './ClassificationPanel';
import { navigate } from '../../router';

const DEFAULT_CUSTOM: Mat3 = [
  [1, 0, 0],
  [0, 0.5, 0],
  [0, 0, 1],
];
const CUSTOM_EXPLANATION =
  'Cada linha da matriz define um canal de saída como combinação dos canais de entrada. O exemplo inicial reduz o verde pela metade: [200, 100, 50] → [200, 50, 50].';
const FILTER_OPTIONS: { value: FilterId; label: string }[] = [
  { value: 'red', label: 'Vermelho' },
  { value: 'green', label: 'Verde' },
  { value: 'blue', label: 'Azul' },
  { value: 'grayscale', label: 'Cinza' },
  { value: 'negative', label: 'Negativo' },
  { value: 'sepia', label: 'Sépia' },
  { value: 'custom', label: 'Personalizada' },
];
type Tab = 'inspector' | 'properties' | 'composition' | 'classification';
const CH = ['R', 'G', 'B'] as const;
/** Constante de módulo: um array novo a cada renderização mudaria a dependência do useMemo e
 *  dispararia o processamento em ciclo (defeito encontrado pelos testes E2E). */
const ZERO_B: Vec3 = [0, 0, 0];

export function FilterStudio() {
  const { source, preview } = useImage();
  const [filter, setFilter] = useState<FilterId>('grayscale');
  const [t, setT] = useState(1);
  const [linearSpace, setLinearSpace] = useState(false);
  const [custom, setCustom] = useState<Mat3>(DEFAULT_CUSTOM);
  const [pick, setPick] = useState<Pick | null>(null);
  const [tab, setTab] = useState<Tab>('inspector');
  const [exporting, setExporting] = useState(false);
  const [exportMsg, setExportMsg] = useState<{ tone: 'ok' | 'warn' | 'err'; text: string } | null>(null);

  const def = filter === 'custom' ? null : FILTERS[filter];
  const baseA: Mat3 = def ? def.A : custom;
  const baseB: Vec3 = def ? def.b : ZERO_B;
  const space = linearSpace ? 'linear-rgb' : 'srgb-encoded';
  const op = useMemo(() => filterOp(baseA, baseB, t, space), [baseA, baseB, t, space]);
  const eff = useMemo(() => withIntensity(baseA, baseB, t), [baseA, baseB, t]);
  const { output, busy, ms, countComposition, exportImage } = useImagePipeline(preview, op);

  const coords: [number, number] | null =
    pick && source ? [Math.floor(pick.u * source.width), Math.floor(pick.v * source.height)] : null;
  const pixel = useMemo(
    () => (coords && source ? readOriginalPixel(source.bitmap, coords[0], coords[1]) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [source, coords?.[0], coords?.[1]],
  );

  const name = def ? def.name : 'Matriz personalizada';
  const kind = classify(op);
  const d = det(eff.A);

  const restore = () => {
    setT(1);
    setLinearSpace(false);
    setCustom(DEFAULT_CUSTOM);
    setExportMsg(null);
  };

  const doExport = async () => {
    if (!source) return;
    setExporting(true);
    setExportMsg(null);
    try {
      const r = await exportImage(source.bitmap, op);
      downloadBlob(r.blob, exportName(source.name, filter));
      setExportMsg(
        r.scaled
          ? { tone: 'warn', text: 'Imagem exportada em ' + r.width + '×' + r.height + ' px: o original excede a área máxima de canvas suportada pelos navegadores.' }
          : { tone: 'ok', text: 'PNG exportado na resolução original (' + r.width + '×' + r.height + ' px) em ' + Math.round(r.ms) + ' ms.' },
      );
    } catch (e) {
      setExportMsg({ tone: 'err', text: 'Falha na exportação: ' + (e instanceof Error ? e.message : String(e)) });
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="container page">
      <div className="page-head">
        <div className="eyebrow">Módulo 1</div>
        <h1>Estúdio de Filtros</h1>
        <p>
          Cada pixel é um vetor v = [R, G, B]ᵀ. Um filtro é uma matriz A, e o novo pixel é T(v) = A·v. Escolha um filtro,
          ajuste a intensidade, edite a matriz e clique na imagem para ver a conta feita sobre um pixel.
        </p>
      </div>

      {!source || !preview ? (
        <ImageSourcePicker />
      ) : (
        <div className="workspace">
          <div className="stack" style={{ minWidth: 0 }}>
            <div className="stage">
              <CompareView before={preview} after={output} pick={pick} onPick={setPick} afterLabel={name} busy={busy} />
            </div>
            <div className="row">
              <span className="faint">
                {source.name} · {source.width}×{source.height} px
                {ms !== null ? ' · pré-visualização calculada em ' + Math.round(ms) + ' ms' : ''}
              </span>
              <span className="spacer" />
              <button type="button" className="btn btn-sm" onClick={() => navigate('vision')}>
                <Eye size={15} aria-hidden="true" /> Ver no simulador
              </button>
              <button type="button" className="btn btn-sm btn-primary" onClick={doExport} disabled={exporting}>
                {exporting ? <span className="spinner" aria-hidden="true" /> : <Download size={15} aria-hidden="true" />}
                {exporting ? 'Exportando…' : 'Exportar PNG'}
              </button>
            </div>
            {exportMsg && <Notice tone={exportMsg.tone} live><p>{exportMsg.text}</p></Notice>}

            <div className="card">
              <Tabs
                label="Painéis matemáticos"
                idPrefix="studio"
                value={tab}
                onChange={setTab}
                tabs={[
                  { value: 'inspector', label: 'Pixel selecionado' },
                  { value: 'properties', label: 'Propriedades' },
                  { value: 'composition', label: 'Composição' },
                  { value: 'classification', label: 'Linear × afim × não linear' },
                ]}
              />
              <div id="studio-panel" role="tabpanel" aria-labelledby={'studio-tab-' + tab}>
                {tab === 'inspector' && <PixelInspector op={op} pixel={pixel} coords={coords} />}
                {tab === 'properties' && <PropertiesPanel A={eff.A} b={eff.b} name={name} />}
                {tab === 'composition' && (
                  <CompositionPanel
                    space={space}
                    hasImage={!!preview}
                    countComposition={countComposition}
                    onApply={(C) => {
                      setCustom(C);
                      setFilter('custom');
                      setT(1);
                    }}
                  />
                )}
                {tab === 'classification' && <ClassificationPanel A={eff.A} b={eff.b} name={name} />}
              </div>
            </div>
            <details className="card">
              <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Trocar imagem</summary>
              <div style={{ marginTop: 12 }}>
                <ImageSourcePicker compact />
              </div>
            </details>
          </div>

          <aside className="workspace-side stack" aria-label="Controles do filtro">
            <div className="card stack">
              <h2 className="card-title">Filtro</h2>
              <Segmented label="Filtro" value={filter} options={FILTER_OPTIONS} onChange={(f) => { setFilter(f); setExportMsg(null); }} />
              <Slider
                label="Intensidade t"
                value={t}
                min={0}
                max={1}
                step={0.01}
                onChange={setT}
                format={(x) => fmt(x * 100, 0) + '%'}
                hint="A(t) = (1 − t)·I + t·A: em 0% nada muda; em 100% o filtro é aplicado por inteiro."
              />
              <Switch
                label="Aplicar em RGB linear (em vez de sRGB codificado)"
                checked={linearSpace}
                onChange={setLinearSpace}
              />
              <button type="button" className="btn btn-sm" onClick={restore} style={{ justifySelf: 'start' }}>
                <RotateCcw size={14} aria-hidden="true" /> Restaurar valores originais
              </button>
            </div>

            <div className="card stack">
              <h2 className="card-title">
                <Sigma size={16} aria-hidden="true" /> Matriz {t < 1 ? 'A(t)' : 'A'} <span className="spacer" />
                <LinearityBadge kind={kind} />
              </h2>
              {filter === 'custom' && t === 1 ? (
                <MatrixEditor m={custom} onChange={setCustom} label="Matriz personalizada 3×3" />
              ) : (
                <div className="eq">
                  <MatrixView m={eff.A} digits={4} label="Matriz da transformação" />
                  {eff.b.some((x) => x !== 0) && (
                    <>
                      <span className="eq-op">+</span>
                      <VectorView v={eff.b} digits={2} label="vetor de deslocamento b" />
                    </>
                  )}
                </div>
              )}
              {filter === 'custom' && t < 1 && (
                <Notice tone="info"><p>Para editar a matriz, volte a intensidade para 100%.</p></Notice>
              )}
              <dl className="kv">
                <dt>Determinante</dt>
                <dd>{fmt(d, 6)}</dd>
                <dt>Posto</dt>
                <dd>{rank(eff.A)}</dd>
                <dt>Inversível?</dt>
                <dd>{Math.abs(d) > 1e-9 ? 'sim' : 'não — informação é perdida'}</dd>
              </dl>
            </div>

            <div className="card stack">
              <h2 className="card-title">Como a matriz modifica R, G e B</h2>
              <div className="calc-lines" tabIndex={0} role="region" aria-label="Equações de cada canal">
                {[0, 1, 2].map((i) => (
                  <div key={i}>
                    <span className={'ch-' + 'rgb'[i]}>{CH[i]}′</span> ={' '}
                    {[0, 1, 2].map((j) => (j > 0 ? ' + ' : '') + fmt(eff.A[i][j], 4) + '·' + CH[j]).join('')}
                    {eff.b[i] !== 0 ? ' + ' + fmt(eff.b[i], 1) : ''}
                  </div>
                ))}
              </div>
              <p className="muted" style={{ margin: 0 }}>{def ? def.explanation : CUSTOM_EXPLANATION}</p>
              {def && <p className="faint" style={{ margin: 0 }}>Fonte: {def.source}</p>}
              {linearSpace && (
                <Notice tone="info">
                  <p>
                    Em RGB linear, a matriz atua sobre a quantidade de luz, não sobre os valores gravados. O resultado muda
                    porque a conversão de gama não é linear.
                  </p>
                </Notice>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
