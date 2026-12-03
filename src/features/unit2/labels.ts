import type { BadgeTone } from '../../components/ui';
import type { HpaOperatingRegime, LookAngles, ModcodLinkStatus } from '../../domain/physics';

const QUADRANT_LABEL: Readonly<Record<LookAngles['quadrant'], string>> = {
  'N-oeste-del-satelite': 'Hemisferio N, estación al oeste del satélite',
  'N-este-del-satelite': 'Hemisferio N, estación al este del satélite',
  'S-oeste-del-satelite': 'Hemisferio S, estación al oeste del satélite',
  'S-este-del-satelite': 'Hemisferio S, estación al este del satélite',
};

export function quadrantLabel(q: LookAngles['quadrant']): string {
  return QUADRANT_LABEL[q];
}

export const LINK_STATUS_META: Readonly<Record<ModcodLinkStatus, { readonly label: string; readonly tone: BadgeTone; readonly color: string }>> = {
  optimal: { label: 'Óptimo (BER ≤ 10⁻⁷)', tone: 'emerald', color: '#34d399' },
  degraded: { label: 'Degradado (10⁻⁷ < BER ≤ 10⁻³)', tone: 'amber', color: '#fbbf24' },
  down: { label: 'Caído (BER > 10⁻³)', tone: 'rose', color: '#f43f5e' },
};

export const HPA_REGIME_META: Readonly<Record<HpaOperatingRegime, { readonly label: string; readonly tone: BadgeTone }>> = {
  'single-carrier-linear': { label: 'Portadora única: sin IM multiportadora', tone: 'cyan' },
  'saturated-intermod': { label: 'Cerca de saturación: domina la intermodulación', tone: 'rose' },
  'balanced-backoff': { label: 'Back-off equilibrado (3–10 dB)', tone: 'emerald' },
  'power-starved': { label: 'Back-off excesivo: falta PIRE', tone: 'amber' },
};

/** BER en notación científica legible (es-AR). */
export function formatBer(ber: number): string {
  const [mantissa, exponent] = ber.toExponential(1).split('e');
  return `${(mantissa ?? '').replace('.', ',')}·10^${Number(exponent)}`;
}
