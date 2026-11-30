/**
 * Linear × afim × não linear — com números calculados ao vivo pelo núcleo.
 */
import { addV, maxAbsDiff, type Mat3, type Vec3 } from '../../core/linear-algebra/mat3';
import { decode } from '../../core/color-spaces/srgb';
import { applyExact } from '../../core/transformations/pipeline';
import { TRITAN_OP } from '../../core/simulations/brettel';
import { fmt } from '../../components/mathematics/MathViews';
import { LinearityBadge } from '../../components/ui/Controls';

export function ClassificationPanel({ b, name }: { A: Mat3; b: Vec3; name: string }) {
  const affine = b.some((x) => x !== 0);
  const g = { a: decode(0.5), twice: 2 * decode(0.25) };
  const T = (v: Vec3) => applyExact(TRITAN_OP, v).value;
  const u: Vec3 = [0, 1, 0];
  const v: Vec3 = [1, 0, 0];
  const tritanDiff = maxAbsDiff(T(addV(u, v)), addV(T(u), T(v)));

  const rows: { op: string; kind: 'linear' | 'affine' | 'piecewise-linear' | 'nonlinear'; why: string }[] = [
    { op: 'Filtros vermelho, verde, azul, cinza, sépia, matriz personalizada', kind: 'linear', why: 'T(v) = A·v e T(0) = 0' },
    { op: 'Intensidade (1−t)·I + t·A', kind: 'linear', why: 'combinação de duas matrizes continua sendo uma matriz' },
    { op: 'Protanopia e deuteranopia (Machado 2009, em RGB linear)', kind: 'linear', why: 'uma única matriz Φ por severidade' },
    { op: 'Negativo 255 − v', kind: 'affine', why: 'T(v) = −I·v + b, com T(0) = b ≠ 0' },
    { op: 'Tritanopia (Brettel 1997)', kind: 'piecewise-linear', why: 'duas matrizes; a escolha depende da cor' },
    { op: 'Clipping para 0–255', kind: 'nonlinear', why: 'clip(2·200) = 255, mas 2·clip(200) = 400' },
    { op: 'Arredondamento', kind: 'nonlinear', why: 'round(0,4) + round(0,4) = 0, mas round(0,8) = 1' },
    { op: 'Gama sRGB ↔ RGB linear', kind: 'nonlinear', why: 'envolve potência 2,4' },
  ];

  return (
    <div className="stack">
      <p className="muted">
        O coração de cada filtro é uma transformação linear (ou afim). O processamento completo, com gama, clipping e
        arredondamento, <strong>não é</strong> linear.
      </p>
      <div className="card stack">
        <h3>Transformação atual: {name}</h3>
        <p>
          T(0) = [{b.map((x) => fmt(x, 2)).join(', ')}] → <LinearityBadge kind={affine ? 'affine' : 'linear'} />
        </p>
        <p className="faint">
          Uma transformação linear sempre leva o vetor nulo (preto) no vetor nulo. Se T(0) ≠ 0, existe um deslocamento b: a
          transformação é afim.
        </p>
      </div>
      <div className="table-scroll" tabIndex={0} role="region" aria-label="Classificação das operações">
        <table className="data">
          <thead>
            <tr>
              <th scope="col">Operação</th>
              <th scope="col">Classe</th>
              <th scope="col">Por quê</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.op}>
                <td>{r.op}</td>
                <td><LinearityBadge kind={r.kind} /></td>
                <td>{r.why}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid-2">
        <div className="card">
          <h3>A gama não é linear</h3>
          <p className="mono">decodificar(0,5) = {fmt(g.a, 4)}</p>
          <p className="mono">2 · decodificar(0,25) = {fmt(g.twice, 4)}</p>
          <p className="faint">
            Se fosse linear, os dois valores seriam iguais. Por isso o Simulador converte para RGB linear antes de aplicar a
            matriz de Machado.
          </p>
        </div>
        <div className="card">
          <h3>Tritanopia: linear por partes</h3>
          <p className="mono">u = verde, v = vermelho (em RGB linear)</p>
          <p className="mono">|T(u+v) − (T(u)+T(v))| = {fmt(tritanDiff, 3)}</p>
          <p className="faint">
            Verde e vermelho caem em "asas" diferentes do modelo de Brettel, cada uma com sua matriz. A aditividade falha;
            a homogeneidade (com k ≥ 0) continua valendo.
          </p>
        </div>
      </div>
    </div>
  );
}
