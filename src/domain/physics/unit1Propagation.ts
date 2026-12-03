/**
 * Unidad 1 — Propagación y radioenlaces terrestres.
 * Funciones puras: sin React, sin DOM. Unidades indicadas por sufijo.
 */
import {
  EARTH_RADIUS_KM,
  FSPL_CONSTANT_KM_GHZ_DB,
  MINUTES_PER_YEAR,
  RADIO_HORIZON_FACTOR,
  SPEED_OF_LIGHT_M_S,
} from './constants';
import {
  PhysicsDomainError,
  assertFinite,
  assertInClosedRange,
  assertInRightOpenRange,
  assertNonNegative,
  assertPositive,
} from './errors';
import { degToRad, ghzToHz } from './units';

/** λ = c / f, con f en Hz → λ en metros. */
export function wavelengthMeters(frequencyHz: number): number {
  assertPositive('frequencyHz', frequencyHz, 'Hz');
  return SPEED_OF_LIGHT_M_S / frequencyHz;
}

/** Horizonte radioeléctrico con K = 4/3: d = 4,12·(√hₑ + √hᵣ) [km], alturas en m. */
export function radioHorizonKm(txHeightM: number, rxHeightM: number): number {
  assertNonNegative('txHeightM', txHeightM, 'm');
  assertNonNegative('rxHeightM', rxHeightM, 'm');
  return RADIO_HORIZON_FACTOR * (Math.sqrt(txHeightM) + Math.sqrt(rxHeightM));
}

export interface IonosphericResult {
  /** Máxima frecuencia utilizable [MHz]. */
  readonly mufMHz: number;
  /** Frecuencia óptima de trabajo = 0,85·MUF [MHz]. */
  readonly fotMHz: number;
}

/** Ley de la secante: MUF = f_c / cos θᵢ; FOT = 0,85·MUF. θᵢ en grados ∈ [0, 90). */
export function ionosphericMufAndFot(criticalFreqMHz: number, incidenceAngleDeg: number): IonosphericResult {
  assertPositive('criticalFreqMHz', criticalFreqMHz, 'MHz');
  assertInRightOpenRange('incidenceAngleDeg', incidenceAngleDeg, 0, 90, '°');
  const mufMHz = criticalFreqMHz / Math.cos(degToRad(incidenceAngleDeg));
  return { mufMHz, fotMHz: 0.85 * mufMHz };
}

/** Atenuación de espacio libre A₀ = 92,45 + 20·log d[km] + 20·log f[GHz] [dB]. */
export function freeSpacePathLossDb(distanceKm: number, frequencyGHz: number): number {
  assertPositive('distanceKm', distanceKm, 'km');
  assertPositive('frequencyGHz', frequencyGHz, 'GHz');
  return FSPL_CONSTANT_KM_GHZ_DB + 20 * Math.log10(distanceKm) + 20 * Math.log10(frequencyGHz);
}

export interface LinkBudgetParams {
  readonly txPowerDbm: number;
  readonly txGainDbi: number;
  readonly rxGainDbi: number;
  readonly distanceKm: number;
  readonly frequencyGHz: number;
  /** Umbral de recepción (sensibilidad) del receptor [dBm]. */
  readonly sensitivityDbm: number;
  /** L_c: conectores [dB]. */
  readonly connectorLossDb?: number;
  /** L_lt: líneas de transmisión / guías [dB]. */
  readonly transmissionLineLossDb?: number;
  /** L_ll: lluvia [dB]. */
  readonly rainLossDb?: number;
  /** L_ga: gases atmosféricos [dB]. */
  readonly gasLossDb?: number;
  /** L_d: difracción / obstrucción [dB]. */
  readonly diffractionLossDb?: number;
}

export interface LinkBudgetResult {
  readonly aoDb: number;
  readonly totalLossesDb: number;
  readonly prDbm: number;
  /** P_r − S: positivo = sobra señal. */
  readonly marginDb: number;
  readonly isFeasible: boolean;
}

/** Pr = Pe + Ge + Gr − A₀ − Lc − Llt − Lll − Lga − Ld [dBm]. */
export function linkBudgetDbm(params: LinkBudgetParams): LinkBudgetResult {
  assertFinite('txPowerDbm', params.txPowerDbm);
  assertFinite('txGainDbi', params.txGainDbi);
  assertFinite('rxGainDbi', params.rxGainDbi);
  assertFinite('sensitivityDbm', params.sensitivityDbm);
  const losses = {
    connectorLossDb: params.connectorLossDb ?? 0,
    transmissionLineLossDb: params.transmissionLineLossDb ?? 0,
    rainLossDb: params.rainLossDb ?? 0,
    gasLossDb: params.gasLossDb ?? 0,
    diffractionLossDb: params.diffractionLossDb ?? 0,
  };
  for (const [name, value] of Object.entries(losses)) {
    assertNonNegative(name, value, 'dB');
  }
  const aoDb = freeSpacePathLossDb(params.distanceKm, params.frequencyGHz);
  const extraLossesDb = Object.values(losses).reduce((acc, v) => acc + v, 0);
  const prDbm = params.txPowerDbm + params.txGainDbi + params.rxGainDbi - aoDb - extraLossesDb;
  const marginDb = prDbm - params.sensitivityDbm;
  return { aoDb, totalLossesDb: aoDb + extraLossesDb, prDbm, marginDb, isFeasible: marginDb >= 0 };
}

