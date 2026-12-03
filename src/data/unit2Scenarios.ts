/**
 * Escenarios, presets y misiones de los laboratorios de la Unidad 2 (satélites).
 * Solo mapean el estado del laboratorio a parámetros: toda la física vive en `domain/physics`.
 */
import {
  atmosphericGasPathKm,
  acmLinkAdaptation,
  beamwidth3dBDeg,
  carrierToNoiseAndEbNo,
  carrierToNoiseDensityDbHz,
  digitalRfBandwidth,
  earthStationReceivePerformance,
  eirpDbw,
  evaluateModcodLink,
  evaluateSatelliteLink,
  figureOfMeritGOverT,
  findModcod,
  freeSpacePathLossDb,
  geoLookAngles,
  geoSlantRangeKm,
  hpaBackoffEvaluation,
  mispointingLossDb,
  parabolicAntennaGainDbi,
  rainSpecificAttenuationDbPerKm,
  slantPathRainAttenuationDb,
  systemNoiseTemperatureK,
  wattsToDbw,
  wavelengthMeters,
  type CarrierToNoiseResult,
  type EarthStationReceivePerformance,
  type HpaBackoffResult,
  type LookAngles,
  type Modcod,
  type ModcodLinkEvaluation,
  type SatelliteLinkResult,
  type SlantPathRainResult,
} from '../domain/physics';
import { LAB_MISSION_POINTS, type Mission } from './missions';

const U2_BALANCE_1_DOC = 'Sistemas de comunicaciones Inalambricas/unidad 2/2. Enlaces satelitales balance de potencias 1.pdf';
const U2_BALANCE_2_DOC = 'Sistemas de comunicaciones Inalambricas/unidad 2/3. Enlaces satelitales balance de potencias 2.pdf';
const U2_NOCIONES_DOC = 'Sistemas de comunicaciones Inalambricas/unidad 2/1. Enlaces satelitales nociones iniciales.pdf';
const TELEPUERTO_DOC = 'Informe_Telepuerto_Batallon602.pdf';
const PARCIALES_DOC = 'parciales Inalambricas (Parcial 2017 Ej. 5 / 2022 Ej. 4)';

/** Longitudes orbitales GEO (Este +, Oeste −) [°]. */
export const ARSAT1_LONGITUDE_DEG = -71.8;
export const ARSAT2_LONGITUDE_DEG = -81;

/** Campo de Mayo (Batallón de Comunicaciones 602). */
export const CAMPO_DE_MAYO = { latitudeDeg: -34.53, longitudeDeg: -58.65, altitudeKm: 0.03 } as const;

// ─── Laboratorio U2-A: Apuntamiento y G/T ───────────────────────────────────

export type AntennaKind = 'prime-focus' | 'offset' | 'gregorian';

export interface AntennaType {
  readonly id: AntennaKind;
  readonly label: string;
  /** Eficiencia de apertura η. */
  readonly efficiency: number;
}

export const ANTENNA_TYPES: readonly AntennaType[] = [
  { id: 'prime-focus', label: 'Prime Focus (η = 0,55)', efficiency: 0.55 },
  { id: 'offset', label: 'Offset (η = 0,85)', efficiency: 0.85 },
  { id: 'gregorian', label: 'Gregoriana (η = 0,75)', efficiency: 0.75 },
];

export function findAntennaType(id: AntennaKind): AntennaType {
  const t = ANTENNA_TYPES.find((a) => a.id === id);
  if (!t) throw new Error(`Tipo de antena desconocido: ${id}`);
  return t;
}

/** Frecuencias seleccionables del Lab U2-A (C, Ku descendente, Ku ascendente, Ka) [GHz]. */
export const LOOK_ANGLES_FREQUENCIES_GHZ = [4, 12, 14, 20] as const;
export const KU_BAND_FREQUENCIES_GHZ: readonly number[] = [12, 14];

export type LookAnglesPresetId =
  | 'campo-mayo-arsat1'
  | 'campo-mayo-arsat2'
  | 'ushuaia-arsat1'
  | 'marambio-arsat1'
  | 'polar-79s'
  | 'parcial-2017-gt';

export interface LookAnglesLabState {
  readonly presetId: LookAnglesPresetId;
  readonly stationLatDeg: number;
  readonly stationLonDeg: number;
  readonly satLonDeg: number;
  readonly antennaKind: AntennaKind;
  readonly diameterM: number;
  readonly frequencyGHz: number;
  /** α: desapuntamiento [°], acotado a θ₋₃dB/2. */
  readonly mispointingDeg: number;
  /** L: pérdida de guía antena–LNA [dB]. */
  readonly lineLossDb: number;
  /** F del LNA [dB]. */
  readonly lnaNoiseFigureDb: number;
  /** R₀,₀₁ [mm/h]. */
  readonly rainRateMmH: number;
}

export interface LookAnglesPreset extends Omit<LookAnglesLabState, 'presetId'> {
  readonly id: LookAnglesPresetId;
  readonly label: string;
  readonly description: string;
  readonly satelliteLabel: string;
  /** h₀: altitud de la estación [km]. */
  readonly stationAltitudeKm: number;
  readonly sourceDoc: string;
}

