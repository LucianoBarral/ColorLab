/**
 * Inspetor de pixel: mostra a conta matricial feita sobre o pixel escolhido,
 * usando tracePixel — a MESMA função que processa a imagem inteira.
 */
import { tracePixel } from '../../core/transformations/pipeline';
import type { ColorOp } from '../../core/transformations/types';
import type { Mat3, Vec3 } from '../../core/linear-algebra/mat3';
import { fmt, Swatch, VectorView } from '../../components/mathematics/MathViews';
import { Notice } from '../../components/ui/Controls';

const CH = ['R', 'G', 'B'] as const;

export function PixelInspector(props: { op: ColorOp; pixel: Vec3 | null; coords: [number, number] | null }) {
  if (!props.pixel || !props.coords) {
    return (
      <Notice tone="info">
        <p>
          Clique na imagem
          (ou selecione-a e use as setas do teclado) para escolher um pixel e ver a conta feita sobre ele.
        </p>
      </Notice>
    );
  }
  const t = tracePixel(props.op, props.pixel);
  const linear = props.op.space === 'linear-rgb';
  const A: Mat3 = props.op.kind === 'matrix' ? props.op.A : props.op.pieces[t.piece ?? 0];
  const b: Vec3 = props.op.kind === 'matrix' ? props.op.b : [0, 0, 0];
  const d = linear ? 4 : 2;
  const w = t.working;
  return (
    <div className="stack">
      <div className="row">
        <Swatch v={props.pixel} large label="cor original do pixel" />
        <dl className="kv">
          <dt>Pixel</dt>
          <dd>({props.coords[0]}, {props.coords[1]}) na imagem original</dd>
          <dt>v (arquivo)</dt>
          <dd>[{props.pixel.join(', ')}]</dd>
          {linear && (
            <>
              <dt>v (RGB linear)</dt>
              <dd>[{w.map((x) => fmt(x, 4)).join('; ')}]</dd>
            </>
          )}
        </dl>
      </div>
      {linear && (
        <p className="faint">
          Etapa não linear: cada canal foi dividido por 255 e decodificado da gama sRGB, ((c + 0,055)/1,055)^2,4,
          antes de aplicar a matriz.
        </p>
      )}
      {props.op.kind === 'piecewise' && (
        <Notice tone="info">
          <p>
            Este pixel caiu na <strong>{props.op.pieceLabels[t.piece ?? 0]}</strong>: a matriz usada depende da cor
            (transformação linear por partes).
          </p>
        </Notice>
      )}
      <div className="calc-lines" tabIndex={0} role="region" aria-label="Conta passo a passo">
        {[0, 1, 2].map((i) => (
          <div key={i}>
            <span className={'ch-' + 'rgb'[i]}>{CH[i]}′</span> ={' '}
            {[0, 1, 2].map((j) => (
              <span key={j}>
                {j > 0 ? ' + ' : ''}
                {fmt(A[i][j], 4)}·{fmt(w[j], d)}
              </span>
            ))}
            {b[i] !== 0 ? ' + ' + fmt(b[i], d) : ''} = <strong>{fmt(t.transformed[i], d)}</strong>
          </div>
        ))}
      </div>
      <div className="eq" aria-label="Resultado antes e depois do clipping">
        <VectorView v={t.transformed} digits={d} label="T(v) exato" />
        <span className="eq-op">→</span>
        <VectorView v={t.output8} digits={0} label="valor final de 8 bits" />
        <Swatch v={t.output8} large label="cor resultante" />
      </div>
      <p className="faint">
        À esquerda, T(v) exato (antes de qualquer operação não linear). À direita, o valor gravado na imagem: limitado ao
        intervalo válido{linear ? ', codificado de volta em sRGB' : ''} e arredondado.
      </p>
      {t.wasClipped && (
        <Notice tone="warn">
          <p>
            Algum canal saiu do intervalo válido e foi <strong>limitado (clipping)</strong>. O clipping não é uma operação
            linear: por isso as propriedades são verificadas antes dele.
          </p>
        </Notice>
      )}
    </div>
  );
}
