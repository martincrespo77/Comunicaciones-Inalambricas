import type { AttributionCategory } from '../../domain/regulation/unit4Regulation';

export const CATEGORY_LABELS: Readonly<Record<AttributionCategory, string>> = {
  PRIMARIA: 'Primaria',
  SECUNDARIA: 'Secundaria',
  NO_ATRIBUIDA: 'No atribuida',
};

export const CATEGORY_OPTIONS: readonly { readonly id: AttributionCategory; readonly label: string }[] = (
  ['PRIMARIA', 'SECUNDARIA', 'NO_ATRIBUIDA'] as const
).map((id) => ({ id, label: CATEGORY_LABELS[id] }));