export const LOOK_ANGLES_PRESETS: readonly LookAnglesPreset[] = [
  {
    id: 'campo-mayo-arsat1',
    label: 'Campo de Mayo (602) → ARSAT-1',
    description: 'Telepuerto del Batallón 602 apuntando a ARSAT-1 (71,8° O) con antena Offset de 2,4 m en Ku.',
    satelliteLabel: 'ARSAT-1 (71,8° O)',
    stationLatDeg: CAMPO_DE_MAYO.latitudeDeg,
    stationLonDeg: CAMPO_DE_MAYO.longitudeDeg,
    stationAltitudeKm: CAMPO_DE_MAYO.altitudeKm,
    satLonDeg: ARSAT1_LONGITUDE_DEG,
    antennaKind: 'offset',
    diameterM: 2.4,
    frequencyGHz: 12,
    mispointingDeg: 0,
    lineLossDb: 0.5,
    lnaNoiseFigureDb: 1,
    rainRateMmH: 0,
    sourceDoc: TELEPUERTO_DOC,
  },
  {
    id: 'campo-mayo-arsat2',
    label: 'Campo de Mayo (602) → ARSAT-2',
    description: 'Enlace múltiple/redundante hacia ARSAT-2 (81° O) con la Gregoriana de 3,8 m: satélite más al oeste ⇒ más azimut.',
    satelliteLabel: 'ARSAT-2 (81° O)',
    stationLatDeg: CAMPO_DE_MAYO.latitudeDeg,
    stationLonDeg: CAMPO_DE_MAYO.longitudeDeg,
    stationAltitudeKm: CAMPO_DE_MAYO.altitudeKm,
    satLonDeg: ARSAT2_LONGITUDE_DEG,
    antennaKind: 'gregorian',
    diameterM: 3.8,
    frequencyGHz: 12,
    mispointingDeg: 0,
    lineLossDb: 0.5,
    lnaNoiseFigureDb: 1,
    rainRateMmH: 0,
    sourceDoc: TELEPUERTO_DOC,
  },
  {
    id: 'ushuaia-arsat1',
    label: 'Ushuaia → ARSAT-1',
    description: 'Estación austral: elevación más baja, trayecto atmosférico y de lluvia más largos que en Buenos Aires.',
    satelliteLabel: 'ARSAT-1 (71,8° O)',
    stationLatDeg: -54.8,
    stationLonDeg: -68.3,
    stationAltitudeKm: 0.02,
    satLonDeg: ARSAT1_LONGITUDE_DEG,
    antennaKind: 'offset',
    diameterM: 1.8,
    frequencyGHz: 12,
    mispointingDeg: 0,
    lineLossDb: 1,
    lnaNoiseFigureDb: 1.5,
    rainRateMmH: 30,
    sourceDoc: U2_BALANCE_1_DOC,
  },
  {
    id: 'marambio-arsat1',
    label: 'Base Marambio (Antártida) → ARSAT-1',
    description: 'Elevación baja (≈ 16°): cielo más ruidoso, trayecto oblicuo de lluvia largo y una antena chica Prime Focus con guía larga.',
    satelliteLabel: 'ARSAT-1 (71,8° O)',
    stationLatDeg: -64.24,
    stationLonDeg: -56.62,
    stationAltitudeKm: 0.2,
    satLonDeg: ARSAT1_LONGITUDE_DEG,
    antennaKind: 'prime-focus',
    diameterM: 1.2,
    frequencyGHz: 12,
    mispointingDeg: 0,
    lineLossDb: 1.5,
    lnaNoiseFigureDb: 2.5,
    rainRateMmH: 40,
    sourceDoc: U2_BALANCE_1_DOC,
  },
  {
    id: 'polar-79s',
    label: 'Meseta antártica 79° S, 20° O → ARSAT-1',
    description: 'Latitud polar extrema con ΔL ≈ 52°: el GEO queda bajo el horizonte (θ < 0°), cobertura polar nula.',
    satelliteLabel: 'ARSAT-1 (71,8° O)',
    stationLatDeg: -79,
    stationLonDeg: -20,
    stationAltitudeKm: 2.8,
    satLonDeg: ARSAT1_LONGITUDE_DEG,
    antennaKind: 'offset',
    diameterM: 2.4,
    frequencyGHz: 12,
    mispointingDeg: 0,
    lineLossDb: 0.5,
    lnaNoiseFigureDb: 1,
    rainRateMmH: 0,
    sourceDoc: U2_NOCIONES_DOC,
  },
  {
    id: 'parcial-2017-gt',
    label: 'Caso Parcial 2017 Ej. 5 / 2022 Ej. 4',
    description: 'Guía de 1 dB y LNA de F = 3 dB como en el parcial (14 GHz). La tarjeta de referencia reproduce T_s ≈ 578,6 K, G/T ≈ 8,9 dB/K (cátedra: 8,87 con 10·log T_s ≈ 27,6) y C/N₀ ≈ 103,5 dB-Hz.',
    satelliteLabel: 'ARSAT-1 (71,8° O)',
    stationLatDeg: CAMPO_DE_MAYO.latitudeDeg,
    stationLonDeg: CAMPO_DE_MAYO.longitudeDeg,
    stationAltitudeKm: CAMPO_DE_MAYO.altitudeKm,
    satLonDeg: ARSAT1_LONGITUDE_DEG,
    antennaKind: 'prime-focus',
    diameterM: 1.8,
    frequencyGHz: 14,
    mispointingDeg: 0,
    lineLossDb: 1,
    lnaNoiseFigureDb: 3,
    rainRateMmH: 0,
    sourceDoc: PARCIALES_DOC,
  },
];

