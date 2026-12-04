import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { AssetThumbnail } from '../../components/AssetThumbnail';
import { Lightbox } from '../../components/Lightbox';
import { SegmentedControl } from '../../components/ui';
import { COURSE_ASSETS, type CourseAsset } from '../../data/courseAssets';
import { MAX_QUERY_LENGTH, UNIT_FILTERS, filterAssets, type UnitFilter } from './galleryFilter';

export function Gallery() {
  const [unit, setUnit] = useState<UnitFilter>('all');
  const [query, setQuery] = useState('');
  const [openAsset, setOpenAsset] = useState<CourseAsset | null>(null);
  const visible = useMemo(() => filterAssets(COURSE_ASSETS, unit, query), [unit, query]);
  const allTags = useMemo(() => [...new Set(COURSE_ASSETS.flatMap((a) => a.tags))].sort(), []);

  return (
    <div className="space-y-4">
      <header>
        <h2 className="text-2xl font-bold text-slate-100">Galería Visual del Curso</h2>
        <p className="text-sm text-slate-400">
          {COURSE_ASSETS.length} figuras reales extraídas de los apuntes y del TP, con lo que te preguntan en el oral.
        </p>
      </header>
      <div className="flex flex-wrap items-center gap-3">
        <SegmentedControl label="Filtrar por unidad" options={UNIT_FILTERS} value={unit} onChange={setUnit} />
        <label className="relative flex-1 min-w-[220px]">
          <span className="sr-only">Buscar por tag o título</span>
          <Search className="pointer-events-none absolute left-2 top-2 h-4 w-4 text-slate-500" aria-hidden="true" />
          <input
            type="search"
            value={query}
            maxLength={MAX_QUERY_LENGTH}
            onChange={(e) => setQuery(e.target.value.slice(0, MAX_QUERY_LENGTH))}
            placeholder="Buscar tag: fresnel, lluvia, zigbee…"
            list="gallery-tags"
            className="w-full rounded-md border border-c3-edge bg-c3-bg py-1.5 pl-8 pr-2 text-sm text-slate-100 placeholder:text-slate-500"
          />
          <datalist id="gallery-tags">
            {allTags.map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
        </label>
      </div>
      <p className="text-sm text-slate-400" data-testid="gallery-count" aria-live="polite">
        {visible.length} {visible.length === 1 ? 'figura' : 'figuras'}
      </p>
      {visible.length === 0 ? (
        <p className="rounded-lg border border-c3-edge bg-c3-panel p-6 text-center text-slate-400">Ninguna figura coincide con el filtro.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" aria-label="Figuras del curso">
          {visible.map((a) => (
            <li key={a.id}>
              <AssetThumbnail asset={a} onOpen={setOpenAsset} />
            </li>
          ))}
        </ul>
      )}
      {openAsset && <Lightbox asset={openAsset} onClose={() => setOpenAsset(null)} />}
    </div>
  );
}
