/** Controles reutilizáveis. Estados nunca dependem só de cor: sempre há texto e/ou ícone. */
import { useId, type KeyboardEvent, type ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';

export function Segmented<T extends string>(props: {
  label: string;
  value: T;
  options: readonly { value: T; label: string; disabled?: boolean }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="segmented" role="group" aria-label={props.label}>
      {props.options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={props.value === o.value}
          disabled={o.disabled}
          onClick={() => props.onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Slider(props: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
  disabled?: boolean;
  hint?: ReactNode;
}) {
  const id = useId();
  const text = props.format ? props.format(props.value) : String(props.value);
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        <span>{props.label}</span>
        <output htmlFor={id}>{text}</output>
      </label>
      <input
        id={id}
        type="range"
        min={props.min}
        max={props.max}
        step={props.step}
        value={props.value}
        disabled={props.disabled}
        aria-valuetext={text}
        onChange={(e) => props.onChange(Number(e.target.value))}
      />
      {props.hint && <div className="faint">{props.hint}</div>}
    </div>
  );
}

export function Switch(props: { label: ReactNode; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <label className="switch">
      <input
        type="checkbox"
        role="switch"
        checked={props.checked}
        disabled={props.disabled}
        onChange={(e) => props.onChange(e.target.checked)}
      />
      <span>{props.label}</span>
    </label>
  );
}

const ICONS = { info: Info, ok: CheckCircle2, warn: AlertTriangle, err: XCircle } as const;

export function Notice(props: { tone: keyof typeof ICONS; children: ReactNode; live?: boolean }) {
  const Icon = ICONS[props.tone];
  return (
    <div className={'notice notice-' + props.tone} role={props.live ? 'status' : undefined}>
      <Icon size={16} aria-hidden="true" />
      <div>{props.children}</div>
    </div>
  );
}

export function Tabs<T extends string>(props: {
  label: string;
  value: T;
  tabs: readonly { value: T; label: string }[];
  onChange: (v: T) => void;
  idPrefix: string;
}) {
  const keys = props.tabs.map((t) => t.value);
  const onKey = (e: KeyboardEvent) => {
    const i = keys.indexOf(props.value);
    if (e.key === 'ArrowRight') props.onChange(keys[(i + 1) % keys.length]);
    if (e.key === 'ArrowLeft') props.onChange(keys[(i - 1 + keys.length) % keys.length]);
  };
  return (
    <div className="tabs" role="tablist" aria-label={props.label} onKeyDown={onKey}>
      {props.tabs.map((t) => (
        <button
          key={t.value}
          type="button"
          role="tab"
          id={props.idPrefix + '-tab-' + t.value}
          aria-controls={props.idPrefix + '-panel'}
          aria-selected={props.value === t.value}
          tabIndex={props.value === t.value ? 0 : -1}
          onClick={() => props.onChange(t.value)}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function LinearityBadge({ kind }: { kind: 'linear' | 'affine' | 'piecewise-linear' | 'nonlinear' }) {
  const map = {
    linear: { cls: 'badge-linear', text: 'linear' },
    affine: { cls: 'badge-affine', text: 'afim' },
    'piecewise-linear': { cls: 'badge-nonlinear', text: 'linear por partes' },
    nonlinear: { cls: 'badge-nonlinear', text: 'não linear' },
  } as const;
  const m = map[kind];
  return <span className={'badge ' + m.cls}>{m.text}</span>;
}