/** Radio de la n-ésima zona de Fresnel: Rₙ = √(n·λ·d₁·d₂/(d₁+d₂)) [m]. */
export function fresnelRadiusMeters(n: number, wavelengthM: number, d1Meters: number, d2Meters: number): number {
  if (!Number.isInteger(n) || n < 1) {
    throw new PhysicsDomainError('n', 'debe ser un entero >= 1 (número de zona de Fresnel)', n);
  }
  assertPositive('wavelengthM', wavelengthM, 'm');
  assertPositive('d1Meters', d1Meters, 'm');
  assertPositive('d2Meters', d2Meters, 'm');
  return Math.sqrt((n * wavelengthM * d1Meters * d2Meters) / (d1Meters + d2Meters));
}

export type AtmosphereCategory = 'subestandar' | 'estandar' | 'superestandar' | 'ducting';

export interface AtmosphereClassification {
  readonly category: AtmosphereCategory;
  readonly label: string;
  /** K = 157 / (157 + ΔN). `null` en ducting (K → ∞ o negativo: el rayo queda atrapado). */
  readonly kFactor: number | null;
  readonly description: string;
}

interface AtmosphereBand {
  readonly category: AtmosphereCategory;
  readonly label: string;
  readonly description: string;
  /** El gradiente pertenece a la banda si `matches(ΔN)`. */
  readonly matches: (deltaN: number) => boolean;
}

/** Tabla de cátedra ΔN/km → tipo de atmósfera (ordenada; se toma la primera que aplica). */
const ATMOSPHERE_BANDS: readonly AtmosphereBand[] = [
  {
    category: 'subestandar',
    label: 'Subestándar',
    description: 'ΔN > 0: K < 1, el rayo se curva hacia arriba y "ve" la Tierra más abultada (peor despejamiento).',
    matches: (d) => d > 0,
  },
  {
    category: 'estandar',
    label: 'Estándar',
    description: '0 ≥ ΔN ≥ −79 N/km: refracción normal, K típico 4/3.',
    matches: (d) => d >= -79,
  },
  {
    category: 'superestandar',
    label: 'Superestándar',
    description: '−79 > ΔN ≥ −157 N/km: el rayo se curva más hacia la Tierra (K grande).',
    matches: (d) => d >= -157,
  },
  {
    category: 'ducting',
    label: 'Ducting (conducto)',
    description: 'ΔN < −157 N/km: el rayo queda guiado en un conducto troposférico (alcances anómalos e interferencias).',
    matches: () => true,
  },
];

export function classifyAtmosphereByDeltaN(deltaNPerKm: number): AtmosphereClassification {
  assertFinite('deltaNPerKm', deltaNPerKm);
  const band = ATMOSPHERE_BANDS.find((b) => b.matches(deltaNPerKm));
  // La última banda siempre aplica; el find nunca devuelve undefined.
  const resolved = band ?? (ATMOSPHERE_BANDS[ATMOSPHERE_BANDS.length - 1] as AtmosphereBand);
  const denominator = 157 + deltaNPerKm;
  const kFactor = denominator > 0 ? 157 / denominator : null;
  return { category: resolved.category, label: resolved.label, kFactor, description: resolved.description };
}

/** Abultamiento terrestre Z(K) = d₁·d₂ / (2·K·a₀) · 1000 [m], con d en km. */
export function earthBulgeMeters(d1Km: number, d2Km: number, kFactor: number, earthRadiusKm = EARTH_RADIUS_KM): number {
  assertNonNegative('d1Km', d1Km, 'km');
  assertNonNegative('d2Km', d2Km, 'km');
  assertPositive('kFactor', kFactor);
  assertPositive('earthRadiusKm', earthRadiusKm, 'km');
  return ((d1Km * d2Km) / (2 * kFactor * earthRadiusKm)) * 1000;
}

export interface ClearanceParams {
  readonly d1Km: number;
  readonly d2Km: number;
  readonly frequencyGHz: number;
  /** Cota del obstáculo (incluye vegetación/edificios) sobre la referencia común [m]. */
  readonly obstacleHeightM: number;
  /** Altura de la antena A sobre la referencia común [m]. */
  readonly towerAHeightM: number;
  /** Altura de la antena B sobre la referencia común [m]. */
  readonly towerBHeightM: number;
}

