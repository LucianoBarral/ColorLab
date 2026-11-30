import { ArrowRight, Eye, Grid3x3, Lock, SlidersHorizontal } from 'lucide-react';
import { mulMV, type Mat3, type Vec3 } from '../core/linear-algebra/mat3';
import { MatrixView, Swatch, VectorView } from '../components/mathematics/MathViews';
import { ROUTES } from '../router';

const A: Mat3 = [
  [1, 0, 0],
  [0, 0.5, 0],
  [0, 0, 1],
];
const v: Vec3 = [200, 100, 50];

export function Home() {
  const Av = mulMV(A, v); // calculado pelo mesmo núcleo usado no processamento das imagens
  return (
    <div className="container">
      <section className="hero">
        <div>
          <div className="spectrum-rule" />
          <h1>ColorLab</h1>
          <p className="hero-lead">
            <strong>Laboratório de Transformações Lineares e Percepção das Cores.</strong> Veja como matrizes modificam as
            cores de uma imagem, pixel a pixel, e como diferentes deficiências na visão das cores podem ser simuladas com
            modelos científicos.
          </p>
          <div className="row">
            <a className="btn btn-primary" href={ROUTES.studio}>
              Começar pelo Estúdio <ArrowRight size={16} aria-hidden="true" />
            </a>
            <a className="btn" href={ROUTES.about}>Sobre o projeto</a>
          </div>
        </div>
        <div className="card stack" aria-label="Exemplo: um pixel transformado por uma matriz">
          <div className="eyebrow">A ideia em uma conta</div>
          <div className="eq">
            <MatrixView m={A} digits={2} label="Matriz A" />
            <span className="eq-op">·</span>
            <VectorView v={v} digits={0} label="Pixel v" />
            <span className="eq-op">=</span>
            <VectorView v={Av} digits={0} label="Pixel transformado" />
          </div>
          <div className="row">
            <Swatch v={v} large label="cor original" />
            <ArrowRight size={18} aria-hidden="true" className="muted" />
            <Swatch v={Av} large label="cor transformada" />
            <p className="muted" style={{ margin: 0, flex: '1 1 200px' }}>
              Cada pixel é um vetor [R, G, B]ᵀ. Esta matriz reduz o canal verde pela metade.
            </p>
          </div>
        </div>
      </section>

      <section className="module-grid" aria-label="Módulos" style={{ paddingBottom: 28 }}>
        <a className="module-card" href={ROUTES.studio}>
          <span className="module-num">01 · <SlidersHorizontal size={13} aria-hidden="true" style={{ display: 'inline', verticalAlign: '-2px' }} /> Estúdio de Filtros</span>
          <span className="q">O que uma matriz faz com uma cor?</span>
          <span className="d">Filtros, matriz 3×3 editável, conta pixel a pixel, aditividade, homogeneidade e composição.</span>
        </a>
        <a className="module-card" href={ROUTES.vision}>
          <span className="module-num">02 · <Eye size={13} aria-hidden="true" style={{ display: 'inline', verticalAlign: '-2px' }} /> Simulador de Daltonismo</span>
          <span className="q">Como outra pessoa pode ver esta imagem?</span>
          <span className="d">Protanopia, deuteranopia e tritanopia com modelos publicados (Machado 2009; Brettel 1997).</span>
        </a>
        <a className="module-card" href={ROUTES.challenge}>
          <span className="module-num">03 · <Grid3x3 size={13} aria-hidden="true" style={{ display: 'inline', verticalAlign: '-2px' }} /> Desafio das Cores</span>
          <span className="q">Você consegue ver o número?</span>
          <span className="d">Placas de pontos geradas pela matemática do simulador. Educativo, não diagnóstico.</span>
        </a>
      </section>

      <section className="grid-2" style={{ paddingBottom: 56 }}>
        <div className="card">
          <h2 className="card-title">Linear, afim ou não linear?</h2>
          <p className="muted" style={{ margin: 0 }}>
            O coração de cada filtro é uma matriz. Mas o processamento completo inclui operações que não são lineares —
            conversão de gama, limitação a 0–255 e arredondamento. O ColorLab mostra cada etapa separadamente.
          </p>
        </div>
        <div className="card">
          <h2 className="card-title"><Lock size={16} aria-hidden="true" /> Privacidade</h2>
          <p className="muted" style={{ margin: 0 }}>
            Tudo acontece no seu navegador. Nenhuma imagem é enviada a servidores, e o site não usa rastreamento.
          </p>
        </div>
      </section>
    </div>
  );
}