export function findLookAnglesPreset(id: LookAnglesPresetId): LookAnglesPreset {
  const p = LOOK_ANGLES_PRESETS.find((x) => x.id === id);
  if (!p) throw new Error(`Preset de apuntamiento desconocido: ${id}`);
  return p;
}

export function initialLookAnglesState(presetId: LookAnglesPresetId = 'campo-mayo-arsat1'): LookAnglesLabState {
  const p = findLookAnglesPreset(presetId);
  return {
    presetId,
    stationLatDeg: p.stationLatDeg,
    stationLonDeg: p.stationLonDeg,
    satLonDeg: p.satLonDeg,
    antennaKind: p.antennaKind,
    diameterM: p.diameterM,
    frequencyGHz: p.frequencyGHz,
    mispointingDeg: p.mispointingDeg,
    lineLossDb: p.lineLossDb,
    lnaNoiseFigureDb: p.lnaNoiseFigureDb,
    rainRateMmH: p.rainRateMmH,
  };
}

/** θ₋₃dB/2 de la antena de la estación: tope del desapuntamiento α [°]. */
export function maxMispointingDeg(diameterM: number, frequencyGHz: number): number {
  return beamwidth3dBDeg(wavelengthMeters(frequencyGHz * 1e9), diameterM) / 2;
}

/** Devuelve el estado con α acotado a θ₋₃dB/2 (al cambiar D o f el haz se angosta). */
export function clampLookAnglesMispointing(state: LookAnglesLabState): LookAnglesLabState {
  const max = maxMispointingDeg(state.diameterM, state.frequencyGHz);
  return state.mispointingDeg > max ? { ...state, mispointingDeg: max } : state;
}

export interface NoiseShares {
  /** Porcentajes de T_s: T_A/L, guía (290·(1 − 1/L)) y LNA (T_e). */
  readonly antennaPct: number;
  readonly linePct: number;
  readonly receiverPct: number;
}

export interface LookAnglesEvaluation {
  readonly preset: LookAnglesPreset;
  readonly look: LookAngles;
  readonly efficiency: number;
  readonly gainDbi: number;
  readonly beamwidth3dBDeg: number;
  readonly maxMispointingDeg: number;
  /** Datos del trayecto y la recepción: `null` si el satélite está bajo el horizonte. */
  readonly slantRangeKm: number | null;
  readonly gasPathKm: number | null;
  readonly rain: SlantPathRainResult | null;
  readonly receive: EarthStationReceivePerformance | null;
  readonly noiseShares: NoiseShares | null;
}

export function evaluateLookAnglesState(state: LookAnglesLabState): LookAnglesEvaluation {
  const preset = findLookAnglesPreset(state.presetId);
  const look = geoLookAngles(state.stationLatDeg, state.stationLonDeg, state.satLonDeg);
  const efficiency = findAntennaType(state.antennaKind).efficiency;
  const gainDbi = parabolicAntennaGainDbi(state.diameterM, state.frequencyGHz, efficiency);
  const maxAlpha = maxMispointingDeg(state.diameterM, state.frequencyGHz);
  const base = { preset, look, efficiency, gainDbi, beamwidth3dBDeg: 2 * maxAlpha, maxMispointingDeg: maxAlpha };
  if (!look.isVisible) {
    return { ...base, slantRangeKm: null, gasPathKm: null, rain: null, receive: null, noiseShares: null };
  }
  const rain = slantPathRainAttenuationDb({
    latitudeDeg: state.stationLatDeg,
    stationAltitudeKm: preset.stationAltitudeKm,
    elevationDeg: look.elevationDeg,
    frequencyGHz: state.frequencyGHz,
    rainRate001MmH: state.rainRateMmH,
  });
  const receive = earthStationReceivePerformance({
    diameterM: state.diameterM,
    frequencyGHz: state.frequencyGHz,
    efficiency,
    elevationDeg: look.elevationDeg,
    mispointingDeg: Math.min(state.mispointingDeg, maxAlpha),
    lineLossDb: state.lineLossDb,
    lnaNoiseFigureDb: state.lnaNoiseFigureDb,
    rainLossDb: rain.rainLossDb,
  });
  const ts = receive.noise.systemTempK;
  return {
    ...base,
    slantRangeKm: geoSlantRangeKm(look.elevationDeg),
    gasPathKm: atmosphericGasPathKm(look.elevationDeg),
    rain,
    receive,
    noiseShares: {
      antennaPct: (100 * receive.noise.antennaContributionK) / ts,
      linePct: (100 * receive.noise.lineContributionK) / ts,
      receiverPct: (100 * receive.noise.receiverContributionK) / ts,
    },
  };
}