export interface ClearanceResult {
  readonly wavelengthM: number;
  readonly r1M: number;
  /** Z(K = 4/3) [m]. */
  readonly bulgeK43M: number;
  /** Z(K = 4/5) [m]. */
  readonly bulgeK45M: number;
  /** C₁ = Z(4/3) + 100 %·R₁ [m]. */
  readonly c1M: number;
  /** C₂ = Z(4/5) + 30 %·R₁ [m]. */
  readonly c2M: number;
  readonly governingCriterion: 'K=4/3 con 100% R1' | 'K=4/5 con 30% R1';
  /** h_haz necesaria sobre el obstáculo = h_obs + máx(C₁, C₂) [m]. */
  readonly requiredBeamHeightM: number;
  /** Altura real del haz sobre el punto del obstáculo (interpolación lineal A→B) [m]. */
  readonly beamHeightAtObstacleM: number;
  readonly isClear: boolean;
  /** Altura necesaria de A manteniendo B fija [m]. */
  readonly requiredTowerAHeightM: number;
  /** Altura necesaria de B manteniendo A fija [m]. */
  readonly requiredTowerBHeightM: number;
}

/**
 * Criterio de despejamiento UIT usado en la cátedra:
 * 100 % de R₁ con K = 4/3 y 30 % de R₁ con K = 4/5; gobierna el más exigente.
 */
export function uitClearanceEvaluation(params: ClearanceParams): ClearanceResult {
  const { d1Km, d2Km, frequencyGHz, obstacleHeightM, towerAHeightM, towerBHeightM } = params;
  assertPositive('d1Km', d1Km, 'km');
  assertPositive('d2Km', d2Km, 'km');
  assertFinite('obstacleHeightM', obstacleHeightM);
  assertFinite('towerAHeightM', towerAHeightM);
  assertFinite('towerBHeightM', towerBHeightM);

  const wavelengthM = wavelengthMeters(ghzToHz(frequencyGHz));
  const r1M = fresnelRadiusMeters(1, wavelengthM, d1Km * 1000, d2Km * 1000);
  const bulgeK43M = earthBulgeMeters(d1Km, d2Km, 4 / 3);
  const bulgeK45M = earthBulgeMeters(d1Km, d2Km, 4 / 5);
  const c1M = bulgeK43M + r1M;
  const c2M = bulgeK45M + 0.3 * r1M;
  const governingCriterion = c2M >= c1M ? 'K=4/5 con 30% R1' : 'K=4/3 con 100% R1';
  const requiredBeamHeightM = obstacleHeightM + Math.max(c1M, c2M);

  const dKm = d1Km + d2Km;
  const beamHeightAtObstacleM = towerAHeightM + ((towerBHeightM - towerAHeightM) * d1Km) / dKm;
  // h_haz = hA·(d2/d) + hB·(d1/d) → despejar cada altura dejando la otra fija
  const requiredTowerAHeightM = (requiredBeamHeightM * dKm - towerBHeightM * d1Km) / d2Km;
  const requiredTowerBHeightM = (requiredBeamHeightM * dKm - towerAHeightM * d2Km) / d1Km;

  return {
    wavelengthM,
    r1M,
    bulgeK43M,
    bulgeK45M,
    c1M,
    c2M,
    governingCriterion,
    requiredBeamHeightM,
    beamHeightAtObstacleM,
    isClear: beamHeightAtObstacleM >= requiredBeamHeightM,
    requiredTowerAHeightM,
    requiredTowerBHeightM,
  };
}

/** Separación vertical de diversidad (Vigants): Δh = λ·d / (4·h₁) [m]. */
export function vigantsVerticalDiversityMeters(wavelengthM: number, distanceM: number, primaryAntennaHeightM: number): number {
  assertPositive('wavelengthM', wavelengthM, 'm');
  assertPositive('distanceM', distanceM, 'm');
  assertPositive('primaryAntennaHeightM', primaryAntennaHeightM, 'm');
  return (wavelengthM * distanceM) / (4 * primaryAntennaHeightM);
}

/**
 * Ganancia de un reflector pasivo plano:
 * G_rp = 42,8 + 40·log f[GHz] + 20·log(a·cos ψ) [dB], a = área [m²], ψ ∈ [0, 90).
 */
export function passiveReflectorGainDb(frequencyGHz: number, areaM2: number, angleDeg: number): number {
  assertPositive('frequencyGHz', frequencyGHz, 'GHz');
  assertPositive('areaM2', areaM2, 'm²');
  assertInRightOpenRange('angleDeg', angleDeg, 0, 90, '°');
  return 42.8 + 40 * Math.log10(frequencyGHz) + 20 * Math.log10(areaM2 * Math.cos(degToRad(angleDeg)));
}

