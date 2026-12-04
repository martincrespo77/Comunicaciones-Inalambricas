/**
 * Unidad 2 — Enlaces satelitales.
 * Funciones puras: sin React, sin DOM. Unidades indicadas por sufijo.
 */
import {
  ATMOSPHERE_HEIGHT_KM,
  BOLTZMANN_DBW_K_HZ,
  EARTH_RADIUS_LOOK_ANGLES_KM,
  EARTH_RADIUS_SATELLITE_KM,
  GEO_ORBIT_RADIUS_KM,
  GROUND_NOISE_ELEVATION_LIMIT_DEG,
  GROUND_NOISE_TEMP_HIGH_ELEVATION_K,
  GROUND_NOISE_TEMP_LOW_ELEVATION_K,
  MAX_ACCEPTABLE_BER,
  MU_EARTH_KM3_S2,
  RAIN_EQUIVALENT_EARTH_RADIUS_KM,
  RAIN_TEMPERATURE_K,
  REFERENCE_TEMPERATURE_K,
  SPEED_OF_LIGHT_KM_S,
  SPEED_OF_LIGHT_M_S,
  TARGET_BER,
} from './constants';
import {
  PhysicsDomainError,
  assertFinite,
  assertInClosedRange,
  assertInHalfOpenRange,
  assertNonNegative,
  assertPositive,
} from './errors';
import { dbToLinear, degToRad, ghzToHz, radToDeg } from './units';

// ---------------------------------------------------------------- Kepler

/** T = √(4π²·a³/μ) [s], a = semieje mayor [km]. */
export function keplerOrbitalPeriodSec(semiMajorAxisKm: number): number {
  assertPositive('semiMajorAxisKm', semiMajorAxisKm, 'km');
  return Math.sqrt((4 * Math.PI ** 2 * semiMajorAxisKm ** 3) / MU_EARTH_KM3_S2);
}

/**
 * Velocidad orbital tangencial [km/s].
 * - Circular: v = √(μ/r).
 * - Elíptica (vis-viva): v = √(μ·(2/r − 1/a)).
 *
 * Nota: el apunte escribe el segundo término como 1/rₐ, pero la ecuación vis-viva
 * requiere el semieje mayor a = (rₐ + rₚ)/2; con 1/rₐ la velocidad en el apogeo
 * resultaría igual a la circular, lo que viola la 2.ª ley de Kepler.
 */
export function keplerOrbitalVelocityKmS(radiusKm: number, semiMajorAxisKm?: number): number {
  assertPositive('radiusKm', radiusKm, 'km');
  if (semiMajorAxisKm === undefined) {
    return Math.sqrt(MU_EARTH_KM3_S2 / radiusKm);
  }
  assertPositive('semiMajorAxisKm', semiMajorAxisKm, 'km');
  if (radiusKm > 2 * semiMajorAxisKm) {
    throw new PhysicsDomainError('radiusKm', `no puede superar 2·a = ${2 * semiMajorAxisKm} km en una elipse`, radiusKm);
  }
  return Math.sqrt(MU_EARTH_KM3_S2 * (2 / radiusKm - 1 / semiMajorAxisKm));
}

export interface EllipticOrbit {
  readonly perigeeRadiusKm: number;
  readonly apogeeRadiusKm: number;
  readonly semiMajorAxisKm: number;
  readonly eccentricity: number;
  readonly periodSec: number;
  readonly perigeeVelocityKmS: number;
  readonly apogeeVelocityKmS: number;
}

/** Órbita a partir de las altitudes de perigeo y apogeo sobre la superficie [km] (Rₑ = 6378 km). */
export function orbitFromAltitudes(perigeeAltitudeKm: number, apogeeAltitudeKm: number): EllipticOrbit {
  assertPositive('perigeeAltitudeKm', perigeeAltitudeKm, 'km');
  assertPositive('apogeeAltitudeKm', apogeeAltitudeKm, 'km');
  if (apogeeAltitudeKm < perigeeAltitudeKm) {
    throw new PhysicsDomainError('apogeeAltitudeKm', 'debe ser >= perigeeAltitudeKm', apogeeAltitudeKm);
  }
  const perigeeRadiusKm = EARTH_RADIUS_SATELLITE_KM + perigeeAltitudeKm;
  const apogeeRadiusKm = EARTH_RADIUS_SATELLITE_KM + apogeeAltitudeKm;
  const semiMajorAxisKm = (perigeeRadiusKm + apogeeRadiusKm) / 2;
  return {
    perigeeRadiusKm,
    apogeeRadiusKm,
    semiMajorAxisKm,
    eccentricity: (apogeeRadiusKm - perigeeRadiusKm) / (apogeeRadiusKm + perigeeRadiusKm),
    periodSec: keplerOrbitalPeriodSec(semiMajorAxisKm),
    perigeeVelocityKmS: keplerOrbitalVelocityKmS(perigeeRadiusKm, semiMajorAxisKm),
    apogeeVelocityKmS: keplerOrbitalVelocityKmS(apogeeRadiusKm, semiMajorAxisKm),
  };
}

/**
 * Retardo ida y vuelta de un doble salto estación → satélite → estación y regreso:
 * RTT = 4·h / c [ms] (satélite en el cenit, cota inferior).
 */
export function satelliteRttMs(altitudeKm: number): number {
  assertPositive('altitudeKm', altitudeKm, 'km');
  return ((4 * altitudeKm) / SPEED_OF_LIGHT_KM_S) * 1000;
}

// ---------------------------------------------------------------- Look angles

export interface LookAngles {
  /** Elevación θ [°] (negativa = satélite bajo el horizonte). */
  readonly elevationDeg: number;
  /** Azimut φ [°] medido desde el Norte en sentido horario, [0, 360). */
  readonly azimuthDeg: number;
  /** Azimut auxiliar φ′ de la fórmula de clase [°]. */
  readonly auxiliaryAzimuthDeg: number;
  /** |ΔL| = |long. satélite − long. estación| [°]. */
  readonly deltaLongitudeDeg: number;
  readonly quadrant: 'N-oeste-del-satelite' | 'N-este-del-satelite' | 'S-oeste-del-satelite' | 'S-este-del-satelite';
  readonly isVisible: boolean;
}

/** Normaliza una diferencia de longitudes a (−180, 180]. */
function normalizeLongitudeDelta(deltaDeg: number): number {
  let d = ((deltaDeg + 180) % 360 + 360) % 360 - 180;
  if (d === -180) d = 180;
  return d;
}

type Quadrant = LookAngles['quadrant'];

/** Tabla de cuadrantes del apunte: φ en función de φ′. */
const AZIMUTH_BY_QUADRANT: Readonly<Record<Quadrant, (phiPrime: number) => number>> = {
  'N-oeste-del-satelite': (p) => 180 - p,
  'N-este-del-satelite': (p) => 180 + p,
  'S-oeste-del-satelite': (p) => p,
  'S-este-del-satelite': (p) => 360 - p,
};

