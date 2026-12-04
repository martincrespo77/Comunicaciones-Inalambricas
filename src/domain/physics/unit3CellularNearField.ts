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
  // hasOwn: una clave heredada ('toString', '__proto__') no debe tomarse como modelo válido.
  const model = Object.hasOwn(SIGNAL_TO_INTERFERENCE_LINEAR, sectorization) ? SIGNAL_TO_INTERFERENCE_LINEAR[sectorization] : undefined;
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

// ─── Reuso co-canal ─────────────────────────────────────────────────────────

/** Distancia de reuso co-canal D = R·√(3N) [km]. */
export function coChannelReuseDistanceKm(cellRadiusKm: number, clusterSizeN: number): number {
  assertPositive('cellRadiusKm', cellRadiusKm, 'km');
  return cellRadiusKm * coChannelReuseFactorQ(clusterSizeN);
}

export type CellSizeCategory = 'pico' | 'micro' | 'mini' | 'macro';

/**
 * Tipos de celda del apunte U3 (pág. 5): pico < 250 m, micro 0,25–0,5 km, mini 0,5–1,5 km,
 * macro 1,5–20 km. Los límites del apunte se solapan (micro "0,2 a 0,5 km"); se toma 250 m.
 */
export const CELL_SIZE_LIMITS_KM = { picoMax: 0.25, microMax: 0.5, miniMax: 1.5, macroMax: 20 } as const;

export function cellSizeCategory(cellRadiusKm: number): CellSizeCategory {
  assertPositive('cellRadiusKm', cellRadiusKm, 'km');
  if (cellRadiusKm > CELL_SIZE_LIMITS_KM.macroMax) {
    throw new PhysicsDomainError('cellRadiusKm', `debe ser <= ${CELL_SIZE_LIMITS_KM.macroMax} km (macro celda)`, cellRadiusKm);
  }
  if (cellRadiusKm < CELL_SIZE_LIMITS_KM.picoMax) return 'pico';
  if (cellRadiusKm < CELL_SIZE_LIMITS_KM.microMax) return 'micro';
  if (cellRadiusKm < CELL_SIZE_LIMITS_KM.miniMax) return 'mini';
  return 'macro';
}

// ─── Capacidad CDMA (apunte U3, págs. 13–15) ────────────────────────────────

export interface CdmaCapacityInput {
  /** B_ss: ancho de banda expandido [Hz]. */
  readonly totalBandwidthHz: number;
  /** B_d: tasa de datos del canal [bps]. */
  readonly dataRateBps: number;
  /** (E_b/I_0) requerida [dB]. */
  readonly requiredEbIoDb: number;
  /** Ganancia por factor de actividad de voz (default 2). */
  readonly voiceActivityGain?: number;
  /** Ganancia por sectorización (default 2,55). */
  readonly sectorizationGain?: number;
  /** Contribución de interferencia del resto del sistema (default 1,5). */
  readonly otherCellInterferenceFactor?: number;
}

export interface CdmaCapacityResult {
  readonly processingGainLinear: number;
  readonly processingGainDb: number;
  /** (C/I) requerida lineal = (E_b/I_0) / (f·G_p). */
  readonly requiredCiLinear: number;
  /** M = ⌊(1/(C/I))/f⌋ + 1 usuarios por celda sin optimizar. */
  readonly baseUsersM: number;
  /** m = ⌊M·g_voz·g_sect⌋ canales por celda. */
  readonly effectiveChannelsPerCell: number;
}

/** Tolerancia para que productos exactos (260·2·2,55 = 1326) no pierdan un canal por redondeo binario. */
const FLOOR_EPSILON = 1e-9;

/**
 * Capacidad de una celda CDMA según el apunte U3: G_p = B_ss/B_d, C/I = (E_b/I_0)/(1,5·G_p),
 * M = [(1/(C/I))/1,5] + 1 y m = M·2·2,55. Con 12,5 MHz, 9600 bps y 7 dB da M = 260 y m = 1326
 * (el apunte informa ≈ 1310 canales/celda).
 */
