/**
 * MÓDULO 2 — Simulador de Daltonismo.
 * Protanopia/deuteranopia: Machado et al. (2009). Tritanopia: Brettel et al. (1997).
 * Sempre em RGB linear (exceto na demonstração explícita do erro "ignorar a gama").
 */
import { useMemo, useState } from 'react';
import { Download, Info, SlidersHorizontal } from 'lucide-react';
import { cvdOp, supportsSeverity, type CvdType } from '../../core/simulations';
import { tracePixel } from '../../core/transformations/pipeline';
import type { ColorOp } from '../../core/transformations/types';
import { det } from '../../core/linear-algebra/mat3';
import { deltaE76, linearRgbToLab } from '../../core/color-spaces/lab';
import { decode8 } from '../../core/color-spaces/srgb';
import { useImage } from '../../state/imageStore';
import { useImagePipeline } from '../../hooks/useImagePipeline';
import { downloadBlob, exportName, readOriginalPixel } from '../../lib/imageIO';
import { ImageSourcePicker } from '../../components/image/ImageSourcePicker';
import { CompareView, type Pick } from '../../components/image/CompareView';
import { fmt, MatrixView, Swatch } from '../../components/mathematics/MathViews';
import { LinearityBadge, Notice, Segmented, Slider, Switch } from '../../components/ui/Controls';
import { PixelInspector } from '../filter-studio/PixelInspector';
import { navigate } from '../../router';
import { CVD_INFO, EVERYDAY, REFERENCE_COLORS } from './content';

const TYPES: { value: CvdType; label: string }[] = [
  { value: 'protanopia', label: 'Protanopia' },
  { value: 'deuteranopia', label: 'Deuteranopia' },
  { value: 'tritanopia', label: 'Tritanopia' },
];

