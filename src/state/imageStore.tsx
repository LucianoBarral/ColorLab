/**
 * Imagem compartilhada entre o Estúdio e o Simulador: a imagem escolhida num módulo
 * continua disponível no outro (integração entre os módulos).
 * A imagem vive só na memória do navegador — nunca é enviada a nenhum servidor.
 */
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { loadImageFile, makePreview, type ImageSource } from '../lib/imageIO';
import { DEMOS, renderDemo, type DemoId } from '../lib/demoImages';

interface ImageState {
  source: ImageSource | null;
  preview: ImageData | null;
  loading: boolean;
  error: string | null;
  loadFile: (file: File) => Promise<void>;
  loadDemo: (id: DemoId) => Promise<void>;
  clearError: () => void;
}

const Ctx = createContext<ImageState | null>(null);

export function ImageProvider({ children }: { children: ReactNode }) {
  const [source, setSource] = useState<ImageSource | null>(null);
  const [preview, setPreview] = useState<ImageData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const accept = useCallback((src: ImageSource) => {
    setSource((old) => {
      if (old && old.bitmap !== src.bitmap) old.bitmap.close();
      return src;
    });
    setPreview(makePreview(src.bitmap));
  }, []);

  const loadFile = useCallback(async (file: File) => {
    setLoading(true);
    setError(null);
    try {
      accept(await loadImageFile(file));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível abrir a imagem.');
    } finally {
      setLoading(false);
    }
  }, [accept]);

  const loadDemo = useCallback(async (id: DemoId) => {
    setLoading(true);
    setError(null);
    try {
      const bitmap = await renderDemo(id);
      accept({ name: DEMOS[id].name, bitmap, width: bitmap.width, height: bitmap.height, demoId: id });
    } catch {
      setError('Não foi possível gerar a imagem de demonstração neste navegador.');
    } finally {
      setLoading(false);
    }
  }, [accept]);

  const value = useMemo<ImageState>(
    () => ({ source, preview, loading, error, loadFile, loadDemo, clearError: () => setError(null) }),
    [source, preview, loading, error, loadFile, loadDemo],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useImage(): ImageState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useImage precisa de <ImageProvider>');
  return v;
}
