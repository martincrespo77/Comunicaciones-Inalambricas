import type { CourseAsset, CourseAssetUnit } from '../../data/courseAssets';

export type UnitFilter = 'all' | CourseAssetUnit;

export const UNIT_FILTERS: readonly { id: UnitFilter; label: string }[] = [
  { id: 'all', label: 'Todas' },
  { id: 'U1', label: 'U1' },
  { id: 'U2', label: 'U2' },
  { id: 'U3', label: 'U3' },
  { id: 'TP', label: 'Telepuerto / TP' },
];

export const MAX_QUERY_LENGTH = 60;

function normalize(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

export function filterAssets(assets: readonly CourseAsset[], unit: UnitFilter, query: string): CourseAsset[] {
  const q = normalize(query.trim().replace(/^#/, ''));
  return assets.filter(
    (a) =>
      (unit === 'all' || a.unit === unit) &&
      (q === '' || a.tags.some((t) => normalize(t).includes(q)) || normalize(a.title).includes(q)),
  );
}
