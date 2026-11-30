/**
 * Demonstração interativa de aditividade e homogeneidade, calculada ANTES do clipping
 * e do arredondamento (que não são lineares).
 */
import { useState } from 'react';
import { addV, maxAbsDiff, mulMV, scaleV, type Mat3, type Vec3 } from '../../core/linear-algebra/mat3';
import { fmt, NumberField, Swatch, VectorView } from '../../components/mathematics/MathViews';
import { Notice } from '../../components/ui/Controls';

const CH = ['R', 'G', 'B'] as const;
const TOL = 1e-9;

function VecInput({ v, onChange, label }: { v: Vec3; onChange: (v: Vec3) => void; label: string }) {
  return (
    <div className="field">
      <span className="field-label">{label}</span>
      <div className="row" style={{ flexWrap: 'nowrap' }}>
        {v.map((x, i) => (
          <NumberField
            key={i}
            value={x}
            min={0}
            max={255}
            step={5}
            digits={2}
            label={label + ', componente ' + CH[i]}
            onChange={(n) => onChange(v.map((y, j) => (j === i ? n : y)) as unknown as Vec3)}
          />
        ))}
        <Swatch v={v} label={'cor de ' + label} />
      </div>
    </div>
  );
}

function Side({ title, v }: { title: string; v: Vec3 }) {
  return (
    <div className="row" style={{ flexWrap: 'nowrap' }}>
      <span className="mono" style={{ minWidth: '9ch' }}>{title}</span>
      <VectorView v={v} digits={3} label={title} />
      <Swatch v={v} label={'cor de ' + title + ' (exibição limitada a 0–255)'} />
    </div>
  );
}

function Verdict({ diff, what }: { diff: number; what: string }) {
  const ok = diff <= TOL * 255;
  return ok ? (
    <Notice tone="ok">
      <p>Os dois lados são iguais (diferença máxima {fmt(diff, 6)}): a {what} vale.</p>
    </Notice>
  ) : (
    <Notice tone="err">
      <p>Os dois lados são diferentes (diferença máxima {fmt(diff, 3)}): a {what} NÃO vale para esta transformação.</p>
    </Notice>
  );
}

export function PropertiesPanel({ A, b, name }: { A: Mat3; b: Vec3; name: string }) {
  const [u, setU] = useState<Vec3>([100, 50, 25]);
  const [v, setV] = useState<Vec3>([200, 100, 50]);
  const [k, setK] = useState(1.5);
  const T = (x: Vec3) => addV(mulMV(A, x), b);
  const affine = b.some((x) => x !== 0);

  const lhsAdd = T(addV(u, v));
  const rhsAdd = addV(T(u), T(v));
  const lhsHom = T(scaleV(k, v));
  const rhsHom = scaleV(k, T(v));

  return (
    <div className="stack">
      <p className="muted">
        Transformação usada: <strong>{name}</strong> (a matriz atual do estúdio). Os valores são calculados{' '}
        <strong>antes</strong> do clipping e do arredondamento.
      </p>
      {affine && (
        <Notice tone="warn">
          <p>
            Esta transformação tem um vetor de deslocamento b ≠ 0 (é afim). Observe as propriedades falharem: T(u)+T(v)
            soma b duas vezes, enquanto T(u+v) soma uma vez.
          </p>
        </Notice>
      )}
      <div className="grid-2">
        <div className="card stack">
          <h3>Aditividade: T(u + v) = T(u) + T(v)</h3>
          <VecInput v={u} onChange={setU} label="u" />
          <VecInput v={v} onChange={setV} label="v" />
          <Side title="T(u+v)" v={lhsAdd} />
          <Side title="T(u)+T(v)" v={rhsAdd} />
          <Verdict diff={maxAbsDiff(lhsAdd, rhsAdd)} what="aditividade" />
        </div>
        <div className="card stack">
          <h3>Homogeneidade: T(k·v) = k·T(v)</h3>
          <VecInput v={v} onChange={setV} label="v" />
          <div className="field">
            <span className="field-label">Escalar k</span>
            <NumberField value={k} min={-5} max={5} step={0.1} digits={3} label="escalar k" onChange={setK} />
          </div>
          <Side title="T(k·v)" v={lhsHom} />
          <Side title="k·T(v)" v={rhsHom} />
          <Verdict diff={maxAbsDiff(lhsHom, rhsHom)} what="homogeneidade" />
        </div>
      </div>
      <p className="faint">
        As amostras de cor mostram valores fora de 0–255 limitados ao intervalo da tela; os números acima mostram o valor
        matemático exato (que pode ser negativo ou maior que 255).
      </p>
    </div>
  );
}
