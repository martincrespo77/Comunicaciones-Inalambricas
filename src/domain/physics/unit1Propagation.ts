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