export interface ParcialGtReference {
  readonly systemTempK: number;
  readonly gOverTDbK: number;
  readonly eirpDbw: number;
  readonly pathLossDb: number;
  readonly cNoDbHz: number;
}

/**
 * Parcial 2017 Ej. 5 / 2022 Ej. 4 (resolución de cátedra): HPA 100 W, G_TX = 53 dBi, L = 0,5 dB,
 * 36 000 km a 14 GHz; satélite con G = 38 dBi, T_A = 290 K, L = 1 dB, F = 3 dB, desapuntamiento 1 dB
 * y conectores 0,5 dB.
 */
export function parcial2017GtReference(): ParcialGtReference {
  const systemTempK = systemNoiseTemperatureK({ antennaTempK: 290, lineLossDb: 1, receiverNoiseFigureDb: 3 });
  const gOverTDbK = figureOfMeritGOverT(38, 1, 0.5, systemTempK);
  const eirp = eirpDbw(wattsToDbw(100), 53, 0.5);
  const pathLossDb = freeSpacePathLossDb(36_000, 14);
  return { systemTempK, gOverTDbK, eirpDbw: eirp, pathLossDb, cNoDbHz: carrierToNoiseDensityDbHz(eirp, pathLossDb, gOverTDbK) };
}

// ─── Laboratorio U2-B: Telepuerto Batallón 602 ──────────────────────────────

/** Parámetros fijos del enlace outbound Telepuerto 602 → ARSAT-1 → VSAT (banda Ku). */
export const TELEPUERTO_LINK = {
  hub: { diameterM: 3.8, efficiency: 0.75, uplinkGHz: 14, feederLossDb: 0.5 },
  /** ARSAT-1: G/T del transpondedor Ku y PIRE de saturación hacia la huella. */
  satellite: { longitudeDeg: ARSAT1_LONGITUDE_DEG, gOverTDbK: 2, saturatedEirpDbw: 50, downlinkGHz: 12 },
  /** VSAT de referencia del telepuerto (Offset 1,2 m con LNB). */
  vsat: { diameterM: 1.2, efficiency: 0.85, lineLossDb: 0.3, lnaNoiseFigureDb: 0.8 },
  /** Índices de atenuación por gases Iatg (gráfica del apunte U2) [dB/km]. */
  gasDbPerKm: { uplink: 0.02, downlink: 0.015 },
  /** Intensidad de referencia para escalar la lluvia de 14 GHz a 12 GHz con γ(f) [mm/h]. */
  rainScalingRateMmH: 50,
} as const;

export type TelepuertoAccessMode = 'tdma-acm' | 'fdma-manual';

export const ACCESS_MODES: readonly { readonly id: TelepuertoAccessMode; readonly label: string }[] = [
  { id: 'tdma-acm', label: 'TDMA iDirect (ACM)' },
  { id: 'fdma-manual', label: 'FDMA (manual)' },
];

export type TelepuertoPresetId = 'tp-normal' | 'tp-storm' | 'tp-fdma-saturation' | 'tp-mispointing' | 'dvb-2022' | 'dvb-2025';

export interface TelepuertoLabState {
  readonly presetId: TelepuertoPresetId;
  readonly accessMode: TelepuertoAccessMode;
  /** Potencia de saturación del HPA [dBW]. */
  readonly hpaPowerDbw: number;
  /** OBO [dB]. */
  readonly outputBackoffDb: number;
  /** α de la antena del hub [°]. */
  readonly mispointingDeg: number;
  /** Atenuación por lluvia sobre Campo de Mayo en el ascendente de 14 GHz [dB]. */
  readonly rainFadeDb: number;
  /** Portadoras FDMA en el HPA (en TDMA se transmite un burst por vez). */
  readonly carrierCount: number;
  /** ModCod configurado: dimensiona la portadora (R_s) y se usa tal cual en FDMA. */
  readonly manualModcodId: string;
  /** R_info de la portadora [Mbps]. */
  readonly infoRateMbps: number;
  /** Roll-off de Nyquist α. */
  readonly rollOff: number;
}

export interface TelepuertoPreset extends Omit<TelepuertoLabState, 'presetId'> {
  readonly id: TelepuertoPresetId;
  readonly label: string;
  readonly description: string;
  readonly sourceDoc: string;
}

const TP_BASE = {
  accessMode: 'tdma-acm',
  hpaPowerDbw: 20,
  outputBackoffDb: 1,
  mispointingDeg: 0,
  rainFadeDb: 0,
  carrierCount: 1,
  manualModcodId: '8psk-5-6',
  infoRateMbps: 70,
  rollOff: 0.2,
} as const satisfies Omit<TelepuertoLabState, 'presetId'>;