/**
 * Ángulos de apuntamiento a un GEO (fórmulas del apunte U2):
 *   θ = arctan{ [cos La·cos ΔL − Rₑ/h] / sen[arccos(cos La·cos ΔL)] }
 *   φ′ = arctan[ tan ΔL / sen La ]  (equivalente a sen ΔL / (sen La·cos ΔL))
 * Longitudes: Este positivo, Oeste negativo. Latitud: Norte positivo.
 */
export function geoLookAngles(stationLatDeg: number, stationLonDeg: number, satLonDeg: number): LookAngles {
  assertInClosedRange('stationLatDeg', stationLatDeg, -90, 90, '°');
  assertInClosedRange('stationLonDeg', stationLonDeg, -180, 180, '°');
  assertInClosedRange('satLonDeg', satLonDeg, -180, 180, '°');

  const signedDelta = normalizeLongitudeDelta(satLonDeg - stationLonDeg);
  const deltaL = Math.abs(signedDelta);
  const la = degToRad(Math.abs(stationLatDeg));
  const dl = degToRad(deltaL);
  const cosGamma = Math.cos(la) * Math.cos(dl);
  const ratio = EARTH_RADIUS_LOOK_ANGLES_KM / GEO_ORBIT_RADIUS_KM;
  const sinGamma = Math.sin(Math.acos(Math.max(-1, Math.min(1, cosGamma))));
  const elevationDeg = sinGamma < 1e-12 ? 90 : radToDeg(Math.atan((cosGamma - ratio) / sinGamma));

  // φ′ ∈ [0°, 90°]; con la estación en el ecuador sen La = 0 → φ′ = 90°
  const sinLa = Math.sin(la);
  const auxiliaryAzimuthDeg =
    sinLa < 1e-12 ? (deltaL < 1e-12 ? 0 : 90) : radToDeg(Math.atan(Math.abs(Math.tan(dl)) / sinLa));

  const hemisphere = stationLatDeg >= 0 ? 'N' : 'S';
  // satélite al este de la estación ⇔ estación al oeste del satélite
  const side = signedDelta >= 0 ? 'oeste' : 'este';
  const quadrant = `${hemisphere}-${side}-del-satelite` as Quadrant;
  const azimuthRaw = AZIMUTH_BY_QUADRANT[quadrant](auxiliaryAzimuthDeg);
  const azimuthDeg = ((azimuthRaw % 360) + 360) % 360;

  return {
    elevationDeg,
    azimuthDeg,
    auxiliaryAzimuthDeg,
    deltaLongitudeDeg: deltaL,
    quadrant,
    isVisible: deltaL < 90 && elevationDeg > 0,
  };
}

// ---------------------------------------------------------------- Antenas

/** G = η·(π·D·f/c)² → dBi. D [m], f [GHz], η ∈ (0, 1]. */
export function parabolicAntennaGainDbi(diameterM: number, frequencyGHz: number, efficiency: number): number {
  assertPositive('diameterM', diameterM, 'm');
  assertPositive('frequencyGHz', frequencyGHz, 'GHz');
  assertInHalfOpenRange('efficiency', efficiency, 0, 1);
  const linear = efficiency * ((Math.PI * diameterM * ghzToHz(frequencyGHz)) / SPEED_OF_LIGHT_M_S) ** 2;
  return 10 * Math.log10(linear);
}

/** D = (λ/π)·√(G/η) [m], G en dBi. */
export function parabolicDiameterFromGainMeters(gainDbi: number, wavelengthM: number, efficiency: number): number {
  assertFinite('gainDbi', gainDbi);
  assertPositive('wavelengthM', wavelengthM, 'm');
  assertInHalfOpenRange('efficiency', efficiency, 0, 1);
  return (wavelengthM / Math.PI) * Math.sqrt(dbToLinear(gainDbi) / efficiency);
}

/** Ancho de haz a −3 dB: θ = 75·λ/D [°]. */
export function beamwidth3dBDeg(wavelengthM: number, diameterM: number): number {
  assertPositive('wavelengthM', wavelengthM, 'm');
  assertPositive('diameterM', diameterM, 'm');
  return (75 * wavelengthM) / diameterM;
}

/** Pérdida por desapuntamiento L = 12·(α/θ₋₃dB)² [dB], válida para 0 ≤ α ≤ θ₋₃dB/2. */
export function mispointingLossDb(offsetDeg: number, beamwidth3dBDegValue: number): number {
  assertPositive('beamwidth3dBDeg', beamwidth3dBDegValue, '°');
  assertInClosedRange('offsetDeg', offsetDeg, 0, beamwidth3dBDegValue / 2, '° (0 ≤ α ≤ θ₋₃dB/2)');
  return 12 * (offsetDeg / beamwidth3dBDegValue) ** 2;
}

/** PIRE = P_tx + G_tx − L_alimentador [dBW]. */
export function eirpDbw(txPowerDbw: number, txGainDbi: number, feederLossDb = 0): number {
  assertFinite('txPowerDbw', txPowerDbw);
  assertFinite('txGainDbi', txGainDbi);
  assertNonNegative('feederLossDb', feederLossDb, 'dB');
  return txPowerDbw + txGainDbi - feederLossDb;
}

// ---------------------------------------------------------------- Ruido y G/T

/** T_All = T_A/L_ll + 280·(1 − 1/L_ll) + T_tierra [K]. */
export function rainyAntennaTemperatureK(antennaTempK: number, rainLossDb: number, groundTempK = 0): number {
  assertNonNegative('antennaTempK', antennaTempK, 'K');
  assertNonNegative('rainLossDb', rainLossDb, 'dB');
  assertNonNegative('groundTempK', groundTempK, 'K');
  const lRain = dbToLinear(rainLossDb);
  return antennaTempK / lRain + RAIN_TEMPERATURE_K * (1 - 1 / lRain) + groundTempK;
}

export interface SystemNoiseParams {
  /** T_A: temperatura de ruido de la antena [K]. */
  readonly antennaTempK: number;
  /** L: pérdida entre antena y LNA (guías, conectores) [dB]. */
  readonly lineLossDb: number;
  /** F del LNA [dB]. Excluyente con `receiverNoiseTempK`. */
  readonly receiverNoiseFigureDb?: number;
  /** T_e del LNA [K]. Excluyente con `receiverNoiseFigureDb`. */
  readonly receiverNoiseTempK?: number;
  /** Si se indica, T_A se reemplaza por T_All (antena con lluvia). */
  readonly rain?: { readonly rainLossDb: number; readonly groundTempK?: number };
}

/**
 * Temperatura equivalente de ruido del sistema referida a la entrada del LNA (apunte U2):
 * T_s = T_A/L + 290·(1 − 1/L) + T_e, con T_e = 290·(F − 1).
 */
