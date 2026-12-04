import type { BadgeTone } from '../../components/ui';
import type { CellSizeCategory, FieldRegion, HandoverVerdict } from '../../domain/physics';

export const HANDOVER_VERDICT_META: Readonly<Record<HandoverVerdict, { readonly label: string; readonly tone: BadgeTone; readonly color: string }>> = {
  'riesgo-de-corte': { label: 'Riesgo de corte', tone: 'rose', color: '#f43f5e' },
  optimo: { label: 'Óptimo', tone: 'emerald', color: '#34d399' },
  'ping-pong': { label: 'Ping-pong', tone: 'amber', color: '#fbbf24' },
};

/** Orden del semáforo (rojo, verde, amarillo). */
export const HANDOVER_VERDICT_ORDER: readonly HandoverVerdict[] = ['riesgo-de-corte', 'optimo', 'ping-pong'];

export const CELL_CATEGORY_LABEL: Readonly<Record<CellSizeCategory, string>> = {
  pico: 'Pico celda (< 250 m, interiores)',
  micro: 'Micro celda (0,25–0,5 km, alta densidad)',
  mini: 'Mini celda (0,5–1,5 km, urbana media)',
  macro: 'Macro celda (1,5–20 km, rural)',
};

export const FIELD_REGION_META: Readonly<Record<FieldRegion, { readonly label: string; readonly tone: BadgeTone; readonly color: string }>> = {
  'near-field': { label: 'Campo cercano', tone: 'cyan', color: '#22d3ee' },
  transition: { label: 'Transición', tone: 'amber', color: '#fbbf24' },
  'far-field': { label: 'Campo lejano', tone: 'emerald', color: '#34d399' },
};

/** Distancia legible: cm por debajo de 1 m, m por encima. */
export function formatDistance(m: number): string {
  return m < 1 ? `${(m * 100).toLocaleString('es-AR', { maximumFractionDigits: 1 })} cm` : `${m.toLocaleString('es-AR', { maximumFractionDigits: 2 })} m`;
}
