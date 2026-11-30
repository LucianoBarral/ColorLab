/** Escolha da imagem: arquivo do dispositivo, arrastar e soltar, ou demonstração. */
import { useMemo, useRef, useState } from 'react';
import { ImagePlus, Lock } from 'lucide-react';
import { useImage } from '../../state/imageStore';
import { DEMOS, demoThumbnail, type DemoId } from '../../lib/demoImages';
import { Notice } from '../ui/Controls';

export function ImageSourcePicker({ compact }: { compact?: boolean }) {
  const { source, loading, error, loadFile, loadDemo, clearError } = useImage();
  const inputRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const thumbs = useMemo(
    () => Object.fromEntries((Object.keys(DEMOS) as DemoId[]).map((id) => [id, demoThumbnail(id)])) as Record<DemoId, string>,
    [],
  );

  return (
    <div className="stack">
      <div
        className={'dropzone' + (over ? ' is-over' : '')}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          const f = e.dataTransfer.files[0];
          if (f) void loadFile(f);
        }}
      >
        {!compact && <ImagePlus size={26} aria-hidden="true" className="muted" />}
        <div className="row" style={{ justifyContent: 'center' }}>
          <button type="button" className="btn btn-primary" onClick={() => inputRef.current?.click()}>
            <ImagePlus size={16} aria-hidden="true" /> {source ? 'Trocar imagem' : 'Escolher imagem'}
          </button>
          <span className="faint">ou arraste um arquivo para cá</span>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void loadFile(f);
            e.target.value = '';
          }}
        />
        <div className="demo-list" role="group" aria-label="Imagens de demonstração">
          {(Object.keys(DEMOS) as DemoId[]).map((id) => (
            <button
              key={id}
              type="button"
              className="demo-thumb"
              aria-pressed={source?.demoId === id}
              title={DEMOS[id].description}
              onClick={() => void loadDemo(id)}
            >
              {thumbs[id] && <img src={thumbs[id]} alt="" />}
              {DEMOS[id].name}
            </button>
          ))}
        </div>
        <p className="faint row" style={{ margin: 0, justifyContent: 'center', gap: 6 }}>
          <Lock size={13} aria-hidden="true" /> A imagem é processada no seu dispositivo e não é enviada a nenhum servidor.
        </p>
      </div>
      {loading && (
        <div className="loading" role="status">
          <span className="spinner" aria-hidden="true" /> Carregando imagem…
        </div>
      )}
      {error && (
        <Notice tone="err" live>
          <p>{error}</p>
          <button type="button" className="btn btn-sm" style={{ marginTop: 8 }} onClick={clearError}>
            Fechar aviso
          </button>
        </Notice>
      )}
    </div>
  );
}
