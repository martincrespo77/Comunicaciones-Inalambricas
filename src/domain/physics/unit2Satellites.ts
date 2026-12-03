/**
 * Unidad 2 — Enlaces satelitales.
 * Funciones puras: sin React, sin DOM. Unidades indicadas por sufijo.
 */
import {
  BOLTZMANN_DBW_K_HZ,
  EARTH_RADIUS_LOOK_ANGLES_KM,
  EARTH_RADIUS_SATELLITE_KM,
  GEO_ORBIT_RADIUS_KM,
  MU_EARTH_KM3_S2,
  RAIN_TEMPERATURE_K,
  REFERENCE_TEMPERATURE_K,
  SPEED_OF_LIGHT_KM_S,
  SPEED_OF_LIGHT_M_S,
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
