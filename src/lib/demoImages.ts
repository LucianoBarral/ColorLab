/**
 * Imagens de demonstração geradas proceduralmente (sem direitos autorais de terceiros).
 * Cada cena foi pensada para um efeito: cores puras, gráficos com séries vermelho/verde
 * e o clássico "frutas vermelhas entre folhas".
 */
import { mulberry32 } from '../core/challenge/rng';

export type DemoId = 'spectrum' | 'chart' | 'nature';

export const DEMOS: Readonly<Record<DemoId, { name: string; description: string }>> = {
  spectrum: { name: 'Espectro e primárias', description: 'Todos os matizes, do claro ao escuro, e as cores primárias e secundárias.' },
  chart: { name: 'Gráfico de barras', description: 'Gráfico com séries vermelha, verde e azul (dados ilustrativos).' },
  nature: { name: 'Frutas entre folhas', description: 'Cena sintética: frutas vermelhas e laranjas entre folhas verdes.' },
};

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

function drawSpectrum(c: Ctx, w: number, h: number) {
  const top = Math.round(h * 0.68);
  const hue = c.createLinearGradient(0, 0, w, 0);
  for (let i = 0; i <= 12; i++) hue.addColorStop(i / 12, 'hsl(' + i * 30 + ' 100% 50%)');
  c.fillStyle = hue;
  c.fillRect(0, 0, w, top);
  const light = c.createLinearGradient(0, 0, 0, top);
  light.addColorStop(0, 'rgb(255 255 255 / 1)');
  light.addColorStop(0.5, 'rgb(255 255 255 / 0)');
  light.addColorStop(0.5, 'rgb(0 0 0 / 0)');
  light.addColorStop(1, 'rgb(0 0 0 / 1)');
  c.fillStyle = light;
  c.fillRect(0, 0, w, top);
  const patches = ['#ff0000', '#00ff00', '#0000ff', '#00ffff', '#ff00ff', '#ffff00', '#ffffff', '#808080', '#000000'];
  const pw = w / patches.length;
  patches.forEach((p, i) => {
    c.fillStyle = p;
    c.fillRect(Math.floor(i * pw), top, Math.ceil(pw), h - top);
  });
}

function drawChart(c: Ctx, w: number, h: number) {
  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, w, h);
  const s = w / 1200;
  const left = 110 * s, right = w - 60 * s, bottom = h - 90 * s, topY = 120 * s;
  c.fillStyle = '#1f2328';
  c.font = '600 ' + Math.round(34 * s) + 'px system-ui, sans-serif';
  c.fillText('Desempenho por trimestre (dados ilustrativos)', left, 70 * s);
  c.strokeStyle = '#d0d4da';
  c.lineWidth = Math.max(1, 2 * s);
  for (let i = 0; i <= 4; i++) {
    const y = bottom - ((bottom - topY) * i) / 4;
    c.beginPath();
    c.moveTo(left, y);
    c.lineTo(right, y);
    c.stroke();
  }
  const series = [
    { color: '#d62728', label: 'Série A', v: [0.55, 0.7, 0.62, 0.86] },
    { color: '#2ca02c', label: 'Série B', v: [0.6, 0.52, 0.74, 0.8] },
    { color: '#1f77b4', label: 'Série C', v: [0.35, 0.44, 0.5, 0.58] },
  ];
  const groups = 4;
  const gw = (right - left) / groups;
  const bw = gw / 4.4;
  series.forEach((ser, k) => {
    ser.v.forEach((v, g) => {
      const x = left + g * gw + gw * 0.12 + k * (bw + 6 * s);
      const y = bottom - (bottom - topY) * v;
      c.fillStyle = ser.color;
      c.fillRect(x, y, bw, bottom - y);
    });
  });
  c.fillStyle = '#4a4f57';
  c.font = Math.round(24 * s) + 'px system-ui, sans-serif';
  ['T1', 'T2', 'T3', 'T4'].forEach((t, g) => c.fillText(t, left + g * gw + gw * 0.38, bottom + 40 * s));
  series.forEach((ser, k) => {
    const x = right - 190 * s, y = topY + 10 * s + k * 38 * s;
    c.fillStyle = ser.color;
    c.fillRect(x, y, 26 * s, 26 * s);
    c.fillStyle = '#1f2328';
    c.fillText(ser.label, x + 38 * s, y + 21 * s);
  });
}

function drawNature(c: Ctx, w: number, h: number) {
  const rng = mulberry32(2026);
  const bg = c.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#1d3b1f');
  bg.addColorStop(1, '#0d1f10');
  c.fillStyle = bg;
  c.fillRect(0, 0, w, h);
  const s = w / 1200;
  for (let i = 0; i < 260; i++) {
    const x = rng() * w, y = rng() * h;
    const g = 90 + Math.floor(rng() * 110);
    c.fillStyle = 'rgb(' + Math.floor(25 + rng() * 60) + ' ' + g + ' ' + Math.floor(20 + rng() * 45) + ')';
    c.save();
    c.translate(x, y);
    c.rotate(rng() * Math.PI);
    c.beginPath();
    c.ellipse(0, 0, (40 + rng() * 50) * s, (14 + rng() * 14) * s, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
  for (let i = 0; i < 70; i++) {
    const x = rng() * w, y = rng() * h, r = (14 + rng() * 16) * s;
    const ripe = rng();
    const col = ripe < 0.65 ? [196 + rng() * 40, 24 + rng() * 30, 30 + rng() * 20] : [232, 120 + rng() * 40, 30];
    const grad = c.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
    grad.addColorStop(0, 'rgb(' + Math.min(255, col[0] + 50) + ' ' + Math.min(255, col[1] + 60) + ' ' + Math.min(255, col[2] + 50) + ')');
    grad.addColorStop(1, 'rgb(' + col[0] * 0.75 + ' ' + col[1] * 0.75 + ' ' + col[2] * 0.75 + ')');
    c.fillStyle = grad;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
}

const DRAW: Record<DemoId, (c: Ctx, w: number, h: number) => void> = {
  spectrum: drawSpectrum,
  chart: drawChart,
  nature: drawNature,
};

export async function renderDemo(id: DemoId, w = 1200, h = 800): Promise<ImageBitmap> {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { colorSpace: 'srgb' });
  if (!ctx) throw new Error('Canvas 2D indisponível');
  DRAW[id](ctx, w, h);
  return createImageBitmap(canvas);
}

/** Miniatura (data URL) para os botões de seleção. */
export function demoThumbnail(id: DemoId): string {
  const canvas = document.createElement('canvas');
  canvas.width = 120;
  canvas.height = 80;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  DRAW[id](ctx, 120, 80);
  return canvas.toDataURL('image/png');
}