export const TELEPUERTO_PRESETS: readonly TelepuertoPreset[] = [
  {
    ...TP_BASE,
    id: 'tp-normal',
    label: 'Operación normal ARSAT-1 (TDMA iDirect)',
    description: 'Gregoriana de 3,8 m, HPA de 100 W y outbound de 28 Mbaud (33,6 MHz): cielo despejado, ACM en 8PSK 5/6 con BER < 10⁻⁷.',
    sourceDoc: TELEPUERTO_DOC,
  },
  {
    ...TP_BASE,
    id: 'tp-storm',
    label: 'Tormenta banda Ku sobre Campo de Mayo',
    accessMode: 'fdma-manual',
    rainFadeDb: 7,
    description: 'Celda de lluvia intensa: +7 dB en el ascendente de 14 GHz (y su equivalente a 12 GHz en el descendente). En FDMA el operador no adaptó el ModCod.',
    sourceDoc: TELEPUERTO_DOC,
  },
  {
    ...TP_BASE,
    id: 'tp-fdma-saturation',
    label: 'Saturación HPA en FDMA multiportadora',
    accessMode: 'fdma-manual',
    carrierCount: 8,
    outputBackoffDb: 1,
    manualModcodId: 'qpsk-3-4',
    infoRateMbps: 4,
    description: '8 portadoras de guarniciones por el mismo HPA con OBO = 1 dB: los productos 2f₁ − f₂ hunden (C/N₀)_IM.',
    sourceDoc: U2_BALANCE_2_DOC,
  },
  {
    ...TP_BASE,
    id: 'tp-mispointing',
    label: 'Desapuntamiento controlado (demostración 602)',
    mispointingDeg: 0.15,
    description: 'Como en la visita: se desapunta la antena del hub hacia el borde del lóbulo θ₋₃dB y ACM baja de ModCod para sostener la BER.',
    sourceDoc: TELEPUERTO_DOC,
  },
  {
    ...TP_BASE,
    id: 'dvb-2022',
    label: 'Portadora DVB — Parcial 2022 (16QAM 3/4, α = 0,35)',
    accessMode: 'fdma-manual',
    outputBackoffDb: 3,
    manualModcodId: '16qam-3-4',
    infoRateMbps: 6,
    rollOff: 0.35,
    description: '6 Mbps, 16QAM, FEC 3/4 y roll-off 0,35 ⇒ R_b = 8 Mbps, R_s = 2 Mbaud y B_w = 2,7 MHz.',
    sourceDoc: 'Parcial 2022 Ej. 3',
  },
  {
    ...TP_BASE,
    id: 'dvb-2025',
    label: 'Portadora DVB — Parcial 2025 (8PSK 3/4, α = 0,20)',
    accessMode: 'fdma-manual',
    outputBackoffDb: 3,
    manualModcodId: '8psk-3-4',
    infoRateMbps: 6,
    rollOff: 0.2,
    description: '6 Mbps, 8PSK, FEC 3/4 y roll-off 0,20 ⇒ R_b = 8 Mbps, R_s = 2,67 Mbaud y B_w = 3,2 MHz.',
    sourceDoc: 'Parcial 2025 Ej. 3',
  },
];

export function findTelepuertoPreset(id: TelepuertoPresetId): TelepuertoPreset {
  const p = TELEPUERTO_PRESETS.find((x) => x.id === id);
  if (!p) throw new Error(`Preset de telepuerto desconocido: ${id}`);
  return p;
}

export function initialTelepuertoState(presetId: TelepuertoPresetId = 'tp-normal'): TelepuertoLabState {
  const p = findTelepuertoPreset(presetId);
  return {
    presetId,
    accessMode: p.accessMode,
    hpaPowerDbw: p.hpaPowerDbw,
    outputBackoffDb: p.outputBackoffDb,
    mispointingDeg: p.mispointingDeg,
    rainFadeDb: p.rainFadeDb,
    carrierCount: p.carrierCount,
    manualModcodId: p.manualModcodId,
    infoRateMbps: p.infoRateMbps,
    rollOff: p.rollOff,
  };
}

/** Elevación del hub de Campo de Mayo hacia ARSAT-1 (fija por geometría) [°]. */
export function telepuertoElevationDeg(): number {
  return geoLookAngles(CAMPO_DE_MAYO.latitudeDeg, CAMPO_DE_MAYO.longitudeDeg, TELEPUERTO_LINK.satellite.longitudeDeg).elevationDeg;
}

/** θ₋₃dB/2 de la antena del hub a 14 GHz: tope de α [°]. */
export function telepuertoMaxMispointingDeg(): number {
  return maxMispointingDeg(TELEPUERTO_LINK.hub.diameterM, TELEPUERTO_LINK.hub.uplinkGHz);
}

export interface TelepuertoCarrier {
  readonly modcod: Modcod;
  /** f_b con FEC [bps]. */
  readonly bitRateBps: number;
  readonly symbolRateBaud: number;
  readonly bandwidthHz: number;
  /** Tasa útil entregada [bps] (en ACM cae con la robustez del ModCod). */
  readonly throughputBps: number;
}

export interface TelepuertoEvaluation {
  readonly preset: TelepuertoPreset;
  readonly acmActive: boolean;
  readonly elevationDeg: number;
  readonly slantRangeKm: number;
  readonly hubGainDbi: number;
  readonly hubBeamwidthDeg: number;
  readonly mispointingLossDb: number;
  readonly saturatedEirpDbw: number;
  readonly effectiveCarrierCount: number;
  readonly hpa: HpaBackoffResult;
  readonly rainUpDb: number;
  readonly rainDownDb: number;
  readonly vsat: EarthStationReceivePerformance;
  readonly link: SatelliteLinkResult;
  readonly carrier: TelepuertoCarrier;
  readonly cn: CarrierToNoiseResult;
  readonly modcodLink: ModcodLinkEvaluation;
}