export function systemNoiseTemperatureK(params: SystemNoiseParams): number {
  assertNonNegative('antennaTempK', params.antennaTempK, 'K');
  assertNonNegative('lineLossDb', params.lineLossDb, 'dB');
  const hasF = params.receiverNoiseFigureDb !== undefined;
  const hasTe = params.receiverNoiseTempK !== undefined;
  if (hasF === hasTe) {
    throw new PhysicsDomainError(
      'receiverNoiseFigureDb/receiverNoiseTempK',
      'debe indicarse exactamente uno de los dos',
      `${String(params.receiverNoiseFigureDb)}/${String(params.receiverNoiseTempK)}`,
    );
  }
  let teK: number;
  if (params.receiverNoiseFigureDb !== undefined) {
    assertNonNegative('receiverNoiseFigureDb', params.receiverNoiseFigureDb, 'dB');
    teK = REFERENCE_TEMPERATURE_K * (dbToLinear(params.receiverNoiseFigureDb) - 1);
  } else {
    teK = params.receiverNoiseTempK as number;
    assertNonNegative('receiverNoiseTempK', teK, 'K');
  }
  const antennaK = params.rain
    ? rainyAntennaTemperatureK(params.antennaTempK, params.rain.rainLossDb, params.rain.groundTempK ?? 0)
    : params.antennaTempK;
  const l = dbToLinear(params.lineLossDb);
  return antennaK / l + REFERENCE_TEMPERATURE_K * (1 - 1 / l) + teK;
}

/** (G/T) = G_max − L_desapuntamiento − L_conectores − 10·log T_s [dB/K]. */
export function figureOfMeritGOverT(
  rxGainDbi: number,
  mispointingLossDbValue: number,
  connectorLossDb: number,
  systemTempK: number,
): number {
  assertFinite('rxGainDbi', rxGainDbi);
  assertNonNegative('mispointingLossDb', mispointingLossDbValue, 'dB');
  assertNonNegative('connectorLossDb', connectorLossDb, 'dB');
  assertPositive('systemTempK', systemTempK, 'K');
  return rxGainDbi - mispointingLossDbValue - connectorLossDb - 10 * Math.log10(systemTempK);
}

/** C/N₀ = PIRE − L_total + G/T − k [dB-Hz], k = −228,6 dBW/K/Hz. */
export function carrierToNoiseDensityDbHz(eirpDbwValue: number, totalPathLossDb: number, gOverTDbK: number): number {
  assertFinite('eirpDbw', eirpDbwValue);
  assertPositive('totalPathLossDb', totalPathLossDb, 'dB');
  assertFinite('gOverTDbK', gOverTDbK);
  return eirpDbwValue - totalPathLossDb + gOverTDbK - BOLTZMANN_DBW_K_HZ;
}

/** (C/N₀)_T⁻¹ = (C/N₀)_up⁻¹ + (C/N₀)_down⁻¹ [+ (C/N₀)_IM⁻¹] en lineal → dB-Hz. */
export function compositeCNoDbHz(uplinkDbHz: number, downlinkDbHz: number, intermodDbHz?: number): number {
  assertFinite('uplinkDbHz', uplinkDbHz);
  assertFinite('downlinkDbHz', downlinkDbHz);
  const terms = [uplinkDbHz, downlinkDbHz];
  if (intermodDbHz !== undefined) {
    assertFinite('intermodDbHz', intermodDbHz);
    terms.push(intermodDbHz);
  }
  const inverseSum = terms.reduce((acc, db) => acc + 1 / dbToLinear(db), 0);
  return -10 * Math.log10(inverseSum);
}

// ---------------------------------------------------------------- Banda de RF digital

export interface DigitalBandwidthParams {
  /** Tasa de información [bps]. */
  readonly infoRateBps: number;
  /** Tasa del código FEC ∈ (0, 1] (p. ej. 3/4). */
  readonly fecRate: number;
  /** Orden de modulación M (potencia de 2: 2, 4, 8, 16...). */
  readonly modulationOrder: number;
  /** Factor de roll-off α ∈ [0, 1]. */
  readonly rollOff: number;
}

export interface DigitalBandwidthResult {
  readonly bitRateBps: number;
  readonly bitsPerSymbol: number;
  readonly symbolRateBaud: number;
  readonly bandwidthHz: number;
}

/** R_b = R_info/FEC; R_s = R_b/log₂M; B_w = R_s·(1 + α). */
export function digitalRfBandwidth(params: DigitalBandwidthParams): DigitalBandwidthResult {
  assertPositive('infoRateBps', params.infoRateBps, 'bps');
  assertInHalfOpenRange('fecRate', params.fecRate, 0, 1);
  const bitsPerSymbol = Math.log2(params.modulationOrder);
  if (!Number.isInteger(params.modulationOrder) || params.modulationOrder < 2 || !Number.isInteger(bitsPerSymbol)) {
    throw new PhysicsDomainError('modulationOrder', 'debe ser una potencia de 2 >= 2', params.modulationOrder);
  }
  assertInClosedRange('rollOff', params.rollOff, 0, 1);
  const bitRateBps = params.infoRateBps / params.fecRate;
  const symbolRateBaud = bitRateBps / bitsPerSymbol;
  return { bitRateBps, bitsPerSymbol, symbolRateBaud, bandwidthHz: symbolRateBaud * (1 + params.rollOff) };
}

// ---------------------------------------------------------------- Posición orbital y cobertura

/**
 * Resuelve la ecuación de Kepler M = E − e·sen E (Newton-Raphson) y devuelve la
 * anomalía excéntrica E [rad]. e ∈ [0, 1).
 */