export function ColorVision() {
  const { source, preview } = useImage();
  const [type, setType] = useState<CvdType>('deuteranopia');
  const [severity, setSeverity] = useState(1);
  const [ignoreGamma, setIgnoreGamma] = useState(false);
  const [pick, setPick] = useState<Pick | null>(null);
  const [exporting, setExporting] = useState(false);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'warn' | 'err'; text: string } | null>(null);

  const canSeverity = supportsSeverity(type);
  const wrongAllowed = type !== 'tritanopia';
  const op: ColorOp = useMemo(() => {
    const base = cvdOp(type, severity);
    return ignoreGamma && wrongAllowed && base.kind === 'matrix' ? { ...base, space: 'srgb-encoded' } : base;
  }, [type, severity, ignoreGamma, wrongAllowed]);
  const { output, busy, ms, exportImage } = useImagePipeline(preview, op);
  const info = CVD_INFO[type];

  const coords: [number, number] | null =
    pick && source ? [Math.floor(pick.u * source.width), Math.floor(pick.v * source.height)] : null;
  const pixel = useMemo(
    () => (coords && source ? readOriginalPixel(source.bitmap, coords[0], coords[1]) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [source, coords?.[0], coords?.[1]],
  );

  const simulate = (rgb: [number, number, number]) => tracePixel(op, rgb).output8;
  const dE = (a: readonly number[], b: readonly number[]) =>
    deltaE76(linearRgbToLab(decode8(a as [number, number, number])), linearRgbToLab(decode8(b as [number, number, number])));

  const doExport = async () => {
    if (!source) return;
    setExporting(true);
    setMsg(null);
    try {
      const r = await exportImage(source.bitmap, op);
      downloadBlob(r.blob, exportName(source.name, type));
      setMsg({ tone: r.scaled ? 'warn' : 'ok', text: 'PNG exportado em ' + r.width + '×' + r.height + ' px' + (r.scaled ? ' (reduzido: o original excede o limite de canvas do navegador).' : ' (resolução original).') });
    } catch (e) {
      setMsg({ tone: 'err', text: 'Falha na exportação: ' + (e instanceof Error ? e.message : String(e)) });
    } finally {
      setExporting(false);
    }
  };

  const label = info.title + (canSeverity && severity < 1 ? ' (' + fmt(severity * 100, 0) + '%)' : '');

  return (
    <div className="container page">
      <div className="page-head">
        <div className="eyebrow">Módulo 2</div>
        <h1>Simulador de Daltonismo</h1>
        <p>
          Veja como uma imagem pode ser percebida com diferentes deficiências na visão das cores. Cada simulação é uma
          transformação do vetor de cor de cada pixel, aplicada em RGB linear.
        </p>
        <Notice tone="info">
          <p>
            As simulações são <strong>aproximações computacionais</strong> baseadas em modelos publicados. Elas não reproduzem
            exatamente a experiência de cada pessoa e o ColorLab não é uma ferramenta de diagnóstico.
          </p>
        </Notice>
      </div>

      {!source || !preview ? (
        <ImageSourcePicker />
      ) : (
        <div className="workspace">
          <div className="stack" style={{ minWidth: 0 }}>
            <div className="stage">
              <CompareView before={preview} after={output} pick={pick} onPick={setPick} afterLabel={label} busy={busy} />
            </div>
            <div className="row">
              <span className="faint">
                {source.name} · {source.width}×{source.height} px
                {ms !== null ? ' · ' + Math.round(ms) + ' ms' : ''}
              </span>
              <span className="spacer" />
              <button type="button" className="btn btn-sm" onClick={() => navigate('studio')}>
                <SlidersHorizontal size={15} aria-hidden="true" /> Abrir no estúdio
              </button>
              <button type="button" className="btn btn-sm btn-primary" onClick={doExport} disabled={exporting}>
                {exporting ? <span className="spinner" aria-hidden="true" /> : <Download size={15} aria-hidden="true" />}
                {exporting ? 'Exportando…' : 'Exportar PNG'}
              </button>
            </div>
            {msg && <Notice tone={msg.tone} live><p>{msg.text}</p></Notice>}

            <div className="card stack">
              <h2 className="card-title">Pixel selecionado</h2>
              <PixelInspector op={op} pixel={pixel} coords={coords} />
            </div>

            <div className="card stack">
              <h2 className="card-title">Exemplos do cotidiano</h2>
              <p className="muted" style={{ margin: 0 }}>
                ΔE*ab mede a distância entre duas cores no espaço CIELAB (quanto menor, mais parecidas). Os valores abaixo
                são calculados agora, com o modelo selecionado.
              </p>
              <div className="table-scroll" tabIndex={0} role="region" aria-label="Exemplos do cotidiano">
                <table className="data">
                  <thead>
                    <tr>
                      <th scope="col">Situação</th>
                      <th scope="col">Visão típica</th>
                      <th scope="col">Simulada</th>
                      <th scope="col">ΔE típico</th>
                      <th scope="col">ΔE simulado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {EVERYDAY.map((p) => {
                      const sa = simulate(p.a.rgb as [number, number, number]);
                      const sb = simulate(p.b.rgb as [number, number, number]);
                      return (
                        <tr key={p.context}>
                          <td>{p.context}<div className="faint">{p.a.name} × {p.b.name}</div></td>
                          <td><span className="row" style={{ flexWrap: 'nowrap', gap: 4 }}><Swatch v={p.a.rgb} label={p.a.name} /><Swatch v={p.b.rgb} label={p.b.name} /></span></td>
                          <td><span className="row" style={{ flexWrap: 'nowrap', gap: 4 }}><Swatch v={sa} label={p.a.name + ' simulado'} /><Swatch v={sb} label={p.b.name + ' simulado'} /></span></td>
                          <td className="num">{fmt(dE(p.a.rgb, p.b.rgb), 1)}</td>
                          <td className="num">{fmt(dE(sa, sb), 1)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
            <details className="card">
              <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Trocar imagem</summary>
              <div style={{ marginTop: 12 }}>
                <ImageSourcePicker compact />
              </div>
            </details>
          </div>

          <aside className="workspace-side stack" aria-label="Controles da simulação">
            <div className="card stack">
              <h2 className="card-title">Tipo de simulação</h2>
              <Segmented label="Tipo de deficiência" value={type} options={TYPES} onChange={(t) => { setType(t); setMsg(null); }} />
              <Slider
                label="Severidade"
                value={canSeverity ? severity : 1}
                min={0}
                max={1}
                step={0.01}
                onChange={setSeverity}
                disabled={!canSeverity}
                format={(x) => fmt(x * 100, 0) + '%'}
                hint={
                  canSeverity
                    ? '0% = visão típica; 100% = dicromacia. Entre os níveis tabelados (passo 10%), a matriz é interpolada, como recomendam os autores.'
                    : 'O modelo de Brettel (1997) descreve apenas a dicromacia completa: não há parâmetro de severidade.'
                }
              />
              <Switch
                label="Demonstrar o erro: ignorar a gama (aplicar a matriz direto nos valores 0–255)"
                checked={ignoreGamma && wrongAllowed}
                disabled={!wrongAllowed}
                onChange={setIgnoreGamma}
              />
              {ignoreGamma && wrongAllowed && (
                <Notice tone="warn">
                  <p>
                    Modo incorreto ativado de propósito: o modelo exige RGB linear. Compare com o resultado correto
                    desligando a opção.
                  </p>
                </Notice>
              )}
            </div>

            <div className="card stack">
              <h2 className="card-title">
                Transformação <span className="spacer" />
                <LinearityBadge kind={op.kind === 'piecewise' ? 'piecewise-linear' : 'linear'} />
              </h2>
              {op.kind === 'matrix' ? (
                <>
                  <div className="eq">
                    <span>v′ =</span>
                    <MatrixView m={op.A} digits={4} label="Matriz de simulação Φ" />
                    <span>· v</span>
                  </div>
                  <p className="faint" style={{ margin: 0 }}>det Φ = {fmt(det(op.A), 6)}</p>
                </>
              ) : (
                <>
                  {op.pieces.map((M, i) => (
                    <div key={i} className="stack">
                      <span className="faint">{op.pieceLabels[i]}</span>
                      <MatrixView m={M} digits={4} label={'Matriz da ' + op.pieceLabels[i]} />
                    </div>
                  ))}
                  <p className="faint" style={{ margin: 0 }}>
                    Cada pixel usa uma das duas matrizes, conforme o lado do plano que contém o eixo dos cinzas.
                  </p>
                </>
              )}
            </div>

            <div className="card stack">
              <h2 className="card-title"><Info size={16} aria-hidden="true" /> {info.title}</h2>
              <dl className="kv">
                <dt>Cone afetado</dt>
                <dd style={{ fontFamily: 'inherit' }}>{info.cone}</dd>
              </dl>
              <p style={{ margin: 0 }}>{info.summary}</p>
              <p className="muted" style={{ margin: 0 }}>{info.confusions}</p>
              <p className="faint" style={{ margin: 0 }}>Modelo: {info.model}</p>
            </div>

            <div className="card stack">
              <h2 className="card-title">Componentes afetados</h2>
              <table className="data">
                <thead>
                  <tr>
                    <th scope="col">Cor</th>
                    <th scope="col">Original</th>
                    <th scope="col">Simulada</th>
                  </tr>
                </thead>
                <tbody>
                  {REFERENCE_COLORS.map((c) => {
                    const s = simulate(c.rgb as [number, number, number]);
                    return (
                      <tr key={c.name}>
                        <td>{c.name}</td>
                        <td><span className="row" style={{ gap: 6 }}><Swatch v={c.rgb} label={c.name} /><span className="mono faint">{c.rgb.join(',')}</span></span></td>
                        <td><span className="row" style={{ gap: 6 }}><Swatch v={s} label={c.name + ' simulado'} /><span className="mono faint">{s.join(',')}</span></span></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