/**
 * Balance outbound Telepuerto 602 → ARSAT-1 → VSAT:
 * - HPA: PIRE_sat = P + G_hub − L_feeder; back-off e IM según `hpaBackoffEvaluation`.
 * - Lluvia: el valor del slider es la atenuación en 14 GHz; el descendente de 12 GHz recibe la
 *   misma celda escalada por γ(12)/γ(14) y además eleva T_All de la VSAT.
 * - FDMA: portadora R_info/(FEC·log₂M) con el ModCod manual; PIRE (HPA y satélite) repartida entre n.
 * - TDMA iDirect ACM: R_s fija (la dimensionada con el ModCod configurado) y ModCod adaptativo.
 */
export function evaluateTelepuertoState(state: TelepuertoLabState): TelepuertoEvaluation {
  const preset = findTelepuertoPreset(state.presetId);
  const { hub, satellite, vsat: vsatCfg, gasDbPerKm, rainScalingRateMmH } = TELEPUERTO_LINK;
  const acmActive = state.accessMode === 'tdma-acm';
  const effectiveCarrierCount = acmActive ? 1 : state.carrierCount;

  const elevationDeg = telepuertoElevationDeg();
  const slantRangeKm = geoSlantRangeKm(elevationDeg);
  const gasPathKm = atmosphericGasPathKm(elevationDeg);
  const hubGainDbi = parabolicAntennaGainDbi(hub.diameterM, hub.uplinkGHz, hub.efficiency);
  const hubBeamwidthDeg = beamwidth3dBDeg(wavelengthMeters(hub.uplinkGHz * 1e9), hub.diameterM);
  const alpha = Math.min(state.mispointingDeg, hubBeamwidthDeg / 2);
  const lAlpha = mispointingLossDb(alpha, hubBeamwidthDeg);
  const saturatedEirpDbw = eirpDbw(state.hpaPowerDbw, hubGainDbi, hub.feederLossDb);
  const hpa = hpaBackoffEvaluation({
    saturatedEirpDbw,
    outputBackoffDb: state.outputBackoffDb,
    accessMode: acmActive ? 'tdma' : 'fdma',
    carrierCount: effectiveCarrierCount,
  });

  const rainUpDb = state.rainFadeDb;
  const rainDownDb =
    rainUpDb *
    (rainSpecificAttenuationDbPerKm(satellite.downlinkGHz, rainScalingRateMmH) / rainSpecificAttenuationDbPerKm(hub.uplinkGHz, rainScalingRateMmH));
  const vsat = earthStationReceivePerformance({
    diameterM: vsatCfg.diameterM,
    frequencyGHz: satellite.downlinkGHz,
    efficiency: vsatCfg.efficiency,
    elevationDeg,
    mispointingDeg: 0,
    lineLossDb: vsatCfg.lineLossDb,
    lnaNoiseFigureDb: vsatCfg.lnaNoiseFigureDb,
    rainLossDb: rainDownDb,
  });
  const link = evaluateSatelliteLink(
    {
      eirpDbw: hpa.eirpPerCarrierDbw,
      mispointingLossDb: lAlpha,
      freeSpaceLossDb: freeSpacePathLossDb(slantRangeKm, hub.uplinkGHz),
      rainLossDb: rainUpDb,
      gasLossDb: gasDbPerKm.uplink * gasPathKm,
      satelliteGOverTDbK: satellite.gOverTDbK,
    },
    {
      satelliteEirpDbw: satellite.saturatedEirpDbw - 10 * Math.log10(effectiveCarrierCount),
      freeSpaceLossDb: freeSpacePathLossDb(slantRangeKm, satellite.downlinkGHz),
      rainLossDb: rainDownDb,
      gasLossDb: gasDbPerKm.downlink * gasPathKm,
      earthStationGOverTDbK: vsat.gOverTDbK,
    },
    hpa.cNoIntermodDbHz,
  );

  const configured = findModcod(state.manualModcodId);
  const allocation = digitalRfBandwidth({
    infoRateBps: state.infoRateMbps * 1e6,
    fecRate: configured.fecRate,
    modulationOrder: configured.modulationOrder,
    rollOff: state.rollOff,
  });

  let carrier: TelepuertoCarrier;
  let modcodLink: ModcodLinkEvaluation;
  if (acmActive) {
    const acm = acmLinkAdaptation({ cNoTotalDbHz: link.cNoTotalDbHz, symbolRateBaud: allocation.symbolRateBaud });
    carrier = {
      modcod: acm.modcod,
      bitRateBps: acm.bitRateBps,
      symbolRateBaud: allocation.symbolRateBaud,
      bandwidthHz: allocation.bandwidthHz,
      throughputBps: acm.infoRateBps,
    };
    modcodLink = acm;
  } else {
    carrier = {
      modcod: configured,
      bitRateBps: allocation.bitRateBps,
      symbolRateBaud: allocation.symbolRateBaud,
      bandwidthHz: allocation.bandwidthHz,
      throughputBps: state.infoRateMbps * 1e6,
    };
    modcodLink = evaluateModcodLink({ modcodId: configured.id, ebNoDb: link.cNoTotalDbHz - 10 * Math.log10(allocation.bitRateBps) });
  }
  const cn = carrierToNoiseAndEbNo({ cNoTotalDbHz: link.cNoTotalDbHz, bandwidthHz: carrier.bandwidthHz, bitRateBps: carrier.bitRateBps });

  return {
    preset,
    acmActive,
    elevationDeg,
    slantRangeKm,
    hubGainDbi,
    hubBeamwidthDeg,
    mispointingLossDb: lAlpha,
    saturatedEirpDbw,
    effectiveCarrierCount,
    hpa,
    rainUpDb,
    rainDownDb,
    vsat,
    link,
    carrier,
    cn,
    modcodLink,
  };
}

