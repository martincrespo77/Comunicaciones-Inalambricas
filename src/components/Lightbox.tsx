import { X } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';
import type { CourseAsset } from '../data/courseAssets';
import { Badge } from './ui';

export function Lightbox({ asset, onClose }: { asset: CourseAsset; onClose: () => void }) {
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      previouslyFocused?.focus?.();
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="flex max-h-[95vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-c3-edge bg-c3-panel"
      >
        <header className="flex items-start justify-between gap-3 border-b border-c3-edge p-4">
          <div>
            <div className="mb-1 flex flex-wrap gap-1">
              <Badge tone="cyan">{asset.unit}</Badge>
              {asset.tags.slice(0, 4).map((t) => (
                <Badge key={t}>#{t}</Badge>
              ))}
            </div>
            <h2 id={titleId} className="text-lg font-semibold text-slate-100">
              {asset.title}
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Cerrar figura ampliada"
            className="rounded-md p-1 text-slate-300 hover:bg-slate-700/50"
          >
            <X aria-hidden="true" />
          </button>
        </header>
        <div className="grid flex-1 gap-4 overflow-auto p-4 lg:grid-cols-[2fr_1fr]">
          <div className="flex items-center justify-center rounded-lg bg-white p-2">
            <img src={asset.publicPath} alt={asset.title} width={asset.width} height={asset.height} className="h-auto max-h-[70vh] w-auto max-w-full" />
          </div>
          <div className="space-y-3 text-sm">
            <p className="text-slate-300">{asset.caption}</p>
            <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3">
              <h3 className="mb-1 font-semibold text-amber-300">Qué te preguntan en el oral sobre esta figura</h3>
              <p className="text-amber-100">{asset.examTip}</p>
            </div>
            <p className="text-xs text-slate-500">Fuente: {asset.sourceDoc}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
