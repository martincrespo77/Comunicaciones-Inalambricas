import { ZoomIn } from 'lucide-react';
import type { CourseAsset } from '../data/courseAssets';

export function AssetThumbnail({ asset, onOpen, compact = false }: { asset: CourseAsset; onOpen: (asset: CourseAsset) => void; compact?: boolean }) {
  return (
    <button
      type="button"
      onClick={() => onOpen(asset)}
      aria-label={`Ampliar figura: ${asset.title}`}
      className="group flex h-full w-full flex-col overflow-hidden rounded-lg border border-c3-edge bg-c3-bg/70 text-left transition hover:border-cyan-500/60"
    >
      <div className={`relative flex w-full items-center justify-center bg-white ${compact ? 'h-24' : 'h-40'}`}>
        <img src={asset.publicPath} alt="" loading="lazy" className="max-h-full max-w-full object-contain" />
        <ZoomIn aria-hidden="true" className="absolute right-2 top-2 h-5 w-5 rounded bg-black/60 p-0.5 text-white opacity-0 transition group-hover:opacity-100" />
      </div>
      <div className="p-2">
        <p className={`font-medium text-slate-200 ${compact ? 'text-xs' : 'text-sm'}`}>{asset.title}</p>
      </div>
    </button>
  );
}
