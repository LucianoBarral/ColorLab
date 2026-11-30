/**
 * Comparação antes/depois com controle deslizante (mouse, toque e teclado)
 * e seleção de pixel (clique, toque ou setas do teclado).
 */
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { ChevronsLeftRight } from 'lucide-react';

export interface Pick {
  u: number;
  v: number;
}

export function CompareView(props: {
  before: ImageData;
  after: ImageData | null;
  pick: Pick | null;
  onPick: (p: Pick) => void;
  beforeLabel?: string;
  afterLabel?: string;
  busy?: boolean;
}) {
  const beforeRef = useRef<HTMLCanvasElement>(null);
  const afterRef = useRef<HTMLCanvasElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState(50);
  const dragging = useRef(false);

  useEffect(() => {
    const c = beforeRef.current;
    if (!c) return;
    c.width = props.before.width;
    c.height = props.before.height;
    c.getContext('2d')!.putImageData(props.before, 0, 0);
  }, [props.before]);

  useEffect(() => {
    const c = afterRef.current;
    if (!c || !props.after) return;
    if (props.after.width !== props.before.width || props.after.height !== props.before.height) return;
    c.width = props.after.width;
    c.height = props.after.height;
    c.getContext('2d')!.putImageData(props.after, 0, 0);
  }, [props.after, props.before]);

  const rel = (e: PointerEvent) => {
    const r = boxRef.current!.getBoundingClientRect();
    return { u: Math.min(0.9999, Math.max(0, (e.clientX - r.left) / r.width)), v: Math.min(0.9999, Math.max(0, (e.clientY - r.top) / r.height)) };
  };

  const onKnobKey = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 10 : 2;
    let p = pos;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') p -= step;
    else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') p += step;
    else if (e.key === 'Home') p = 0;
    else if (e.key === 'End') p = 100;
    else return;
    e.preventDefault();
    e.stopPropagation();
    setPos(Math.min(100, Math.max(0, p)));
  };

  const onAreaKey = (e: KeyboardEvent) => {
    const cur = props.pick ?? { u: 0.5, v: 0.5 };
    const d = e.shiftKey ? 0.05 : 0.01;
    const map: Record<string, [number, number]> = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, -d], ArrowDown: [0, d] };
    const m = map[e.key];
    if (!m) return;
    e.preventDefault();
    props.onPick({ u: Math.min(0.9999, Math.max(0, cur.u + m[0])), v: Math.min(0.9999, Math.max(0, cur.v + m[1])) });
  };

  return (
    <div
      ref={boxRef}
      className="compare"
      tabIndex={0}
      role="group"
      aria-label="Imagem: à esquerda o original, à direita o resultado. Clique ou use as setas para escolher um pixel."
      onKeyDown={onAreaKey}
      onPointerDown={(e) => {
        if (!dragging.current) props.onPick(rel(e));
      }}
      onPointerMove={(e) => {
        if (dragging.current) setPos(rel(e).u * 100);
      }}
      onPointerUp={() => {
        dragging.current = false;
      }}
    >
      <canvas ref={beforeRef} aria-hidden="true" />
      <div className="compare-after" style={{ clipPath: 'inset(0 0 0 ' + pos + '%)' }} aria-hidden="true">
        <canvas ref={afterRef} />
      </div>
      <div className="compare-handle" style={{ left: pos + '%' }} />
      <button
        type="button"
        className="compare-knob"
        style={{ left: pos + '%' }}
        role="slider"
        aria-label="Divisória entre original e resultado"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pos)}
        aria-valuetext={Math.round(pos) + '% da imagem mostrando o original'}
        onKeyDown={onKnobKey}
        onPointerDown={(e) => {
          e.stopPropagation();
          dragging.current = true;
          boxRef.current?.setPointerCapture(e.pointerId);
        }}
      >
        <ChevronsLeftRight size={18} aria-hidden="true" />
      </button>
      <span className="compare-tag left">{props.beforeLabel ?? 'Original'}</span>
      <span className="compare-tag right">
        {props.afterLabel ?? 'Transformada'}
        {props.busy ? ' · calculando…' : ''}
      </span>
      {props.pick && <span className="crosshair" style={{ left: props.pick.u * 100 + '%', top: props.pick.v * 100 + '%' }} />}
    </div>
  );
}