// ─── Misiones U2 ────────────────────────────────────────────────────────────

const same = (a: number, b: number, tol = 1e-9) => Math.abs(a - b) <= tol;

function atLocation(state: LookAnglesLabState, presetId: LookAnglesPresetId): boolean {
  const p = findLookAnglesPreset(presetId);
  return same(state.stationLatDeg, p.stationLatDeg) && same(state.stationLonDeg, p.stationLonDeg) && same(state.satLonDeg, p.satLonDeg);
}

/** G/T objetivo de la misión de Campo de Mayo [dB/K]. */
export const MISSION_GT_CAMPO_MAYO_DBK = 20;
/** Desapuntamiento máximo admitido en la misión de Campo de Mayo [°]. */
export const MISSION_MAX_MISPOINTING_DEG = 0.1;
/** G/T a recuperar bajo lluvia en la estación austral [dB/K]. */
export const MISSION_GT_RAIN_RECOVERY_DBK = 16;
/** Lluvia mínima que debe sostenerse en la misión de recuperación [mm/h]. */
export const MISSION_RAIN_RECOVERY_MIN_RATE_MMH = 30;

export const LOOK_ANGLES_MISSIONS: readonly Mission<LookAnglesLabState>[] = [
  {
    id: 'u2-gt-campo-mayo',
    title: 'G/T de Campo de Mayo',
    briefing: 'Apuntá Campo de Mayo a ARSAT-1 en banda Ku con antena Offset o Gregoriana y lográ G/T ≥ 20 dB/K con desapuntamiento α ≤ 0,1°.',
    hint: 'La Prime Focus chica y el LNA ruidoso te hunden: pasá a Offset/Gregoriana, subí D (G crece con D²), bajá F y la guía, y centrá el haz.',
    points: LAB_MISSION_POINTS,
    startState: () => ({
      ...initialLookAnglesState('campo-mayo-arsat1'),
      antennaKind: 'prime-focus',
      diameterM: 0.9,
      lineLossDb: 2,
      lnaNoiseFigureDb: 3,
      mispointingDeg: 0.3,
    }),
    isAccomplished: (s) => {
      if (!atLocation(s, 'campo-mayo-arsat1') || s.antennaKind === 'prime-focus') return false;
      if (!KU_BAND_FREQUENCIES_GHZ.includes(s.frequencyGHz) || s.mispointingDeg > MISSION_MAX_MISPOINTING_DEG) return false;
      const gt = evaluateLookAnglesState(s).receive?.gOverTDbK;
      return gt !== undefined && gt >= MISSION_GT_CAMPO_MAYO_DBK;
    },
  },
  {
    id: 'u2-gt-rain-recovery',
    title: 'Lluvia austral',
    briefing: 'En Marambio (o Ushuaia), con lluvia de al menos 30 mm/h en banda Ku, recuperá G/T ≥ 16 dB/K mejorando la cadena de recepción.',
    hint: 'La lluvia suma 280·(1 − 1/L_ll) al ruido: compensá con más ganancia (D, Offset/Gregoriana), menos guía y un LNA de F baja.',
    points: LAB_MISSION_POINTS,
    startState: () => initialLookAnglesState('marambio-arsat1'),
    isAccomplished: (s) => {
      if (!(atLocation(s, 'marambio-arsat1') || atLocation(s, 'ushuaia-arsat1'))) return false;
      if (s.rainRateMmH < MISSION_RAIN_RECOVERY_MIN_RATE_MMH || !KU_BAND_FREQUENCIES_GHZ.includes(s.frequencyGHz)) return false;
      const gt = evaluateLookAnglesState(s).receive?.gOverTDbK;
      return gt !== undefined && gt >= MISSION_GT_RAIN_RECOVERY_DBK;
    },
  },
  {
    id: 'u2-geo-polar-limit',
    title: 'Límite polar del GEO',
    briefing: 'A 79° S y en el mismo meridiano que ARSAT-1 todavía lo ves rasante. Demostrá la pérdida de visibilidad GEO (θ ≤ 0°) con latitud ≥ 78° o |ΔL| ≥ 90°.',
    hint: 'Con cos La·cos ΔL < Rₑ/r = 0,151 la elevación se vuelve negativa: alejá la longitud de la estación del satélite o acercate al polo.',
    points: LAB_MISSION_POINTS,
    startState: () => ({ ...initialLookAnglesState('polar-79s'), stationLonDeg: ARSAT1_LONGITUDE_DEG }),
    isAccomplished: (s) => {
      const look = geoLookAngles(s.stationLatDeg, s.stationLonDeg, s.satLonDeg);
      return (Math.abs(s.stationLatDeg) >= 78 || look.deltaLongitudeDeg >= 90) && look.elevationDeg <= 0;
    },
  },
];

