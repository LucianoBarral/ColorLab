/**
 * Liga um módulo ao Web Worker de processamento.
 * - Pré-visualização em tempo real com coalescência: se um cálculo está em andamento,
 *   apenas a requisição MAIS RECENTE é processada depois (as intermediárias são descartadas).
 * - Exportação na resolução original (no worker; na thread principal como alternativa).
 * - Sem Worker disponível, processa na thread principal com as mesmas funções.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ColorOp, MatrixOp } from '../core/transformations/types';
import { applyToBuffer } from '../core/transformations/pipeline';
import { countCompositionDifferencesFast } from '../core/transformations/composition';
import type { WorkerRequest, WorkerResponse } from '../workers/pipeline.worker';
import { context2d, fitPixels, MAX_CANVAS_PIXELS } from '../lib/imageIO';

let keySeq = 1;
let idSeq = 1;

export interface ExportResult {
  blob: Blob;
  width: number;
  height: number;
  scaled: boolean;
  ms: number;
}

export function useImagePipeline(preview: ImageData | null, op: ColorOp | null) {
  const workerRef = useRef<Worker | null>(null);
  const keyRef = useRef(0);
  const inFlight = useRef(false);
  const pending = useRef<ColorOp | null>(null);
  const waiters = useRef(new Map<number, (r: WorkerResponse) => void>());
  const [output, setOutput] = useState<ImageData | null>(null);
  const [busy, setBusy] = useState(false);
  const [ms, setMs] = useState<number | null>(null);

  // cria o worker uma vez
  useEffect(() => {
    let w: Worker | null = null;
    try {
      w = new Worker(new URL('../workers/pipeline.worker.ts', import.meta.url), { type: 'module' });
    } catch {
      w = null; // sem suporte: processamento na thread principal
    }
    workerRef.current = w;
    if (w) {
      w.onmessage = (e: MessageEvent<WorkerResponse>) => {
        const r = e.data;
        if (r.type === 'preview') {
          inFlight.current = false;
          if (r.key === keyRef.current) {
            setOutput(new ImageData(new Uint8ClampedArray(r.buffer), r.width, r.height));
            setMs(r.ms);
          }
          const next = pending.current;
          pending.current = null;
          if (next) send(next);
          else setBusy(false);
          return;
        }
        const waiter = waiters.current.get(r.id);
        if (waiter) {
          waiters.current.delete(r.id);
          waiter(r);
        }
      };
    }
    return () => {
      w?.terminate();
      workerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const send = useCallback((o: ColorOp) => {
    const w = workerRef.current;
    inFlight.current = true;
    setBusy(true);
    w!.postMessage({ type: 'preview', id: idSeq++, key: keyRef.current, op: o } satisfies WorkerRequest);
  }, []);

  // nova imagem → envia ao worker uma única vez
  useEffect(() => {
    if (!preview) {
      setOutput(null);
      return;
    }
    keyRef.current = keySeq++;
    inFlight.current = false;
    pending.current = null;
    const w = workerRef.current;
    if (w) {
      const copy = preview.data.slice();
      w.postMessage(
        { type: 'source', key: keyRef.current, buffer: copy.buffer, width: preview.width, height: preview.height } satisfies WorkerRequest,
        [copy.buffer],
      );
    }
  }, [preview]);

  // nova transformação → processa (ou agenda) a pré-visualização
  useEffect(() => {
    if (!preview || !op) return;
    const w = workerRef.current;
    if (!w) {
      const t0 = performance.now();
      const out = applyToBuffer(op, preview.data);
      setOutput(new ImageData(out, preview.width, preview.height));
      setMs(performance.now() - t0);
      return;
    }
    if (inFlight.current) pending.current = op;
    else send(op);
  }, [preview, op, send]);

  const request = useCallback(<T extends WorkerResponse>(msg: WorkerRequest, transfer: Transferable[] = []) => {
    const w = workerRef.current!;
    return new Promise<T>((resolve, reject) => {
      waiters.current.set((msg as { id: number }).id, (r) => (r.type === 'error' ? reject(new Error(r.message)) : resolve(r as T)));
      w.postMessage(msg, transfer);
    });
  }, []);

  /** Conta pixels em que composição matemática ≠ filtros em sequência (na pré-visualização). */
  const countComposition = useCallback(async (ops: MatrixOp[], space: MatrixOp['space']) => {
    if (!preview) return null;
    if (!workerRef.current) return countCompositionDifferencesFast(ops, preview.data, space);
    const r = await request<Extract<WorkerResponse, { type: 'composition' }>>({ type: 'composition', id: idSeq++, key: keyRef.current, ops, space });
    return { differing: r.differing, total: r.total };
  }, [preview, request]);

  /** Exporta na resolução ORIGINAL (limitada à área máxima segura de canvas). */
  const exportImage = useCallback(async (bitmap: ImageBitmap, o: ColorOp): Promise<ExportResult> => {
    if (workerRef.current && typeof OffscreenCanvas !== 'undefined') {
      try {
        const copy = await createImageBitmap(bitmap);
        const r = await request<Extract<WorkerResponse, { type: 'export' }>>(
          { type: 'export', id: idSeq++, bitmap: copy, op: o, maxPixels: MAX_CANVAS_PIXELS },
          [copy],
        );
        return { blob: r.blob, width: r.width, height: r.height, scaled: r.scaled, ms: r.ms };
      } catch {
        /* cai para a thread principal */
      }
    }
    const t0 = performance.now();
    const { width: W, height: H, scale } = fitPixels(bitmap.width, bitmap.height, MAX_CANVAS_PIXELS);
    const c = context2d(W, H);
    c.drawImage(bitmap, 0, 0, W, H);
    for (let y = 0; y < H; y += 256) {
      const h = Math.min(256, H - y);
      const img = c.getImageData(0, y, W, h);
      applyToBuffer(o, img.data, img.data);
      c.putImageData(img, 0, y);
      await new Promise((r) => setTimeout(r, 0)); // devolve o controle à interface
    }
    const blob = await new Promise<Blob>((res, rej) => c.canvas.toBlob((b) => (b ? res(b) : rej(new Error('Falha ao gerar PNG'))), 'image/png'));
    return { blob, width: W, height: H, scaled: scale < 1, ms: performance.now() - t0 };
  }, [request]);

  return { output, busy, ms, countComposition, exportImage };
}
