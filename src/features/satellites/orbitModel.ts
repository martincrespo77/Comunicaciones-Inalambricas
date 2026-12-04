import {
  EARTH_RADIUS_SATELLITE_KM,
  GEO_ORBIT_RADIUS_KM,
  keplerOrbitalPeriodSec,
  orbitFromAltitudes,
  satelliteRttMs,
  type EllipticOrbit,
} from '../../domain/physics';
import type { OrbitClassId } from '../../domain/models/catalog';

/** Factor de aceleración del tiempo: un día sidéreo dura ≈ 24 s en pantalla. */
export const TIME_WARP = 3600;
export const SIDEREAL_DAY_SEC = keplerOrbitalPeriodSec(GEO_ORBIT_RADIUS_KM);

export interface OrbitScenario {
  readonly orbitClass: OrbitClassId;
  readonly perigeeAltitudeKm: number;
  readonly apogeeAltitudeKm: number;
}

export interface OrbitMetrics {
  readonly orbit: EllipticOrbit;
  readonly isCircular: boolean;
  readonly rttPerigeeMs: number;
  readonly rttApogeeMs: number;
  /** Deriva respecto de la Tierra [°/día]: 0 = geoestacionario. */
  readonly driftDegPerDay: number;
}

export function computeOrbitMetrics(scenario: OrbitScenario): OrbitMetrics {
  const orbit = orbitFromAltitudes(scenario.perigeeAltitudeKm, scenario.apogeeAltitudeKm);
  const driftDegPerDay = 360 * (SIDEREAL_DAY_SEC / orbit.periodSec - 1);
  return {
    orbit,
    isCircular: scenario.apogeeAltitudeKm === scenario.perigeeAltitudeKm,
    rttPerigeeMs: satelliteRttMs(scenario.perigeeAltitudeKm),
    rttApogeeMs: satelliteRttMs(scenario.apogeeAltitudeKm),
    driftDegPerDay,
  };
}

/** Altitud de apogeo a partir de perigeo y excentricidad: rₐ = rₚ(1 + e)/(1 − e). */
export function apogeeAltitudeFromEccentricity(perigeeAltitudeKm: number, eccentricity: number): number {
  const rp = EARTH_RADIUS_SATELLITE_KM + perigeeAltitudeKm;
  return (rp * (1 + eccentricity)) / (1 - eccentricity) - EARTH_RADIUS_SATELLITE_KM;
}

export function eccentricityFromAltitudes(perigeeAltitudeKm: number, apogeeAltitudeKm: number): number {
  const rp = EARTH_RADIUS_SATELLITE_KM + perigeeAltitudeKm;
  const ra = EARTH_RADIUS_SATELLITE_KM + apogeeAltitudeKm;
  return (ra - rp) / (ra + rp);
}

export function formatDuration(seconds: number): string {
  const totalMinutes = Math.round(seconds / 60);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return h > 0 ? `${h} h ${m.toString().padStart(2, '0')} min` : `${m} min`;
}

/** Número en formato TeX con coma decimal (es-AR). */
export function texNumber(value: number, fractionDigits: number): string {
  return value
    .toLocaleString('es-AR', { minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits })
    .replace(/\./g, '\\,')
    .replace(/,(?=\d)/g, '{,}');
}