/** BER y C/N₀ honestos: no se vale ganar la misión subiendo la potencia del HPA o quitando la lluvia. */
function withinPresetResources(state: TelepuertoLabState, presetId: TelepuertoPresetId): boolean {
  const p = findTelepuertoPreset(presetId);
  return state.presetId === presetId && state.hpaPowerDbw <= p.hpaPowerDbw + 1e-9 && state.rainFadeDb >= p.rainFadeDb - 1e-9;
}

/** Ventana de back-off pedida por la misión FDMA [dB]. */
export const MISSION_FDMA_BACKOFF_RANGE_DB = { min: 4, max: 9 } as const;
/** Ancho de banda objetivo de la misión DVB (Parcial 2025) [Hz]. */
export const MISSION_DVB_BANDWIDTH_HZ = 3.2e6;

export const TELEPUERTO_MISSIONS: readonly Mission<TelepuertoLabState>[] = [
  {
    id: 'u2-tp602-acm-storm',
    title: 'Tormenta Ku con ACM',
    briefing: 'Con la tormenta de +7 dB sobre Campo de Mayo, el FDMA manual se cae. Activá TDMA iDirect (ACM) y sostené BER ≤ 10⁻⁷ sin subir la potencia del HPA.',
    hint: 'ACM conserva la tasa de símbolos y baja a QPSK 1/2 o BPSK 1/2: menos bits por símbolo y más redundancia ⇒ menos Eb/N₀ requerida.',
    points: LAB_MISSION_POINTS,
    startState: () => initialTelepuertoState('tp-storm'),
    isAccomplished: (s) =>
      withinPresetResources(s, 'tp-storm') && s.accessMode === 'tdma-acm' && evaluateTelepuertoState(s).modcodLink.linkHealthy,
  },
  {
    id: 'u2-tp602-fdma-backoff',
    title: 'Back-off del HPA multiportadora',
    briefing: 'Con 6 o más portadoras FDMA en el mismo HPA, ajustá el Output Back-Off entre 4 y 9 dB hasta dejar el enlace saludable, sin tocar ModCod, R_info ni potencia.',
    hint: 'Cada dB de OBO mejora (C/N₀)_IM ≈ 2,25 dB pero resta 1 dB de PIRE: buscá el punto donde la intermodulación deja de dominar.',
    points: LAB_MISSION_POINTS,
    startState: () => initialTelepuertoState('tp-fdma-saturation'),
    isAccomplished: (s) => {
      const p = findTelepuertoPreset('tp-fdma-saturation');
      return (
        withinPresetResources(s, 'tp-fdma-saturation') &&
        s.accessMode === 'fdma-manual' &&
        s.carrierCount >= 6 &&
        s.manualModcodId === p.manualModcodId &&
        s.infoRateMbps >= p.infoRateMbps - 1e-9 &&
        s.outputBackoffDb >= MISSION_FDMA_BACKOFF_RANGE_DB.min &&
        s.outputBackoffDb <= MISSION_FDMA_BACKOFF_RANGE_DB.max &&
        evaluateTelepuertoState(s).modcodLink.linkHealthy
      );
    },
  },
  {
    id: 'u2-dvb-bandwidth',
    title: 'Portadora DVB del Parcial 2025',
    briefing: 'Partiendo de la portadora del Parcial 2022, configurá 6 Mbps con 8PSK, FEC 3/4 y roll-off 0,20 (FDMA manual) y verificá B_w = 3,2 MHz.',
    hint: 'R_b = 6/0,75 = 8 Mbps; R_s = 8/3 = 2,67 Mbaud; B_w = 2,67·(1 + 0,20) = 3,2 MHz.',
    points: LAB_MISSION_POINTS,
    startState: () => initialTelepuertoState('dvb-2022'),
    isAccomplished: (s) => {
      if (s.accessMode !== 'fdma-manual' || s.manualModcodId !== '8psk-3-4') return false;
      if (!same(s.infoRateMbps, 6) || !same(s.rollOff, 0.2)) return false;
      return Math.abs(evaluateTelepuertoState(s).carrier.bandwidthHz - MISSION_DVB_BANDWIDTH_HZ) <= 1;
    },
  },
];

export const U2_MISSION_IDS: readonly string[] = [...LOOK_ANGLES_MISSIONS, ...TELEPUERTO_MISSIONS].map((m) => m.id);

/** Figuras reales del curso (IDs de `courseAssets.ts`) de cada laboratorio. */
export const LOOK_ANGLES_FIGURES = ['u2-desapuntamiento', 'u2-lluvia-oblicua', 'u2-temp-ruido-elevacion'] as const;
export const TELEPUERTO_FIGURES = ['u2-enlace-up-down', 'u2-backoff-intermod', 'u2-ber-ebno', 'u2-enlace-cruzado'] as const;