export function solveKeplerEquation(meanAnomalyRad: number, eccentricity: number): number {
  assertFinite('meanAnomalyRad', meanAnomalyRad);
  assertFinite('eccentricity', eccentricity);
  if (eccentricity < 0 || eccentricity >= 1) {
    throw new PhysicsDomainError('eccentricity', 'debe estar en [0, 1) para una órbita cerrada', eccentricity);
  }
  const m = ((meanAnomalyRad % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  let e = eccentricity < 0.8 ? m : Math.PI;
  for (let i = 0; i < 50; i += 1) {
    const delta = (e - eccentricity * Math.sin(e) - m) / (1 - eccentricity * Math.cos(e));
    e -= delta;
    if (Math.abs(delta) < 1e-12) break;
  }
  return e;
}

export interface OrbitalPosition {
  /** Coordenadas en el plano orbital con la Tierra en el foco (perigeo sobre +x) [km]. */
  readonly xKm: number;
  readonly yKm: number;
  readonly radiusKm: number;
  readonly trueAnomalyRad: number;
  readonly speedKmS: number;
}

/** Posición en la elipse para una anomalía media dada (Tierra en el foco). */
export function orbitalPositionAtMeanAnomaly(
  semiMajorAxisKm: number,
  eccentricity: number,
  meanAnomalyRad: number,
): OrbitalPosition {
  assertPositive('semiMajorAxisKm', semiMajorAxisKm, 'km');
  const eAnomaly = solveKeplerEquation(meanAnomalyRad, eccentricity);
  const xKm = semiMajorAxisKm * (Math.cos(eAnomaly) - eccentricity);
  const yKm = semiMajorAxisKm * Math.sqrt(1 - eccentricity ** 2) * Math.sin(eAnomaly);
  const radiusKm = Math.hypot(xKm, yKm);
  return {
    xKm,
    yKm,
    radiusKm,
    trueAnomalyRad: Math.atan2(yKm, xKm),
    speedKmS: keplerOrbitalVelocityKmS(radiusKm, semiMajorAxisKm),
  };
}

/**
 * Latitud máxima desde la que un GEO se ve con elevación ≥ minElevationDeg
 * (estación en el mismo meridiano que el satélite, caso más favorable) [°].
 */
export function geoMaxVisibleLatitudeDeg(minElevationDeg = 0): number {
  assertInClosedRange('minElevationDeg', minElevationDeg, 0, 89, '°');
  let lo = 0;
  let hi = 90;
  for (let i = 0; i < 60; i += 1) {
    const mid = (lo + hi) / 2;
    if (geoLookAngles(mid, 0, 0).elevationDeg >= minElevationDeg) lo = mid;
    else hi = mid;
  }
  return lo;
}

// ---------------------------------------------------------------- Geometría del trayecto oblicuo

/**
 * Distancia estación–GEO a partir de la elevación (triángulo Tierra–estación–satélite):
 * d = √(r² − Rₑ²·cos²θ) − Rₑ·sen θ [km], con r = 42 164 km y Rₑ = 6378 km.
 */
export function geoSlantRangeKm(elevationDeg: number): number {
  assertInClosedRange('elevationDeg', elevationDeg, 0, 90, '°');
  const t = degToRad(elevationDeg);
  const re = EARTH_RADIUS_LOOK_ANGLES_KM;
  return Math.sqrt(GEO_ORBIT_RADIUS_KM ** 2 - (re * Math.cos(t)) ** 2) - re * Math.sin(t);
}

/** Valida una elevación de trayecto oblicuo: θ ∈ (0°, 90°]. */
function assertSlantElevation(elevationDeg: number): void {
  assertFinite('elevationDeg', elevationDeg);
  if (elevationDeg <= 0 || elevationDeg > 90) {
    throw new PhysicsDomainError('elevationDeg', 'debe estar en (0, 90] ° (satélite sobre el horizonte)', elevationDeg);
  }
}

/** Trayecto atmosférico oblicuo dₐ = 10 km / sen θ [km] (apunte U2 balance 1, pág. 8). */
export function atmosphericGasPathKm(elevationDeg: number): number {
  assertSlantElevation(elevationDeg);
  return ATMOSPHERE_HEIGHT_KM / Math.sin(degToRad(elevationDeg));
}

// ---------------------------------------------------------------- Lluvia (CCIR Rep. 564-4)

export interface RainCoefficients {
  /** Coeficiente a de γ = a·R^b. */
  readonly a: number;
  /** Exponente b de γ = a·R^b. */
  readonly b: number;
}

/**
 * Coeficientes del apunte U2 (balance 1, pág. 7):
 *   a = 4,21·10⁻⁵·f^2,42 (f ≤ 54 GHz) | 4,09·10⁻²·f^0,699 (f > 54 GHz)
 *   b = 1,41·f^−0,0779 (f ≤ 25 GHz)   | 2,63·f^−0,272 (f > 25 GHz)
 * El apunte los da para 2,9 ≤ f ≤ 54 GHz (a) y 8,5 ≤ f ≤ 25 GHz (b); por debajo de 2,9 GHz
 * (bandas L/S) se extrapolan las mismas leyes: a·R^b da valores muy bajos (~0,00x–0,0x dB/km),
 * coherentes con que la lluvia es despreciable en esas bandas.
 */
export function rainCoefficients(frequencyGHz: number): RainCoefficients {
  assertPositive('frequencyGHz', frequencyGHz, 'GHz');
  const a = frequencyGHz <= 54 ? 4.21e-5 * frequencyGHz ** 2.42 : 4.09e-2 * frequencyGHz ** 0.699;
  const b = frequencyGHz <= 25 ? 1.41 * frequencyGHz ** -0.0779 : 2.63 * frequencyGHz ** -0.272;
  return { a, b };
}

/** Atenuación específica por lluvia γ = a·R₀,₀₁^b [dB/km]. */
export function rainSpecificAttenuationDbPerKm(frequencyGHz: number, rainRate001MmH: number): number {
  assertNonNegative('rainRate001MmH', rainRate001MmH, 'mm/h');
  const { a, b } = rainCoefficients(frequencyGHz);
  return rainRate001MmH === 0 ? 0 : a * rainRate001MmH ** b;
}

/** Altura de la lluvia h_r [km] según la latitud (Norte o Sur): CCIR 564-4. */
export function rainHeightKm(latitudeDeg: number): number {
  assertInClosedRange('latitudeDeg', latitudeDeg, -90, 90, '°');
  const l = Math.abs(latitudeDeg);
  return l <= 36 ? 3 + 0.028 * l : 4 - 0.075 * (l - 36);
}

export interface SlantPathRainParams {
  readonly latitudeDeg: number;
  /** h₀: altitud de la estación sobre el nivel del mar [km]. */
  readonly stationAltitudeKm: number;
  readonly elevationDeg: number;
  readonly frequencyGHz: number;
  /** R₀,₀₁: intensidad de lluvia excedida el 0,01 % del año [mm/h]. */
  readonly rainRate001MmH: number;
}

export interface SlantPathRainResult {
  readonly hrKm: number;
  /** Longitud física d del trayecto oblicuo bajo la lluvia [km]. */
  readonly slantPathKm: number;
  /** Factor reductor r₀,₀₁ (adimensional, ∈ (0, 1]). */
  readonly reductionFactor: number;
  readonly specificAttenuationDbPerKm: number;
  /** L_ll,0,01 = γ·d·r₀,₀₁ [dB] (disponibilidad 99,99 %). */
  readonly rainLossDb: number;
}

/**
 * Atenuación por lluvia en trayecto oblicuo, modelo CCIR Rep. 564-4 del apunte U2 (balance 1, págs. 5–7):
 *   d = (h_r − h₀)/sen θ (θ ≥ 10°)
 *   d = 2·(h_r − h₀) / [√(sen²θ + 2·(h_r − h₀)/Rₑ) + sen θ] (θ < 10°, Rₑ = 8500 km)
 *   r₀,₀₁ = 1 / [1 + (d / (35·e^(−0,015·R₀,₀₁)))·cos θ]
 *   L = γ·d·r₀,₀₁ con γ = a·R₀,₀₁^b.
 * Si la estación está por encima de la lluvia (h_r ≤ h₀), d = 0 y L = 0.
 */
export function slantPathRainAttenuationDb(params: SlantPathRainParams): SlantPathRainResult {
  const { latitudeDeg, stationAltitudeKm, elevationDeg, frequencyGHz, rainRate001MmH } = params;
  assertInClosedRange('latitudeDeg', latitudeDeg, -90, 90, '°');
  assertNonNegative('stationAltitudeKm', stationAltitudeKm, 'km');
  assertSlantElevation(elevationDeg);
  assertPositive('frequencyGHz', frequencyGHz, 'GHz');
  assertNonNegative('rainRate001MmH', rainRate001MmH, 'mm/h');

  const hrKm = rainHeightKm(latitudeDeg);
  const specificAttenuationDbPerKm = rainSpecificAttenuationDbPerKm(frequencyGHz, rainRate001MmH);
  const deltaH = hrKm - stationAltitudeKm;
  if (deltaH <= 0) {
    return { hrKm, slantPathKm: 0, reductionFactor: 1, specificAttenuationDbPerKm, rainLossDb: 0 };
  }
  const t = degToRad(elevationDeg);
  const sinT = Math.sin(t);
  const slantPathKm =
    elevationDeg >= 10
      ? deltaH / sinT
      : (2 * deltaH) / (Math.sqrt(sinT ** 2 + (2 * deltaH) / RAIN_EQUIVALENT_EARTH_RADIUS_KM) + sinT);
  const reductionFactor = 1 / (1 + (slantPathKm / (35 * Math.exp(-0.015 * rainRate001MmH))) * Math.cos(t));
  return {
    hrKm,
    slantPathKm,
    reductionFactor,
    specificAttenuationDbPerKm,
    rainLossDb: specificAttenuationDbPerKm * slantPathKm * reductionFactor,
  };
}

// ---------------------------------------------------------------- Temperatura de antena vs elevación

export interface AntennaNoiseTemperature {
  /** Cielo + lóbulos (curva CCIR Rep. 868) [K]. */
  readonly skyAndLobesTempK: number;
  /** Suelo: 50 K si 0° < θ < 10°, 10 K si 10° ≤ θ ≤ 90° [K]. */
  readonly groundTempK: number;
  /** T_A en cielo despejado = cielo/lóbulos + suelo [K]. */
  readonly totalClearSkyTempK: number;
}

/** Temperatura de cielo cenital mínima (antena muy grande) [K]. */
const SKY_FLOOR_K = 15;
/** Aporte de lóbulos laterales para antenas chicas (lóbulos anchos) [K]. */
const SIDELOBE_EXCESS_K = 36;
/** Exceso de ruido atmosférico/terrestre a 1° de elevación [K]. */
const HORIZON_EXCESS_K = 200;
/** Constante de caída del exceso de horizonte con la elevación [°]. */
const HORIZON_DECAY_DEG = 5.75;
/** Diámetro de referencia de la ley de lóbulos [m]. */
const SIDELOBE_REFERENCE_DIAMETER_M = 1.5;

/**
 * Temperatura de ruido de una antena de estación terrena en función de la elevación, ajustada a la
 * forma de la curva CCIR Rep. 868 (apunte U2 balance 1, pág. 12) y a la regla del suelo de pág. 11.
 * Modelo didáctico suave y monótono:
 *   w = 1 / (1 + D/1,5 m)  (lóbulos más anchos ⇒ más captación)
 *   T_cielo = 15 + 36·w + 200·e^(−(θ − 1°)/5,75°)
 * ⇒ ≈ 120–250 K cerca del horizonte (1°–5°) y ≈ 20–45 K para θ ≥ 30° según D.
 */
export function antennaNoiseTempFromElevationK(elevationDeg: number, diameterM: number): AntennaNoiseTemperature {
  assertSlantElevation(elevationDeg);
  assertPositive('diameterM', diameterM, 'm');
  const w = 1 / (1 + diameterM / SIDELOBE_REFERENCE_DIAMETER_M);
  const skyAndLobesTempK = SKY_FLOOR_K + SIDELOBE_EXCESS_K * w + HORIZON_EXCESS_K * Math.exp(-(elevationDeg - 1) / HORIZON_DECAY_DEG);
  const groundTempK =
    elevationDeg < GROUND_NOISE_ELEVATION_LIMIT_DEG ? GROUND_NOISE_TEMP_LOW_ELEVATION_K : GROUND_NOISE_TEMP_HIGH_ELEVATION_K;
  return { skyAndLobesTempK, groundTempK, totalClearSkyTempK: skyAndLobesTempK + groundTempK };
}

// ---------------------------------------------------------------- Desglose de ruido y estación terrena

export interface SystemNoiseBreakdown {
  /** T_A/L: ruido de la antena atenuado por la guía [K]. */
  readonly antennaContributionK: number;
  /** 290·(1 − 1/L): ruido propio del atenuador (guía/conectores) [K]. */
  readonly lineContributionK: number;
  /** T_e = 290·(F − 1): ruido del LNA [K]. */
  readonly receiverContributionK: number;
  readonly systemTempK: number;
}

/** Desglose de T_s = T_A/L + 290·(1 − 1/L) + T_e en sus tres contribuciones [K]. */
export function systemNoiseBreakdownK(antennaTempK: number, lineLossDb: number, receiverNoiseFigureDb: number): SystemNoiseBreakdown {
  assertNonNegative('antennaTempK', antennaTempK, 'K');
  assertNonNegative('lineLossDb', lineLossDb, 'dB');
  assertNonNegative('receiverNoiseFigureDb', receiverNoiseFigureDb, 'dB');
  const l = dbToLinear(lineLossDb);
  const antennaContributionK = antennaTempK / l;
  const lineContributionK = REFERENCE_TEMPERATURE_K * (1 - 1 / l);
  const receiverContributionK = REFERENCE_TEMPERATURE_K * (dbToLinear(receiverNoiseFigureDb) - 1);
  return {
    antennaContributionK,
    lineContributionK,
    receiverContributionK,
    systemTempK: antennaContributionK + lineContributionK + receiverContributionK,
  };
}

export interface EarthStationReceiveParams {
  readonly diameterM: number;
  readonly frequencyGHz: number;
  /** Eficiencia de apertura η ∈ (0, 1]. */
  readonly efficiency: number;
  readonly elevationDeg: number;
  /** α: desapuntamiento, 0 ≤ α ≤ θ₋₃dB/2 [°]. */
  readonly mispointingDeg: number;
  /** Pérdida antena–LNA (guía/conectores) [dB]. */
  readonly lineLossDb: number;
  readonly lnaNoiseFigureDb: number;
  /** Atenuación por lluvia en el trayecto [dB] (0 = cielo despejado). */
  readonly rainLossDb: number;
}

export interface EarthStationReceivePerformance {
  readonly gainDbi: number;
  readonly wavelengthM: number;
  readonly beamwidth3dBDeg: number;
  readonly mispointingLossDb: number;
  readonly clearSky: AntennaNoiseTemperature;
  /** T_A (despejado) o T_All (con lluvia) que entra a la guía [K]. */
  readonly antennaTempK: number;
  readonly noise: SystemNoiseBreakdown;
  /** G/T = G − L_α − 10·log T_s [dB/K]. */
  readonly gOverTDbK: number;
}

/**
 * Cadena de recepción completa de una estación terrena (apunte U2 balance 1):
 * G(η, D, f), θ₋₃dB = 75·λ/D, L_α = 12·(α/θ₋₃dB)², T_A(θ, D) con suelo, T_All con lluvia
 * (T_A/L_ll + 280·(1 − 1/L_ll) + T_suelo), T_s y G/T.
 */
export function earthStationReceivePerformance(params: EarthStationReceiveParams): EarthStationReceivePerformance {
  assertPositive('frequencyGHz', params.frequencyGHz, 'GHz');
  const gainDbi = parabolicAntennaGainDbi(params.diameterM, params.frequencyGHz, params.efficiency);
  const wavelengthM = SPEED_OF_LIGHT_M_S / ghzToHz(params.frequencyGHz);
  const bw = beamwidth3dBDeg(wavelengthM, params.diameterM);
  const lAlpha = mispointingLossDb(params.mispointingDeg, bw);
  const clearSky = antennaNoiseTempFromElevationK(params.elevationDeg, params.diameterM);
  assertNonNegative('rainLossDb', params.rainLossDb, 'dB');
  const antennaTempK =
    params.rainLossDb > 0
      ? rainyAntennaTemperatureK(clearSky.skyAndLobesTempK, params.rainLossDb, clearSky.groundTempK)
      : clearSky.totalClearSkyTempK;
  const noise = systemNoiseBreakdownK(antennaTempK, params.lineLossDb, params.lnaNoiseFigureDb);
  return {
    gainDbi,
    wavelengthM,
    beamwidth3dBDeg: bw,
    mispointingLossDb: lAlpha,
    clearSky,
    antennaTempK,
    noise,
    gOverTDbK: figureOfMeritGOverT(gainDbi, lAlpha, 0, noise.systemTempK),
  };
}

// ---------------------------------------------------------------- C/N y Eb/N0

export interface CarrierToNoiseParams {
  readonly cNoTotalDbHz: number;
  readonly bandwidthHz: number;
  /** f_b: tasa binaria total (incluye la redundancia FEC) [bps]. */
  readonly bitRateBps: number;
}

export interface CarrierToNoiseResult {
  /** C/N = C/N₀ − 10·log B [dB]. */
  readonly cnDb: number;
  /** Eb/N₀ = C/N₀ − 10·log f_b [dB]. */
  readonly ebNoDb: number;
  /** f_b / B [(bit/s)/Hz]. */
  readonly spectralEfficiencyBpsHz: number;
}

/** C/N y Eb/N₀ a partir de C/N₀ total (apunte U2 balance 2, pág. 5): C/N = Eb/N₀ + 10·log(f_b/B). */
export function carrierToNoiseAndEbNo(params: CarrierToNoiseParams): CarrierToNoiseResult {
  assertFinite('cNoTotalDbHz', params.cNoTotalDbHz);
  assertPositive('bandwidthHz', params.bandwidthHz, 'Hz');
  assertPositive('bitRateBps', params.bitRateBps, 'bps');
  return {
    cnDb: params.cNoTotalDbHz - 10 * Math.log10(params.bandwidthHz),
    ebNoDb: params.cNoTotalDbHz - 10 * Math.log10(params.bitRateBps),
    spectralEfficiencyBpsHz: params.bitRateBps / params.bandwidthHz,
  };
}

// ---------------------------------------------------------------- HPA: back-off e intermodulación

export type AccessMode = 'tdma' | 'fdma';
export type HpaOperatingRegime = 'single-carrier-linear' | 'saturated-intermod' | 'balanced-backoff' | 'power-starved';

export interface HpaBackoffParams {
  /** PIRE con el HPA en saturación [dBW]. */
  readonly saturatedEirpDbw: number;
  /** OBO: back-off de salida respecto de saturación [dB], 0–20 dB. */
  readonly outputBackoffDb: number;
  readonly accessMode: AccessMode;
  /** Portadoras simultáneas en el HPA (entero ≥ 1). */
  readonly carrierCount: number;
  /**
   * (C/N₀)_IM por portadora con 2 portadoras en saturación (curva del fabricante) [dB-Hz].
   * Por defecto `HPA_INTERMOD_REFERENCE_DBHZ`.
   */
  readonly intermodReferenceDbHz?: number;
}

export interface HpaBackoffResult {
  /** PIRE total a la salida: PIRE_sat − OBO [dBW]. */
  readonly effectiveEirpDbw: number;
  /** PIRE por portadora: en FDMA la potencia se reparte (−10·log n) [dBW]. */
  readonly eirpPerCarrierDbw: number;
  /** (C/N₀)_IM por portadora [dB-Hz]; `undefined` si no hay intermodulación multiportadora. */
  readonly cNoIntermodDbHz: number | undefined;
  /** Nivel del producto de 3.er orden (2f₁ − f₂) relativo a la portadora [dBc]; −∞ sin IM. */
  readonly imProductRelativeDb: number;
  readonly operatingRegime: HpaOperatingRegime;
}

/** (C/N₀)_IM de referencia: 2 portadoras con el HPA saturado [dB-Hz]. */
export const HPA_INTERMOD_REFERENCE_DBHZ = 80;
/** C/IM₃ de referencia (2 portadoras, saturación) [dB]. */
export const HPA_C_TO_IM3_REFERENCE_DB = 12;
/** Mejora de (C/N₀)_IM por dB de OBO en la zona útil (productos de 3.er orden) [dB/dB]. */
export const HPA_INTERMOD_SLOPE_DB_PER_DB = 2.25;
/** Por debajo de este OBO la compresión agrega productos extra (rodilla de saturación) [dB]. */
export const HPA_SATURATION_KNEE_DB = 2;
/** Penalidad extra por dB de OBO por debajo de la rodilla [dB/dB]. */
const HPA_KNEE_PENALTY_DB_PER_DB = 2;
/** Límites de los regímenes FDMA multiportadora [dB de OBO] (apunte: OBO típico de 3 a 10 dB). */
export const HPA_BALANCED_BACKOFF_RANGE_DB = { min: 3, max: 10 } as const;

const HPA_REGIME_BY_ZONE: Readonly<Record<'below' | 'inside' | 'above', HpaOperatingRegime>> = {
  below: 'saturated-intermod',
  inside: 'balanced-backoff',
  above: 'power-starved',
};

/**
 * Compromiso back-off ↔ intermodulación del HPA (apunte U2 balance 2, págs. 2–4).
 * - TDMA (un burst por vez) o FDMA con una sola portadora: sin intermodulación multiportadora.
 * - FDMA con n ≥ 2 portadoras: (C/N₀)_IM = ref + 2,25·OBO − 10·log(n/2) − 2·max(0, 2 − OBO).
 *   Más portadoras ⇒ más productos de 3.er orden (2f₁ − f₂, 2f₂ − f₁); cada dB de OBO mejora la
 *   linealidad ~2,25 dB a costa de 1 dB de PIRE útil.
 */
export function hpaBackoffEvaluation(params: HpaBackoffParams): HpaBackoffResult {
  const { saturatedEirpDbw, outputBackoffDb, accessMode, carrierCount } = params;
  assertFinite('saturatedEirpDbw', saturatedEirpDbw);
  assertInClosedRange('outputBackoffDb', outputBackoffDb, 0, 20, 'dB');
  if (accessMode !== 'tdma' && accessMode !== 'fdma') {
    throw new PhysicsDomainError('accessMode', "debe ser 'tdma' o 'fdma'", accessMode);
  }
  if (!Number.isInteger(carrierCount) || carrierCount < 1) {
    throw new PhysicsDomainError('carrierCount', 'debe ser un entero >= 1', carrierCount);
  }
  const reference = params.intermodReferenceDbHz ?? HPA_INTERMOD_REFERENCE_DBHZ;
  assertFinite('intermodReferenceDbHz', reference);

  const effectiveEirpDbw = saturatedEirpDbw - outputBackoffDb;
  const multicarrier = accessMode === 'fdma' && carrierCount >= 2;
  if (!multicarrier) {
    return {
      effectiveEirpDbw,
      eirpPerCarrierDbw: effectiveEirpDbw,
      cNoIntermodDbHz: undefined,
      imProductRelativeDb: Number.NEGATIVE_INFINITY,
      operatingRegime: 'single-carrier-linear',
    };
  }
  const crowdingDb = 10 * Math.log10(carrierCount / 2);
  const kneeDb = HPA_KNEE_PENALTY_DB_PER_DB * Math.max(0, HPA_SATURATION_KNEE_DB - outputBackoffDb);
  const improvementDb = HPA_INTERMOD_SLOPE_DB_PER_DB * outputBackoffDb - crowdingDb - kneeDb;
  const zone =
    outputBackoffDb < HPA_BALANCED_BACKOFF_RANGE_DB.min ? 'below' : outputBackoffDb <= HPA_BALANCED_BACKOFF_RANGE_DB.max ? 'inside' : 'above';
  return {
    effectiveEirpDbw,
    eirpPerCarrierDbw: effectiveEirpDbw - 10 * Math.log10(carrierCount),
    cNoIntermodDbHz: reference + improvementDb,
    imProductRelativeDb: -(HPA_C_TO_IM3_REFERENCE_DB + improvementDb),
    operatingRegime: HPA_REGIME_BY_ZONE[zone],
  };
}

// ---------------------------------------------------------------- Balance de enlace completo

export interface UplinkParams {
  /** PIRE de la estación terrena por portadora [dBW]. */
  readonly eirpDbw: number;
  readonly mispointingLossDb: number;
  readonly freeSpaceLossDb: number;
  readonly rainLossDb: number;
  readonly gasLossDb: number;
  /** G/T del satélite [dB/K]. */
  readonly satelliteGOverTDbK: number;
}

export interface DownlinkParams {
  /** PIRE del satélite por portadora [dBW]. */
  readonly satelliteEirpDbw: number;
  readonly freeSpaceLossDb: number;
  readonly rainLossDb: number;
  readonly gasLossDb: number;
  /** G/T de la estación receptora (ya degradado por lluvia si corresponde) [dB/K]. */
  readonly earthStationGOverTDbK: number;
}

export interface SatelliteLinkResult {
  readonly cNoUpDbHz: number;
  readonly cNoDownDbHz: number;
  readonly cNoIntermodDbHz: number | undefined;
  readonly cNoTotalDbHz: number;
}

/**
 * Balance up/down del apunte U2 (balance 2, págs. 1–4):
 * (C/N₀) = PIRE − L_prop + G/T + 228,6 y 1/(C/N₀)_T = 1/(C/N₀)_S + 1/(C/N₀)_B [+ 1/(C/N₀)_IM].
 */
export function evaluateSatelliteLink(uplink: UplinkParams, downlink: DownlinkParams, cNoIntermodDbHz?: number): SatelliteLinkResult {
  assertNonNegative('uplink.mispointingLossDb', uplink.mispointingLossDb, 'dB');
  assertNonNegative('uplink.rainLossDb', uplink.rainLossDb, 'dB');
  assertNonNegative('uplink.gasLossDb', uplink.gasLossDb, 'dB');
  assertNonNegative('downlink.rainLossDb', downlink.rainLossDb, 'dB');
  assertNonNegative('downlink.gasLossDb', downlink.gasLossDb, 'dB');
  const cNoUpDbHz = carrierToNoiseDensityDbHz(
    uplink.eirpDbw,
    uplink.freeSpaceLossDb + uplink.mispointingLossDb + uplink.rainLossDb + uplink.gasLossDb,
    uplink.satelliteGOverTDbK,
  );
  const cNoDownDbHz = carrierToNoiseDensityDbHz(
    downlink.satelliteEirpDbw,
    downlink.freeSpaceLossDb + downlink.rainLossDb + downlink.gasLossDb,
    downlink.earthStationGOverTDbK,
  );
  return {
    cNoUpDbHz,
    cNoDownDbHz,
    cNoIntermodDbHz,
    cNoTotalDbHz: compositeCNoDbHz(cNoUpDbHz, cNoDownDbHz, cNoIntermodDbHz),
  };
}

// ---------------------------------------------------------------- ModCod y ACM (Telepuerto 602)

export interface Modcod {
  readonly id: string;
  readonly label: string;
  /** Orden de modulación M. */
  readonly modulationOrder: number;
  readonly modulation: 'BPSK' | 'QPSK' | '8PSK' | '16APSK' | '16QAM';
  readonly fecRate: number;
  readonly fecLabel: string;
  /** Eb/N₀ requerida para BER = 10⁻⁷ [dB]. */
  readonly requiredEbNoDb: number;
}

function modcod(
  id: string,
  modulation: Modcod['modulation'],
  modulationOrder: number,
  fecNum: number,
  fecDen: number,
  requiredEbNoDb: number,
): Modcod {
  return {
    id,
    label: `${modulation} ${fecNum}/${fecDen}`,
    modulation,
    modulationOrder,
    fecRate: fecNum / fecDen,
    fecLabel: `${fecNum}/${fecDen}`,
    requiredEbNoDb,
  };
}

/**
 * ModCods ACM del Telepuerto del Batallón 602 (plataforma iDirect DVB-S2, informe págs. 4–6),
 * ordenados de mayor a menor eficiencia espectral.
 */
export const ACM_MODCOD_TABLE: readonly Modcod[] = [
  modcod('16apsk-7-8', '16APSK', 16, 7, 8, 13.5),
  modcod('8psk-5-6', '8PSK', 8, 5, 6, 12.0),
  modcod('qpsk-3-4', 'QPSK', 4, 3, 4, 8.5),
  modcod('qpsk-2-3', 'QPSK', 4, 2, 3, 7.5),
  modcod('qpsk-1-2', 'QPSK', 4, 1, 2, 6.0),
  modcod('bpsk-1-2', 'BPSK', 2, 1, 2, 4.5),
];

/**
 * ModCods de configuración manual (FDMA) usados en los parciales que no integran la tabla ACM.
 * Su Eb/N₀ requerida se interpola en la escala de la tabla ACM según su eficiencia
 * (valor didáctico de referencia).
 */
export const PARCIAL_MODCODS: readonly Modcod[] = [
  modcod('16qam-3-4', '16QAM', 16, 3, 4, 12.8),
  modcod('8psk-3-4', '8PSK', 8, 3, 4, 11.0),
];

/** Todos los ModCods seleccionables a mano (tabla ACM + parciales), por eficiencia descendente. */
export const MANUAL_MODCOD_TABLE: readonly Modcod[] = [...ACM_MODCOD_TABLE, ...PARCIAL_MODCODS].sort(
  (a, b) => modcodSpectralEfficiency(b) - modcodSpectralEfficiency(a),
);

/** Eficiencia de información por símbolo: log₂M·FEC [bit/símbolo]. */
export function modcodSpectralEfficiency(m: Modcod): number {
  return Math.log2(m.modulationOrder) * m.fecRate;
}

export function findModcod(modcodId: string): Modcod {
  const found = ACM_MODCOD_TABLE.find((m) => m.id === modcodId) ?? PARCIAL_MODCODS.find((m) => m.id === modcodId);
  if (!found) throw new PhysicsDomainError('modcodId', 'debe ser un ModCod conocido', modcodId);
  return found;
}

/** Pendiente de la "cascada" del modelo BER [décadas por dB de margen]. */
export const BER_WATERFALL_DECADES_PER_DB = 2.5;
const BER_FLOOR = 1e-12;
const BER_CEIL = 0.5;

/**
 * BER estimada con FEC LDPC+BCH en función del margen de Eb/N₀ (curva en cascada):
 * log₁₀ BER = −7 − 2,5·margen, acotada a [10⁻¹², 0,5]. Vale 10⁻⁷ con margen 0 y supera
 * 10⁻³ con margen < −1,6 dB.
 */
export function estimatedBerFromMargin(marginDb: number): number {
  assertFinite('marginDb', marginDb);
  const ber = 10 ** (Math.log10(TARGET_BER) - BER_WATERFALL_DECADES_PER_DB * marginDb);
  return Math.min(BER_CEIL, Math.max(BER_FLOOR, ber));
}

export type ModcodLinkStatus = 'optimal' | 'degraded' | 'down';

export interface ModcodLinkEvaluation {
  readonly modcod: Modcod;
  readonly ebNoDb: number;
  readonly marginDb: number;
  readonly estimatedBer: number;
  /** BER ≤ 10⁻⁷ (objetivo iDirect). */
  readonly linkHealthy: boolean;
  /** optimal: BER ≤ 10⁻⁷ · degraded: BER ≤ 10⁻³ · down: BER > 10⁻³. */
  readonly status: ModcodLinkStatus;
}

export function evaluateModcodLink({ modcodId, ebNoDb }: { modcodId: string; ebNoDb: number }): ModcodLinkEvaluation {
  const m = findModcod(modcodId);
  assertFinite('ebNoDb', ebNoDb);
  const marginDb = ebNoDb - m.requiredEbNoDb;
  const estimatedBer = estimatedBerFromMargin(marginDb);
  const linkHealthy = estimatedBer <= TARGET_BER;
  const status: ModcodLinkStatus = linkHealthy ? 'optimal' : estimatedBer <= MAX_ACCEPTABLE_BER ? 'degraded' : 'down';
  return { modcod: m, ebNoDb, marginDb, estimatedBer, linkHealthy, status };
}

/**
 * Selección ACM para una Eb/N₀ medida: ModCod de mayor eficiencia con margen ≥ 0;
 * si ninguno alcanza, el más robusto (BPSK 1/2).
 */
export function selectOptimalAcmModcod(ebNoDb: number): Modcod {
  assertFinite('ebNoDb', ebNoDb);
  return ACM_MODCOD_TABLE.find((m) => ebNoDb - m.requiredEbNoDb >= 0) ?? (ACM_MODCOD_TABLE.at(-1) as Modcod);
}

export interface AcmAdaptationResult extends ModcodLinkEvaluation {
  /** f_b = R_s·log₂M (tasa binaria total con FEC) [bps]. */
  readonly bitRateBps: number;
  /** Tasa útil: R_s·log₂M·FEC [bps]. */
  readonly infoRateBps: number;
}

/**
 * ACM de iDirect a tasa de símbolos fija (el slot/ancho de banda asignado no cambia):
 * para cada ModCod, Eb/N₀ = C/N₀ − 10·log(R_s·log₂M); se elige el de mayor eficiencia con
 * margen ≥ 0 o, si ninguno alcanza, BPSK 1/2. La tasa útil cae con la robustez.
 */
export function acmLinkAdaptation({ cNoTotalDbHz, symbolRateBaud }: { cNoTotalDbHz: number; symbolRateBaud: number }): AcmAdaptationResult {
  assertFinite('cNoTotalDbHz', cNoTotalDbHz);
  assertPositive('symbolRateBaud', symbolRateBaud, 'baud');
  const candidates = ACM_MODCOD_TABLE.map((m) => {
    const bitRateBps = symbolRateBaud * Math.log2(m.modulationOrder);
    const evaluation = evaluateModcodLink({ modcodId: m.id, ebNoDb: cNoTotalDbHz - 10 * Math.log10(bitRateBps) });
    return { ...evaluation, bitRateBps, infoRateBps: bitRateBps * m.fecRate };
  });
  return candidates.find((c) => c.marginDb >= 0) ?? (candidates.at(-1) as AcmAdaptationResult);
}