export interface UnavailabilityResult {
  /** U = MTTR / (MTBF + MTTR) (adimensional). */
  readonly unavailability: number;
  readonly availability: number;
  readonly minutesOutPerYear: number;
}

export function equipmentUnavailability(mttrHours: number, mtbfHours: number): UnavailabilityResult {
  assertNonNegative('mttrHours', mttrHours, 'h');
  assertPositive('mtbfHours', mtbfHours, 'h');
  const unavailability = mttrHours / (mtbfHours + mttrHours);
  return {
    unavailability,
    availability: 1 - unavailability,
    minutesOutPerYear: unavailability * MINUTES_PER_YEAR,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Paquete 2 — Laboratorios animados de la Unidad 1
// ─────────────────────────────────────────────────────────────────────────────

/** Bandas UIT por década de frecuencia (Reglamento de Radiocomunicaciones). */
export type RadioBand = 'VLF' | 'LF' | 'MF' | 'HF' | 'VHF' | 'UHF' | 'SHF' | 'EHF';

const RADIO_BAND_UPPER_LIMITS_MHZ: readonly { readonly band: RadioBand; readonly upperMHz: number }[] = [
  { band: 'VLF', upperMHz: 0.03 },
  { band: 'LF', upperMHz: 0.3 },
  { band: 'MF', upperMHz: 3 },
  { band: 'HF', upperMHz: 30 },
  { band: 'VHF', upperMHz: 300 },
  { band: 'UHF', upperMHz: 3000 },
  { band: 'SHF', upperMHz: 30000 },
];

/** Banda UIT de una frecuencia [MHz]; el límite superior pertenece a la banda inferior (3 MHz → MF). */
export function radioBandForFrequencyMHz(frequencyMHz: number): RadioBand {
  assertPositive('frequencyMHz', frequencyMHz, 'MHz');
  return RADIO_BAND_UPPER_LIMITS_MHZ.find((b) => frequencyMHz <= b.upperMHz)?.band ?? 'EHF';
}

/** Límites del régimen ionosférico HF [MHz]. */
export const HF_LOWER_LIMIT_MHZ = 3;
export const HF_UPPER_LIMIT_MHZ = 30;
/** Altura virtual por defecto de la capa reflejante F2 [km] (apunte U1: F2 entre 210 y 500 km). */
export const DEFAULT_F2_VIRTUAL_HEIGHT_KM = 300;

export type IonosphericRegime =
  | 'ground-wave'
  | 'space-wave-los'
  | 'absorbed-d-layer'
  | 'penetrates-ionosphere'
  | 'reflected-optimal'
  | 'reflected-marginal';

export interface IonosphericPropagationParams {
  readonly frequencyMHz: number;
  readonly criticalFreqMHz: number;
  /** Ángulo de incidencia sobre la capa, medido desde la vertical [°] ∈ [0, 90). */
  readonly incidenceAngleDeg: number;
  /** Mínima frecuencia utilizable (absorción de la capa D) [MHz]. */
  readonly lufMHz: number;
  readonly isDaytime: boolean;
  /** Altura virtual de la capa reflejante [km]; por defecto F2 = 300 km. */
  readonly virtualHeightKm?: number;
}

export interface IonosphericPropagationOutcome {
  readonly regime: IonosphericRegime;
  readonly mufMHz: number;
  readonly fotMHz: number;
  readonly virtualHeightKm: number;
  /** Distancia de salto 2·h_v·tan θᵢ [km] si la onda vuelve por la ionosfera; `null` si no refleja. */
  readonly skipDistanceKm: number | null;
  readonly isReflected: boolean;
  /** De día la capa D atenúa LF/MF: la onda de superficie se acorta. */
  readonly dLayerAbsorptionWarning: boolean;
  /** Explicación física breve, apta para defender en el oral. */
  readonly explanation: string;
}

const fmtMHz = (v: number): string => `${v.toFixed(2)} MHz`;

/**
 * Régimen de propagación de una onda según frecuencia, ionosfera y horario:
 * LF/MF onda de superficie, VHF+ onda espacial LOS y, en HF, absorción en D,
 * perforación sobre la MUF o reflexión (óptima ≤ FOT, marginal entre FOT y MUF).
 */
export function ionosphericPropagationOutcome(params: IonosphericPropagationParams): IonosphericPropagationOutcome {
  const { frequencyMHz, criticalFreqMHz, incidenceAngleDeg, lufMHz, isDaytime } = params;
  assertPositive('frequencyMHz', frequencyMHz, 'MHz');
  assertPositive('lufMHz', lufMHz, 'MHz');
  if (typeof isDaytime !== 'boolean') {
    throw new PhysicsDomainError('isDaytime', 'debe ser booleano', isDaytime);
  }
  const virtualHeightKm = params.virtualHeightKm ?? DEFAULT_F2_VIRTUAL_HEIGHT_KM;
  assertPositive('virtualHeightKm', virtualHeightKm, 'km');
  const { mufMHz, fotMHz } = ionosphericMufAndFot(criticalFreqMHz, incidenceAngleDeg);

  const regime = classifyIonosphericRegime(frequencyMHz, mufMHz, fotMHz, lufMHz, isDaytime);
  const isReflected = regime === 'reflected-optimal' || regime === 'reflected-marginal';
  const skipDistanceKm = isReflected ? 2 * virtualHeightKm * Math.tan(degToRad(incidenceAngleDeg)) : null;
  const dLayerAbsorptionWarning = regime === 'ground-wave' && isDaytime;

  const explanations: Readonly<Record<IonosphericRegime, string>> = {
    'ground-wave': `f = ${fmtMHz(frequencyMHz)} < ${HF_LOWER_LIMIT_MHZ} MHz (LF/MF): onda de superficie con polarización vertical que sigue la curvatura terrestre.${
      dLayerAbsorptionWarning ? ' De día la capa D absorbe la componente ionosférica y acorta el alcance.' : ' De noche, sin capa D, también hay retorno ionosférico lejano.'
    }`,
    'space-wave-los': `f = ${fmtMHz(frequencyMHz)} > ${HF_UPPER_LIMIT_MHZ} MHz (VHF/UHF/SHF): la ionosfera no alcanza a refractarla y la perfora; el enlace es por onda directa con línea de vista (horizonte 4,12·(√hₑ + √hᵣ)).`,
    'absorbed-d-layer': `De día la capa D (50–90 km) está ionizada: f = ${fmtMHz(frequencyMHz)} < LUF = ${fmtMHz(lufMHz)} y la energía se absorbe por colisiones antes de llegar a E/F.`,
    'penetrates-ionosphere': `f = ${fmtMHz(frequencyMHz)} supera la MUF = f_c/cos θᵢ = ${fmtMHz(mufMHz)}: la capa no alcanza a curvar el rayo y escapa al espacio.`,
    'reflected-optimal': `LUF ≤ f ≤ FOT = 0,85·MUF = ${fmtMHz(fotMHz)}: refracción estable en la capa a ${virtualHeightKm.toFixed(0)} km con margen frente a variaciones de f_c.`,
    'reflected-marginal': `FOT = ${fmtMHz(fotMHz)} < f ≤ MUF = ${fmtMHz(mufMHz)}: hay retorno, pero cualquier caída de f_c corta el enlace. Conviene bajar a la FOT.`,
  };

  return {
    regime,
    mufMHz,
    fotMHz,
    virtualHeightKm,
    skipDistanceKm,
    isReflected,
    dLayerAbsorptionWarning,
    explanation: explanations[regime],
  };
}

function classifyIonosphericRegime(
  frequencyMHz: number,
  mufMHz: number,
  fotMHz: number,
  lufMHz: number,
  isDaytime: boolean,
): IonosphericRegime {
  if (frequencyMHz < HF_LOWER_LIMIT_MHZ) return 'ground-wave';
  if (frequencyMHz > HF_UPPER_LIMIT_MHZ) return 'space-wave-los';
  if (isDaytime && frequencyMHz < lufMHz) return 'absorbed-d-layer';
  if (frequencyMHz > mufMHz) return 'penetrates-ionosphere';
  if (frequencyMHz <= fotMHz) return 'reflected-optimal';
  return 'reflected-marginal';
}

export interface SkipZone {
  readonly startKm: number;
  readonly endKm: number;
}

/**
 * Zona de silencio: tramo entre el fin del alcance de onda de superficie/directa y el
 * primer retorno ionosférico. `null` si no hay retorno o si ambos alcances se solapan.
 */
export function ionosphericSkipZone(groundRangeKm: number, skipDistanceKm: number | null): SkipZone | null {
  assertNonNegative('groundRangeKm', groundRangeKm, 'km');
  if (skipDistanceKm === null) return null;
  assertNonNegative('skipDistanceKm', skipDistanceKm, 'km');
  return skipDistanceKm > groundRangeKm ? { startKm: groundRangeKm, endKm: skipDistanceKm } : null;
}

export const DEFAULT_PROFILE_SAMPLES = 41;

function assertSampleCount(samples: number): void {
  if (!Number.isInteger(samples) || samples < 3) {
    throw new PhysicsDomainError('samples', 'debe ser un entero >= 3', samples);
  }
}

/** Abscisas equiespaciadas en [0, d] [km], con los extremos exactos. */
function sampleAbscissasKm(dTotalKm: number, samples: number): number[] {
  return Array.from({ length: samples }, (_, i) => (i === samples - 1 ? dTotalKm : (dTotalKm * i) / (samples - 1)));
}

export interface FresnelProfilePoint {
  readonly xKm: number;
  /** Radio de la 1.ª zona de Fresnel [m]. */
  readonly r1M: number;
  /** Radio de la 2.ª zona (contrafase λ/2 respecto de la 1.ª) [m]. */
  readonly r2M: number;
}

export interface FresnelProfileParams {
  readonly dTotalKm: number;
  readonly frequencyGHz: number;
  readonly samples?: number;
}

/** Elipsoides de la 1.ª y 2.ª zona de Fresnel muestreados a lo largo del trayecto (0 en los extremos). */
export function fresnelEllipseProfile({ dTotalKm, frequencyGHz, samples = DEFAULT_PROFILE_SAMPLES }: FresnelProfileParams): readonly FresnelProfilePoint[] {
  assertPositive('dTotalKm', dTotalKm, 'km');
  assertPositive('frequencyGHz', frequencyGHz, 'GHz');
  assertSampleCount(samples);
  const lambdaM = wavelengthMeters(ghzToHz(frequencyGHz));
  return sampleAbscissasKm(dTotalKm, samples).map((xKm) => {
    const d1M = xKm * 1000;
    const d2M = (dTotalKm - xKm) * 1000;
    if (d1M <= 0 || d2M <= 0) return { xKm, r1M: 0, r2M: 0 };
    return { xKm, r1M: fresnelRadiusMeters(1, lambdaM, d1M, d2M), r2M: fresnelRadiusMeters(2, lambdaM, d1M, d2M) };
  });
}

export interface TerrainProfilePoint {
  readonly xKm: number;
  /** Abultamiento de la Tierra ficticia Z(K) sobre la cuerda [m]. */
  readonly bulgeM: number;
}

export interface CurvedTerrainParams {
  readonly dTotalKm: number;
  /**
   * Factor K > 0. `null` representa ducting (K → ∞): la Tierra ficticia es plana
   * y el abultamiento es nulo en todo el trayecto.
   */
  readonly kFactor: number | null;
  readonly samples?: number;
}

/** Perfil de la Tierra ficticia de radio K·a₀ a lo largo del trayecto. */
export function curvedTerrainProfile({ dTotalKm, kFactor, samples = DEFAULT_PROFILE_SAMPLES }: CurvedTerrainParams): readonly TerrainProfilePoint[] {
  assertPositive('dTotalKm', dTotalKm, 'km');
  if (kFactor !== null) assertPositive('kFactor', kFactor);
  assertSampleCount(samples);
  return sampleAbscissasKm(dTotalKm, samples).map((xKm) => ({
    xKm,
    bulgeM: kFactor === null ? 0 : earthBulgeMeters(xKm, Math.max(0, dTotalKm - xKm), kFactor),
  }));
}

/** Piso de la interferencia de dos rayos: evita log10(0) en un nulo perfecto [dB]. */
export const TWO_RAY_FLOOR_DB = -40;

export type DiversityPlacement = 'below' | 'above';

export interface TwoRayParams {
  readonly frequencyGHz: number;
  readonly distanceM: number;
  readonly txHeightM: number;
  readonly rxHeightM: number;
  /** Coeficiente de reflexión de la superficie ∈ [−1, 1]; agua lisa ≈ −1 (inversión de fase). */
  readonly reflectionCoeffGamma?: number;
  /** Separación vertical de la antena de diversidad respecto de la principal [m]. */
  readonly diversityOffsetM?: number;
  /**
   * Dónde se monta la antena de diversidad. Por defecto `'below'` (misma torre, más abajo):
   * exige `rxHeightM − diversityOffsetM > 0`, si no lanza PhysicsDomainError.
   */
  readonly diversityPlacement?: DiversityPlacement;
}

export interface TwoRayResult {
  readonly wavelengthM: number;
  /** Δr ≈ 2·h₁·h₂/d [m] de la antena principal. */
  readonly pathDifferenceM: number;
  /** Punto de reflexión especular medido desde TX (Tierra plana): d·h_TX/(h_TX + h_RX) [m]. */
  readonly reflectionPointFromTxM: number;
  /** Δφ = 2π·Δr/λ + φ_Γ [rad], reducida a [0, 2π). */
  readonly phaseDifferenceRad: number;
  /** Nivel relativo al rayo directo solo: 20·log|1 + |Γ|·e^{jΔφ}| [dB], con piso de −40 dB. */
  readonly primarySignalDeltaDb: number;
  readonly secondaryHeightM: number | null;
  readonly secondarySignalDeltaDb: number | null;
  /** Selección de la mejor rama: máx(principal, diversidad) [dB]. */
  readonly combinedSignalDeltaDb: number;
  /**
   * Δh de Vigants = λ·d/(4·h_TX) [m]: corre Δr exactamente λ/2 en recepción. Se usa la altura
   * del extremo opuesto (TX), porque ∂Δr/∂h_RX = 2·h_TX/d (TP: λ·D/(4·H_Tx) = 4,90 m).
   */
  readonly vigantsRecommendedDeltaHM: number;
}

function twoRayDeltaDb(pathDifferenceM: number, wavelengthM: number, gammaAbs: number, gammaPhaseRad: number): { phase: number; db: number } {
  const twoPi = 2 * Math.PI;
  const raw = (twoPi * pathDifferenceM) / wavelengthM + gammaPhaseRad;
  const phase = ((raw % twoPi) + twoPi) % twoPi;
  const re = 1 + gammaAbs * Math.cos(phase);
  const im = gammaAbs * Math.sin(phase);
  const amplitude = Math.hypot(re, im);
  const db = amplitude > 0 ? Math.max(TWO_RAY_FLOOR_DB, 20 * Math.log10(amplitude)) : TWO_RAY_FLOOR_DB;
  return { phase, db };
}

/**
 * Modelo de dos rayos sobre superficie lisa (agua): rayo directo + reflejado con Γ.
 * Δr ≈ 2·h₁·h₂/d, fase de Γ = π si Γ < 0. Opcionalmente evalúa una antena de diversidad
 * vertical y la combinación por selección.
 */
export function twoRayMultipathEvaluation(params: TwoRayParams): TwoRayResult {
  const { frequencyGHz, distanceM, txHeightM, rxHeightM, diversityOffsetM } = params;
  const gamma = params.reflectionCoeffGamma ?? -1;
  const placement = params.diversityPlacement ?? 'below';
  assertPositive('frequencyGHz', frequencyGHz, 'GHz');
  assertPositive('distanceM', distanceM, 'm');
  assertPositive('txHeightM', txHeightM, 'm');
  assertPositive('rxHeightM', rxHeightM, 'm');
  assertInClosedRange('reflectionCoeffGamma', gamma, -1, 1);
  if (placement !== 'below' && placement !== 'above') {
    throw new PhysicsDomainError('diversityPlacement', "debe ser 'below' o 'above'", placement);
  }

  const wavelengthM = wavelengthMeters(ghzToHz(frequencyGHz));
  const gammaAbs = Math.abs(gamma);
  const gammaPhaseRad = gamma < 0 ? Math.PI : 0;
  const pathDifferenceM = (2 * txHeightM * rxHeightM) / distanceM;
  const primary = twoRayDeltaDb(pathDifferenceM, wavelengthM, gammaAbs, gammaPhaseRad);
  const vigantsRecommendedDeltaHM = vigantsVerticalDiversityMeters(wavelengthM, distanceM, txHeightM);

  let secondaryHeightM: number | null = null;
  let secondarySignalDeltaDb: number | null = null;
  if (diversityOffsetM !== undefined) {
    assertNonNegative('diversityOffsetM', diversityOffsetM, 'm');
    secondaryHeightM = placement === 'below' ? rxHeightM - diversityOffsetM : rxHeightM + diversityOffsetM;
    if (secondaryHeightM <= 0) {
      throw new PhysicsDomainError(
        'diversityOffsetM',
        `debe ser < rxHeightM (${rxHeightM} m) para montar la antena de diversidad por debajo; usá diversityPlacement 'above'`,
        diversityOffsetM,
      );
    }
    secondarySignalDeltaDb = twoRayDeltaDb((2 * txHeightM * secondaryHeightM) / distanceM, wavelengthM, gammaAbs, gammaPhaseRad).db;
  }

  return {
    wavelengthM,
    pathDifferenceM,
    reflectionPointFromTxM: (distanceM * txHeightM) / (txHeightM + rxHeightM),
    phaseDifferenceRad: primary.phase,
    primarySignalDeltaDb: primary.db,
    secondaryHeightM,
    secondarySignalDeltaDb,
    combinedSignalDeltaDb: secondarySignalDeltaDb === null ? primary.db : Math.max(primary.db, secondarySignalDeltaDb),
    vigantsRecommendedDeltaHM,
  };
}

export interface RadioLinkScenarioParams {
  readonly distanceKm: number;
  readonly frequencyGHz: number;
  readonly towerAHeightM: number;
  readonly towerBHeightM: number;
  readonly obstacleHeightM: number;
  /** Posición del obstáculo desde A [km] ∈ (0, d). */
  readonly obstacleDistanceKm: number;
  /** Gradiente de refractividad ΔN [N/km] (define el K del instante). */
  readonly deltaNPerKm: number;
  readonly txPowerDbm: number;
  readonly txGainDbi: number;
  readonly rxGainDbi: number;
  /** Lluvia, alimentadores, conectores, etc. [dB]. */
  readonly extraLossesDb?: number;
  /** Umbral de recepción [dBm]. */
  readonly thresholdDbm: number;
  /** Reflexión especular (agua) y diversidad vertical opcional. */
  readonly reflection?: { readonly gamma: number; readonly diversityOffsetM?: number };
}

export interface RadioLinkScenarioResult {
  readonly clearance: ClearanceResult;
  /** C₁ cumplido: haz ≥ h_obs + Z(4/3) + R₁. */
  readonly meetsC1: boolean;
  /** C₂ cumplido: haz ≥ h_obs + Z(4/5) + 0,3·R₁. */
  readonly meetsC2: boolean;
  readonly atmosphere: AtmosphereClassification;
  /** Z(K del instante) sobre el obstáculo [m] (0 en ducting). */
  readonly currentBulgeAtObstacleM: number;
  /** Haz − (h_obs + Z(K actual)) expresado en fracción de R₁ (≥ 1 ⇒ 100 % de R₁ libre). */
  readonly currentClearanceRatioR1: number;
  readonly multipath: TwoRayResult | null;
  /** Ajuste por multitrayecto aplicado al balance (rama combinada) [dB]. */
  readonly multipathAdjustmentDb: number;
  readonly budget: LinkBudgetResult;
}

/**
 * Telemetría completa de un radioenlace LOS: criterio UIT C₁/C₂, despeje con el K del instante,
 * balance de potencia y, si hay reflexión en agua, el ajuste por multitrayecto con diversidad.
 */
export function evaluateRadioLinkScenario(params: RadioLinkScenarioParams): RadioLinkScenarioResult {
  const { distanceKm, obstacleDistanceKm } = params;
  assertPositive('distanceKm', distanceKm, 'km');
  assertFinite('obstacleDistanceKm', obstacleDistanceKm);
  if (obstacleDistanceKm <= 0 || obstacleDistanceKm >= distanceKm) {
    throw new PhysicsDomainError('obstacleDistanceKm', `debe estar en (0, ${distanceKm}) km`, obstacleDistanceKm);
  }
  assertPositive('towerAHeightM', params.towerAHeightM, 'm');
  assertPositive('towerBHeightM', params.towerBHeightM, 'm');
  assertNonNegative('obstacleHeightM', params.obstacleHeightM, 'm');

  const d1Km = obstacleDistanceKm;
  const d2Km = distanceKm - obstacleDistanceKm;
  const clearance = uitClearanceEvaluation({
    d1Km,
    d2Km,
    frequencyGHz: params.frequencyGHz,
    obstacleHeightM: params.obstacleHeightM,
    towerAHeightM: params.towerAHeightM,
    towerBHeightM: params.towerBHeightM,
  });
  const beam = clearance.beamHeightAtObstacleM;
  const atmosphere = classifyAtmosphereByDeltaN(params.deltaNPerKm);
  const currentBulgeAtObstacleM = atmosphere.kFactor === null ? 0 : earthBulgeMeters(d1Km, d2Km, atmosphere.kFactor);

  const multipath = params.reflection
    ? twoRayMultipathEvaluation({
        frequencyGHz: params.frequencyGHz,
        distanceM: distanceKm * 1000,
        txHeightM: params.towerAHeightM,
        rxHeightM: params.towerBHeightM,
        reflectionCoeffGamma: params.reflection.gamma,
        diversityOffsetM: params.reflection.diversityOffsetM,
        diversityPlacement:
          params.reflection.diversityOffsetM !== undefined && params.reflection.diversityOffsetM >= params.towerBHeightM ? 'above' : 'below',
      })
    : null;
  const multipathAdjustmentDb = multipath?.combinedSignalDeltaDb ?? 0;

  const base = linkBudgetDbm({
    txPowerDbm: params.txPowerDbm,
    txGainDbi: params.txGainDbi,
    rxGainDbi: params.rxGainDbi,
    distanceKm,
    frequencyGHz: params.frequencyGHz,
    sensitivityDbm: params.thresholdDbm,
    transmissionLineLossDb: params.extraLossesDb ?? 0,
  });
  const prDbm = base.prDbm + multipathAdjustmentDb;
  const marginDb = prDbm - params.thresholdDbm;

  return {
    clearance,
    meetsC1: beam >= params.obstacleHeightM + clearance.c1M,
    meetsC2: beam >= params.obstacleHeightM + clearance.c2M,
    atmosphere,
    currentBulgeAtObstacleM,
    currentClearanceRatioR1: (beam - (params.obstacleHeightM + currentBulgeAtObstacleM)) / clearance.r1M,
    multipath,
    multipathAdjustmentDb,
    budget: { ...base, prDbm, marginDb, isFeasible: marginDb >= 0 },
  };
}
