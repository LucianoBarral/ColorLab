/** Visualização de matrizes, vetores e amostras de cor. */
import { useEffect, useState } from 'react';
import type { Mat3, Vec3 } from '../../core/linear-algebra/mat3';

const CH = ['R', 'G', 'B'] as const;
const CH_CLS = ['ch-r', 'ch-g', 'ch-b'] as const;

/** Formata número com vírgula decimal (pt-BR), sem "-0". */
export function fmt(x: number, digits = 3): string {
  const v = Math.abs(x) < 0.5 * Math.pow(10, -digits) ? 0 : x;
  return v.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: digits, useGrouping: false });
}

/** Cor CSS de um vetor em 0–255 (com clipping só para EXIBIÇÃO). */
export const rgbCss = (v: Vec3) =>
  'rgb(' + v.map((x) => Math.round(Math.min(255, Math.max(0, x)))).join(' ') + ')';

export function Swatch({ v, large, label }: { v: Vec3; large?: boolean; label?: string }) {
  return (
    <span
      className={'swatch' + (large ? ' swatch-lg' : '')}
      style={{ background: rgbCss(v) }}
      role="img"
      aria-label={label ?? 'amostra da cor ' + v.map((x) => Math.round(x)).join(', ')}
    />
  );
}

export function MatrixView({ m, digits = 3, label }: { m: Mat3; digits?: number; label: string }) {
  return (
    <div className="matrix" style={{ gridTemplateColumns: 'repeat(3, auto)' }} role="table" aria-label={label}>
      {m.map((row, i) => (
        <div key={i} role="row" style={{ display: 'contents' }}>
          {row.map((x, j) => (
            <span
              key={j}
              role="cell"
              aria-label={'linha ' + CH[i] + ', coluna ' + CH[j] + ': ' + fmt(x, digits)}
              className={'matrix-cell' + (Math.abs(x) < 1e-12 ? ' is-zero' : '')}
            >
              {fmt(x, digits)}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

export function VectorView({ v, digits = 2, label }: { v: Vec3; digits?: number; label: string }) {
  return (
    <div className="matrix" style={{ gridTemplateColumns: 'auto' }} role="table" aria-label={label}>
      {v.map((x, i) => (
        <div key={i} role="row" style={{ display: 'contents' }}>
          <span role="cell" className={'matrix-cell ' + CH_CLS[i]} aria-label={CH[i] + ': ' + fmt(x, digits)}>
            {fmt(x, digits)}
          </span>
        </div>
      ))}
    </div>
  );
}

/** Aceita "0,5", "0.5", "-1" etc. Retorna NaN se o texto não for um número. */
export function parseDecimal(t: string): number {
  const s = t.trim().replace(',', '.');
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(s)) return NaN;
  return Number(s);
}

/** Campo numérico que só propaga valores válidos e marca entradas inválidas (texto + borda). */
export function NumberField(props: {
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  digits?: number;
  label: string;
}) {
  const digits = props.digits ?? 4;
  const [text, setText] = useState(fmt(props.value, digits));
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (!focused) setText(fmt(props.value, digits));
  }, [props.value, focused, digits]);
  const n = parseDecimal(text);
  const invalid = !Number.isFinite(n) || n < props.min || n > props.max;
  return (
    <input
      className="num-input"
      inputMode="decimal"
      aria-label={props.label}
      aria-invalid={invalid}
      title={invalid ? 'Digite um número entre ' + props.min + ' e ' + props.max : undefined}
      value={text}
      onFocus={() => setFocused(true)}
      onBlur={() => {
        setFocused(false);
        setText(fmt(props.value, digits));
      }}
      onChange={(e) => {
        const t = e.target.value;
        setText(t);
        const v = parseDecimal(t);
        if (Number.isFinite(v) && v >= props.min && v <= props.max) props.onChange(v);
      }}
      onKeyDown={(e) => {
        if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
        e.preventDefault();
        const step = props.step ?? 0.1;
        const v = Math.min(props.max, Math.max(props.min, props.value + (e.key === 'ArrowUp' ? step : -step)));
        const r = Math.round(v * 1e6) / 1e6;
        props.onChange(r);
        setText(fmt(r, digits));
      }}
    />
  );
}

export function MatrixEditor({ m, onChange, label }: { m: Mat3; onChange: (m: Mat3) => void; label: string }) {
  const set = (i: number, j: number, x: number) =>
    onChange(m.map((row, a) => row.map((y, b) => (a === i && b === j ? x : y))) as unknown as Mat3);
  return (
    <div className="matrix-editor" role="group" aria-label={label}>
      <span />
      {CH.map((c, j) => (
        <span key={c} className={'ch-label ' + CH_CLS[j]} aria-hidden="true">{c}</span>
      ))}
      {m.map((row, i) => (
        <div key={i} style={{ display: 'contents' }}>
          <span className={'ch-label ' + CH_CLS[i]} aria-hidden="true">{CH[i] + '′'}</span>
          {row.map((x, j) => (
            <NumberField
              key={j}
              value={x}
              min={-10}
              max={10}
              label={'Peso de ' + CH[j] + ' na saída ' + CH[i]}
              onChange={(v) => set(i, j, v)}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
