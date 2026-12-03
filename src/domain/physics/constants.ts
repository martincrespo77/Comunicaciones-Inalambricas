/**
 * Constantes de cátedra (Sistemas de Comunicaciones Inalámbricas, FIE).
 * Se usan los valores de los apuntes, no los CODATA, para que los resultados
 * coincidan con las resoluciones de los parciales.
 */

/** Velocidad de la luz usada en los apuntes [m/s]. */
export const SPEED_OF_LIGHT_M_S = 3e8;
/** Velocidad de la luz [km/s]. */
export const SPEED_OF_LIGHT_KM_S = 3e5;

/** Constante gravitacional geocéntrica μ [km³/s²] (apunte U2: 3,986·10⁵). */
export const MU_EARTH_KM3_S2 = 3.986e5;
/** Radio terrestre a₀ para radioenlaces (abultamiento Z(K)) [km]. */
export const EARTH_RADIUS_KM = 6370;
/**
 * Radio terrestre de la geometría satelital del apunte U2 [km]: fórmulas de
 * elevación/azimut y conversión altitud ↔ radio orbital (35 786 + 6378 = 42 164 km).
 */
export const EARTH_RADIUS_SATELLITE_KM = 6378;
/** Alias explícito para las fórmulas de look angles. */
export const EARTH_RADIUS_LOOK_ANGLES_KM = EARTH_RADIUS_SATELLITE_KM;
/** Radio de la órbita geoestacionaria medido desde el centro de la Tierra [km]. */
export const GEO_ORBIT_RADIUS_KM = 42164;
/** Altitud GEO sobre la superficie (42164 − 6378) [km]. */
export const GEO_ALTITUDE_KM = GEO_ORBIT_RADIUS_KM - EARTH_RADIUS_LOOK_ANGLES_KM;

/** Constante de Boltzmann en dB: 10·log10(1,38·10⁻²³) [dBW/K/Hz]. */
export const BOLTZMANN_DBW_K_HZ = -228.6;
/** Temperatura de referencia T₀ [K]. */
export const REFERENCE_TEMPERATURE_K = 290;
/** Temperatura física media de la lluvia [K]. */
export const RAIN_TEMPERATURE_K = 280;

/** Constante de espacio libre con d [km] y f [GHz]. */
export const FSPL_CONSTANT_KM_GHZ_DB = 92.45;
/** Factor del horizonte radioeléctrico con K = 4/3 (alturas en m, resultado en km). */
export const RADIO_HORIZON_FACTOR = 4.12;

export const MINUTES_PER_YEAR = 365 * 24 * 60;

/** Radio terrestre equivalente del modelo CCIR 564-4 para trayectos oblicuos con θ < 10° [km]. */
export const RAIN_EQUIVALENT_EARTH_RADIUS_KM = 8500;
/** Altura de la atmósfera que afecta al enlace satelital (apunte U2, pág. 8) [km]. */
export const ATMOSPHERE_HEIGHT_KM = 10;
/** Temperatura de ruido del suelo captada por la antena (apunte U2, pág. 11) [K]. */
export const GROUND_NOISE_TEMP_LOW_ELEVATION_K = 50;
export const GROUND_NOISE_TEMP_HIGH_ELEVATION_K = 10;
/** Elevación a partir de la cual el suelo aporta 10 K en lugar de 50 K [°]. */
export const GROUND_NOISE_ELEVATION_LIMIT_DEG = 10;
/** BER objetivo del enlace DVB-S2/iDirect (informe Telepuerto 602). */
export const TARGET_BER = 1e-7;
/** Peor BER aceptable para recibir una señal digital (apunte U2 balance 2, pág. 6). */
export const MAX_ACCEPTABLE_BER = 1e-3;
