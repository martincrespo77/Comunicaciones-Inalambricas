import { assertFinite, assertPositive } from './errors';

/** Convierte decibeles (relación de potencia) a valor lineal. */
export function dbToLinear(db: number): number {
  assertFinite('db', db);
  return 10 ** (db / 10);
}

/** Convierte un valor lineal (> 0) de potencia a dB. */
export function linearToDb(linear: number): number {
  assertPositive('linear', linear);
  return 10 * Math.log10(linear);
}

/** dBm → dBW (resta 30 dB). */
export function dbmToDbw(dbm: number): number {
  assertFinite('dbm', dbm);
  return dbm - 30;
}

/** dBW → dBm (suma 30 dB). */
export function dbwToDbm(dbw: number): number {
  assertFinite('dbw', dbw);
  return dbw + 30;
}

/** Potencia en watts → dBW. */
export function wattsToDbw(watts: number): number {
  assertPositive('watts', watts, 'W');
  return 10 * Math.log10(watts);
}

export function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function radToDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

export function ghzToHz(ghz: number): number {
  return ghz * 1e9;
}

export function mhzToHz(mhz: number): number {
  return mhz * 1e6;
}