export function cdmaCellCapacity({
  totalBandwidthHz,
  dataRateBps,
  requiredEbIoDb,
  voiceActivityGain = 2,
  sectorizationGain = 2.55,
  otherCellInterferenceFactor = 1.5,
}: CdmaCapacityInput): CdmaCapacityResult {
  assertPositive('dataRateBps', dataRateBps, 'bps');
  assertPositive('totalBandwidthHz', totalBandwidthHz, 'Hz');
  if (totalBandwidthHz < dataRateBps) {
    throw new PhysicsDomainError('totalBandwidthHz', 'debe ser >= dataRateBps (espectro expandido)', totalBandwidthHz);
  }
  assertPositive('requiredEbIoDb', requiredEbIoDb, 'dB');
  assertFinite('voiceActivityGain', voiceActivityGain);
  if (voiceActivityGain < 1) throw new PhysicsDomainError('voiceActivityGain', 'debe ser >= 1', voiceActivityGain);
  assertFinite('sectorizationGain', sectorizationGain);
  if (sectorizationGain < 1) throw new PhysicsDomainError('sectorizationGain', 'debe ser >= 1', sectorizationGain);
  assertPositive('otherCellInterferenceFactor', otherCellInterferenceFactor);

  const processingGainLinear = totalBandwidthHz / dataRateBps;
  const processingGainDb = 10 * Math.log10(processingGainLinear);
  const ebIoLinear = 10 ** (requiredEbIoDb / 10);
  const requiredCiLinear = ebIoLinear / (otherCellInterferenceFactor * processingGainLinear);
  const baseUsersM = Math.floor(1 / requiredCiLinear / otherCellInterferenceFactor + FLOOR_EPSILON) + 1;
  const effectiveChannelsPerCell = Math.floor(baseUsersM * voiceActivityGain * sectorizationGain + FLOOR_EPSILON);
  return { processingGainLinear, processingGainDb, requiredCiLinear, baseUsersM, effectiveChannelsPerCell };
}

// ─── Simulación de handover ─────────────────────────────────────────────────

export type HandoverMode = 'hard' | 'soft';

export interface HandoverProfileSample {
  readonly positionM: number;
  readonly rssiBs1Dbm: number;
  readonly rssiBs2Dbm: number;
}

export interface HandoverProfileInput {
  readonly distanceM: number;
  readonly umbralHoDbm: number;
  readonly umbralRxDbm: number;
  readonly handoverMode: HandoverMode;
  readonly samples?: number;
}

export interface HandoverProfileResult {
  readonly profile: readonly HandoverProfileSample[];
  readonly diagnosis: HandoverDiagnosis;
  /** Posición donde BS1 cae bajo el umbral de HO (con BS2 en ascenso); null si nunca cae. */
  readonly handoverTriggerPositionM: number | null;
  /** Posición donde BS1 cae bajo el umbral de recepción; null si nunca cae. */
  readonly rxLossPositionM: number | null;
  /** Hard handover con Δ insuficiente ⇒ la llamada puede cortarse. */
  readonly callDropRisk: boolean;
  /** Soft handover: intervalo con ambos canales activos (desde el disparo hasta perder BS1). */
  readonly dualChannelZone: { readonly startM: number; readonly endM: number } | null;
}

/** Perfil didáctico: RSSI en el pie de cada BS y en la BS opuesta [dBm]. */
export const HANDOVER_PROFILE_RSSI_DBM = { near: -55, far: -110 } as const;
export const HANDOVER_DEFAULT_SAMPLES = 41;
const HANDOVER_MAX_SAMPLES = 2001;

const HANDOVER_MODES: readonly HandoverMode[] = ['hard', 'soft'];

/**
 * Pérdida log-distancia con referencia d₀ = D: RSSI(x) = P_cerca − (P_cerca − P_lejos)·log₂(1 + x/D).
 * Cae −55 → −110 dBm y ambas curvas se cruzan en D/2 a ≈ −87,2 dBm, de modo que los umbrales
 * típicos (HO −88, RX −95 dBm) quedan a la vista.
 */
function rssiAt(fromBsM: number, distanceM: number): number {
  const { near, far } = HANDOVER_PROFILE_RSSI_DBM;
  return near - (near - far) * Math.log2(1 + fromBsM / distanceM);
}

/** Posición exacta (inversa analítica del perfil de BS1) donde BS1 vale `levelDbm`; null fuera de [0, D]. */
function bs1PositionForLevel(levelDbm: number, distanceM: number): number | null {
  const { near, far } = HANDOVER_PROFILE_RSSI_DBM;
  if (levelDbm >= near) return 0;
  if (levelDbm < far) return null;
  return distanceM * (2 ** ((near - levelDbm) / (near - far)) - 1);
}

export function handoverProfileSimulation({
  distanceM,
  umbralHoDbm,
  umbralRxDbm,
  handoverMode,
  samples = HANDOVER_DEFAULT_SAMPLES,
}: HandoverProfileInput): HandoverProfileResult {
  assertPositive('distanceM', distanceM, 'm');
  const diagnosis = handoverMarginDiagnosis(umbralHoDbm, umbralRxDbm);
  if (!HANDOVER_MODES.includes(handoverMode)) {
    throw new PhysicsDomainError('handoverMode', "debe ser 'hard' o 'soft'", handoverMode);
  }
  if (!Number.isSafeInteger(samples) || samples < 11 || samples > HANDOVER_MAX_SAMPLES) {
    throw new PhysicsDomainError('samples', `debe ser un entero en [11, ${HANDOVER_MAX_SAMPLES}]`, samples);
  }
  const profile: HandoverProfileSample[] = Array.from({ length: samples }, (_, k) => {
    const positionM = (distanceM * k) / (samples - 1);
    return { positionM, rssiBs1Dbm: rssiAt(positionM, distanceM), rssiBs2Dbm: rssiAt(distanceM - positionM, distanceM) };
  });
  const handoverTriggerPositionM = bs1PositionForLevel(umbralHoDbm, distanceM);
  const rxLossPositionM = bs1PositionForLevel(umbralRxDbm, distanceM);
  const dualChannelZone =
    handoverMode === 'soft' && handoverTriggerPositionM !== null
      ? { startM: handoverTriggerPositionM, endM: rxLossPositionM ?? distanceM }
      : null;
  return {
    profile,
    diagnosis,
    handoverTriggerPositionM,
    rxLossPositionM,
    callDropRisk: handoverMode === 'hard' && diagnosis.verdict === 'riesgo-de-corte',
    dualChannelZone,
  };
}

