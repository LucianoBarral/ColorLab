/// <reference lib="webworker" />
/**
 * Web Worker de processamento: mantém a interface responsiva durante os cálculos.
 * Usa EXATAMENTE as mesmas funções do núcleo (src/core) que os testes verificam.
 */
import { applyToBuffer } from '../core/transformations/pipeline';
import { countCompositionDifferencesFast } from '../core/transformations/composition';
import type { ColorOp, MatrixOp } from '../core/transformations/types';

export type WorkerRequest =
  | { type: 'source'; key: number; buffer: ArrayBuffer; width: number; height: number }
  | { type: 'preview'; id: number; key: number; op: ColorOp }
  | { type: 'composition'; id: number; key: number; ops: MatrixOp[]; space: MatrixOp['space'] }
  | { type: 'export'; id: number; bitmap: ImageBitmap; op: ColorOp; maxPixels: number };

export type WorkerResponse =
  | { type: 'preview'; id: number; key: number; buffer: ArrayBuffer; width: number; height: number; ms: number }
  | { type: 'composition'; id: number; key: number; differing: number; total: number }
  | { type: 'export'; id: number; blob: Blob; width: number; height: number; scaled: boolean; ms: number }
  | { type: 'error'; id: number; message: string };

const ctx = self as unknown as DedicatedWorkerGlobalScope;
let current: { key: number; data: Uint8ClampedArray; width: number; height: number } | null = null;

ctx.onmessage = async (e: MessageEvent<WorkerRequest>) => {
  const msg = e.data;
  try {
    if (msg.type === 'source') {
      current = { key: msg.key, data: new Uint8ClampedArray(msg.buffer), width: msg.width, height: msg.height };
      return;
    }
    if (msg.type === 'preview') {
      if (!current || current.key !== msg.key) return;
      const t0 = performance.now();
      const out = applyToBuffer(msg.op, current.data);
      const res: WorkerResponse = { type: 'preview', id: msg.id, key: msg.key, buffer: out.buffer as ArrayBuffer, width: current.width, height: current.height, ms: performance.now() - t0 };
      ctx.postMessage(res, [out.buffer as ArrayBuffer]);
      return;
    }
    if (msg.type === 'composition') {
      if (!current || current.key !== msg.key) return;
      const r = countCompositionDifferencesFast(msg.ops, current.data, msg.space);
      ctx.postMessage({ type: 'composition', id: msg.id, key: msg.key, ...r } satisfies WorkerResponse);
      return;
    }
    if (msg.type === 'export') {
      if (typeof OffscreenCanvas === 'undefined') throw new Error('OffscreenCanvas indisponível');
      const t0 = performance.now();
      const { bitmap } = msg;
      const s = Math.min(1, Math.sqrt(msg.maxPixels / (bitmap.width * bitmap.height)));
      const W = Math.max(1, Math.round(bitmap.width * s));
      const H = Math.max(1, Math.round(bitmap.height * s));
      const canvas = new OffscreenCanvas(W, H);
      const c = canvas.getContext('2d', { willReadFrequently: true });
      if (!c) throw new Error('Canvas 2D indisponível no worker');
      c.drawImage(bitmap, 0, 0, W, H);
      bitmap.close();
      // processa em faixas para limitar o pico de memória
      const STRIP = 512;
      for (let y = 0; y < H; y += STRIP) {
        const h = Math.min(STRIP, H - y);
        const img = c.getImageData(0, y, W, h);
        applyToBuffer(msg.op, img.data, img.data);
        c.putImageData(img, 0, y);
      }
      const blob = await canvas.convertToBlob({ type: 'image/png' });
      ctx.postMessage({ type: 'export', id: msg.id, blob, width: W, height: H, scaled: s < 1, ms: performance.now() - t0 } satisfies WorkerResponse);
    }
  } catch (err) {
    const id = 'id' in msg ? msg.id : -1;
    ctx.postMessage({ type: 'error', id, message: err instanceof Error ? err.message : String(err) } satisfies WorkerResponse);
  }
};
