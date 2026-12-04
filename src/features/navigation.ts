export type ViewId = 'dashboard' | 'satellites' | 'antennas' | 'challenge' | 'unit1' | 'unit2' | 'unit3' | 'unit4' | 'oral' | 'gallery';

export interface ViewDefinition {
  readonly id: ViewId;
  readonly label: string;
  readonly shortLabel: string;
}

export const VIEWS: readonly ViewDefinition[] = [
  { id: 'dashboard', label: 'Mapa de campaña', shortLabel: 'Campaña' },
  { id: 'satellites', label: 'Módulo 1 — Explorador de Satélites', shortLabel: 'Satélites' },
  { id: 'antennas', label: 'Módulo 2 — Catálogo de Antenas', shortLabel: 'Antenas' },
  { id: 'challenge', label: 'Módulo 3 — Desafío de Criterio Oral', shortLabel: 'Desafío' },
  { id: 'unit1', label: 'Módulo 4 — Labs Unidad 1 (Propagación)', shortLabel: 'Labs U1' },
  { id: 'unit2', label: 'Módulo 5 — Labs Unidad 2 (Satélites y Telepuerto)', shortLabel: 'Labs U2' },
  { id: 'unit3', label: 'Módulo 6 — Labs Unidad 3 (Celular y Campo Cercano)', shortLabel: 'Labs U3' },
  { id: 'unit4', label: 'Módulo 7 — Regulación y CABFRA (Unidad 4)', shortLabel: 'Regulación U4' },
  { id: 'oral', label: 'Módulo 8 — Simulador de Examen Oral Final', shortLabel: 'Examen Oral' },
  { id: 'gallery', label: 'Galería Visual del Curso', shortLabel: 'Galería' },
];

/** Vistas que cuentan para el progreso de la campaña (todas menos el propio mapa). */
export const TRACKED_VIEWS: readonly ViewId[] = ['satellites', 'antennas', 'challenge', 'unit1', 'unit2', 'unit3', 'unit4', 'oral', 'gallery'];

export function isViewId(value: unknown): value is ViewId {
  return typeof value === 'string' && VIEWS.some((v) => v.id === value);
}