// ─── Campo cercano vs campo lejano ──────────────────────────────────────────

/** Impedancia intrínseca del espacio libre Z₀ = 120π ≈ 377 Ω (valor de cátedra). */
export const FREE_SPACE_IMPEDANCE_OHMS = 377;

export type NearFieldSourceType = 'magnetic-loop' | 'electric-dipole';
export type FieldRegion = 'near-field' | 'transition' | 'far-field';
export type FieldDecayLaw = '1/r³' | '1/r²' | '1/r';

export interface NearFieldWaveInput {
  readonly frequencyHz: number;
  readonly distanceMeters: number;
  readonly sourceType: NearFieldSourceType;
}

export interface NearFieldWaveResult {
  readonly wavelengthM: number;
  /** r₀ = λ/(2π) [m]. */
  readonly boundaryMeters: number;
  /** kr = r/r₀ = 2πr/λ. */
  readonly kr: number;
  readonly region: FieldRegion;
  /** Z = E/H [Ω]. */
  readonly waveImpedanceOhms: number;
  readonly electricDecayLaw: FieldDecayLaw;
  readonly magneticDecayLaw: FieldDecayLaw;
  /** Acoplamiento inductivo (NFC/RFID HF) viable: lazo magnético fuera del campo lejano. */
  readonly inductiveCouplingViable: boolean;
}

/** Límites de región en múltiplos de r₀. */
export const FIELD_REGION_LIMITS_KR = { nearMax: 0.5, transitionMax: 2 } as const;

/** Leyes de atenuación dominantes por región (en transición domina el término de inducción 1/r²). */
const DECAY_LAWS: Readonly<Record<FieldRegion, { readonly electric: FieldDecayLaw; readonly magnetic: FieldDecayLaw }>> = {
  'near-field': { electric: '1/r³', magnetic: '1/r²' },
  transition: { electric: '1/r²', magnetic: '1/r²' },
  'far-field': { electric: '1/r', magnetic: '1/r' },
};

/** Z(kr) por tipo de fuente: el lazo (alta corriente) tiene Z < Z₀; el dipolo (alta tensión) Z > Z₀. */
const WAVE_IMPEDANCE: Readonly<Record<NearFieldSourceType, (kr: number) => number>> = {
  'magnetic-loop': (kr) => (FREE_SPACE_IMPEDANCE_OHMS * kr) / Math.sqrt(1 + kr * kr),
  'electric-dipole': (kr) => (FREE_SPACE_IMPEDANCE_OHMS * Math.sqrt(1 + kr * kr)) / kr,
};

function classifyRegion(kr: number): FieldRegion {
  if (kr < FIELD_REGION_LIMITS_KR.nearMax) return 'near-field';
  if (kr <= FIELD_REGION_LIMITS_KR.transitionMax) return 'transition';
  return 'far-field';
}

export function nearFieldWaveBehavior({ frequencyHz, distanceMeters, sourceType }: NearFieldWaveInput): NearFieldWaveResult {
  assertPositive('frequencyHz', frequencyHz, 'Hz');
  assertPositive('distanceMeters', distanceMeters, 'm');
  const impedance = Object.hasOwn(WAVE_IMPEDANCE, sourceType) ? WAVE_IMPEDANCE[sourceType] : undefined;
  if (!impedance) {
    throw new PhysicsDomainError('sourceType', "debe ser 'magnetic-loop' o 'electric-dipole'", sourceType);
  }
  const wavelengthM = wavelengthMeters(frequencyHz);
  const boundaryMeters = nearFieldBoundaryMeters(frequencyHz);
  const kr = distanceMeters / boundaryMeters;
  const region = classifyRegion(kr);
  return {
    wavelengthM,
    boundaryMeters,
    kr,
    region,
    waveImpedanceOhms: impedance(kr),
    electricDecayLaw: DECAY_LAWS[region].electric,
    magneticDecayLaw: DECAY_LAWS[region].magnetic,
    inductiveCouplingViable: sourceType === 'magnetic-loop' && region !== 'far-field',
  };
}
