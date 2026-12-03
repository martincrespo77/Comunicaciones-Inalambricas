/**
 * Unidad 3 — Sistemas celulares y comunicaciones en campo cercano.
 * Funciones puras: sin React, sin DOM.
 */
import { PhysicsDomainError, assertFinite, assertPositive } from './errors';
import { wavelengthMeters } from './unit1Propagation';

/** N es válido si existe (i, j) enteros ≥ 0, no ambos nulos, con N = i² + i·j + j². */
export function isValidClusterSize(n: number): boolean {
  if (!Number.isSafeInteger(n) || n < 1) return false;
  // Para cada i, j es la raíz positiva de j² + i·j + (i² − n) = 0 → O(√n)
  const limit = Math.floor(Math.sqrt(n));
  for (let i = 0; i <= limit; i += 1) {
    const discriminant = 4 * n - 3 * i * i;
    if (discriminant < 0) break;
    const j = Math.round((-i + Math.sqrt(discriminant)) / 2);
    if (j >= 0 && i * i + i * j + j * j === n) return true;
  }
  return false;
}

function assertClusterSize(clusterSizeN: number): void {
  if (!isValidClusterSize(clusterSizeN)) {
    throw new PhysicsDomainError(
      'clusterSizeN',
      'debe cumplir N = i² + i·j + j² (1, 3, 4, 7, 9, 12, 13, 16, 19, 21...)',
      clusterSizeN,
    );
  }
}

/** Factor de reducción de interferencia co-canal Q = D/R = √(3N). */
export function coChannelReuseFactorQ(clusterSizeN: number): number {
  assertClusterSize(clusterSizeN);
  return Math.sqrt(3 * clusterSizeN);
}

export type Sectorization = 'omni' | '120deg' | '60deg';

/**
 * Modelo de interferentes de primer anillo por tipo de sectorización (S/I lineal).
 * - omni: 6 interferentes a distancia D → Qⁿ/6.
 * - 120°: 2 interferentes, a D y a D + 0,7R (deducción del apunte U3) → 1/(Q⁻ⁿ + (Q+0,7)⁻ⁿ).
 * - 60°: 1 interferente en el peor caso a D + 0,7R → (Q+0,7)ⁿ.
 */
const SIGNAL_TO_INTERFERENCE_LINEAR: Readonly<Record<Sectorization, (q: number, n: number) => number>> = {
  omni: (q, n) => q ** n / 6,
  '120deg': (q, n) => 1 / (q ** -n + (q + 0.7) ** -n),
  '60deg': (q, n) => (q + 0.7) ** n,
};

export const INTERFERERS_BY_SECTORIZATION: Readonly<Record<Sectorization, number>> = {
  omni: 6,
  '120deg': 2,
  '60deg': 1,
};

/** Relación C/I [dB] para un clúster N, sectorización y exponente de pérdidas n (default 4). */
export function cellularSignalToInterferenceDb(
  clusterSizeN: number,
  sectorization: Sectorization = 'omni',
  pathLossExponent = 4,
): number {
  const q = coChannelReuseFactorQ(clusterSizeN);
  assertPositive('pathLossExponent', pathLossExponent);
  const model = SIGNAL_TO_INTERFERENCE_LINEAR[sectorization];
  if (!model) {
    throw new PhysicsDomainError('sectorization', "debe ser 'omni', '120deg' o '60deg'", sectorization);
  }
  return 10 * Math.log10(model(q, pathLossExponent));
}

/** m = (B_t / B_c) / N, en canales enteros (no se pueden usar fracciones de canal). */
export function channelsPerCell(totalBandwidthKHz: number, channelBandwidthKHz: number, clusterSizeN: number): number {
  assertPositive('totalBandwidthKHz', totalBandwidthKHz, 'kHz');
  assertPositive('channelBandwidthKHz', channelBandwidthKHz, 'kHz');
  assertClusterSize(clusterSizeN);
  if (channelBandwidthKHz > totalBandwidthKHz) {
    throw new PhysicsDomainError('channelBandwidthKHz', 'no puede superar el ancho de banda total', channelBandwidthKHz);
  }
  return Math.floor(Math.floor(totalBandwidthKHz / channelBandwidthKHz) / clusterSizeN);
}

/** Ganancia de procesamiento CDMA G_p = 10·log(W/R) [dB], con W ≥ R. */
export function cdmaProcessingGainDb(spreadBandwidthHz: number, dataBandwidthHz: number): number {
  assertPositive('spreadBandwidthHz', spreadBandwidthHz, 'Hz');
  assertPositive('dataBandwidthHz', dataBandwidthHz, 'Hz');
  if (spreadBandwidthHz < dataBandwidthHz) {
    throw new PhysicsDomainError('spreadBandwidthHz', 'debe ser >= dataBandwidthHz (espectro expandido)', spreadBandwidthHz);
  }
  return 10 * Math.log10(spreadBandwidthHz / dataBandwidthHz);
}

export type HandoverVerdict = 'riesgo-de-corte' | 'optimo' | 'ping-pong';

export interface HandoverDiagnosis {
  readonly deltaDb: number;
  readonly verdict: HandoverVerdict;
  readonly explanation: string;
}

/** Rangos didácticos del margen Δ [dB]. */
export const HANDOVER_DELTA_LIMITS_DB = { min: 3, max: 10 } as const;

interface HandoverRule {
  readonly verdict: HandoverVerdict;
  readonly applies: (delta: number) => boolean;
  readonly explanation: string;
}

const HANDOVER_RULES: readonly HandoverRule[] = [
  {
    verdict: 'riesgo-de-corte',
    applies: (d) => d < HANDOVER_DELTA_LIMITS_DB.min,
    explanation: 'Δ muy chico: no hay tiempo para completar el traspaso antes de caer bajo el umbral de recepción y se corta la llamada.',
  },
  {
    verdict: 'optimo',
    applies: (d) => d <= HANDOVER_DELTA_LIMITS_DB.max,
    explanation: 'Δ ligeramente superior al mínimo necesario: traspasos exitosos sin señalización excesiva.',
  },
  {
    verdict: 'ping-pong',
    applies: () => true,
    explanation: 'Δ muy grande: traspasos innecesarios (efecto ping-pong), más señalización y carga en la MSC.',
  },
];

/** Δ = Umbral HO − Umbral RX [dB] y su diagnóstico. El umbral de HO debe superar al de RX. */
export function handoverMarginDiagnosis(umbralHoDbm: number, umbralRxDbm: number): HandoverDiagnosis {
  assertFinite('umbralHoDbm', umbralHoDbm);
  assertFinite('umbralRxDbm', umbralRxDbm);
  const deltaDb = umbralHoDbm - umbralRxDbm;
  if (deltaDb <= 0) {
    throw new PhysicsDomainError('umbralHoDbm', 'debe ser mayor que umbralRxDbm (Δ > 0)', umbralHoDbm);
  }
  const rule = HANDOVER_RULES.find((r) => r.applies(deltaDb)) as HandoverRule;
  return { deltaDb, verdict: rule.verdict, explanation: rule.explanation };
}

/** Límite campo cercano / lejano (radiánico): λ / (2π) [m]. */
export function nearFieldBoundaryMeters(frequencyHz: number): number {
  return wavelengthMeters(frequencyHz) / (2 * Math.PI);
}
