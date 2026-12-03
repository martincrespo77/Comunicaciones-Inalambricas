import { useCallback, useState } from 'react';
import { AssetThumbnail } from '../../components/AssetThumbnail';
import { Lightbox } from '../../components/Lightbox';
import { Panel } from '../../components/ui';
import { findCourseAsset, type CourseAsset } from '../../data/courseAssets';

/** Figuras reales del curso (IDs curados en `courseAssets.ts`) abribles en Lightbox. */
export function RelatedFigures({ assetIds, title = 'Figuras reales del curso' }: { assetIds: readonly string[]; title?: string }) {
  const [open, setOpen] = useState<CourseAsset | null>(null);
  // Referencia estable: los labs se re-renderizan por frame y el Lightbox reinicia el foco si cambia.
  const close = useCallback(() => setOpen(null), []);
  const assets = assetIds.map(findCourseAsset).filter((a): a is CourseAsset => a !== undefined);
  return (
    <Panel title={title} subtitle="Hacé clic para ampliar y ver el tip de examen">
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {assets.map((a) => (
          <li key={a.id}>
            <AssetThumbnail asset={a} onOpen={setOpen} compact />
          </li>
        ))}
      </ul>
      {open && <Lightbox asset={open} onClose={close} />}
    </Panel>
  );
}
