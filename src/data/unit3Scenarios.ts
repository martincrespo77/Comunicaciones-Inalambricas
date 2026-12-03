/**
 * Escenarios, catálogos y misiones de los laboratorios de la Unidad 3 (celular y campo cercano).
 * Solo mapean el estado del laboratorio a parámetros: toda la física vive en `domain/physics`.
 */
import {
  INTERFERERS_BY_SECTORIZATION,
  cdmaCellCapacity,
  cellSizeCategory,
  cellularSignalToInterferenceDb,
  channelsPerCell,
  coChannelReuseDistanceKm,
  coChannelReuseFactorQ,
  handoverProfileSimulation,
  nearFieldWaveBehavior,
  FREE_SPACE_IMPEDANCE_OHMS,
  type CdmaCapacityResult,
  type CellSizeCategory,
  type HandoverMode,
  type HandoverProfileResult,
  type NearFieldSourceType,
  type NearFieldWaveResult,
  type Sectorization,
} from '../domain/physics';
import { LAB_MISSION_POINTS, type Mission } from './missions';

const U3_CELULAR_DOC = 'Sistemas de comunicaciones Inalambricas/unidad 3/Sistemas celulares conceptos basicos.pdf';
const U3_EVOLUCION_DOC = 'Sistemas de comunicaciones Inalambricas/unidad 3/Sistemas celulares evolucion de la tecnologia.pdf';
const U3_GENERACIONES_DOC = 'Sistemas de comunicaciones Inalambricas/unidad 3/Comparativa de generaciones de Teleonia Movil.pdf';
const U3_CAMPO_CERCANO_DOC = 'Sistemas de comunicaciones Inalambricas/unidad 3/Apunte comunicaciones en el campo cercano 2.pdf';

// ─── Laboratorio U3-A: Redes celulares ──────────────────────────────────────

/** Tamaños de clúster seleccionables (todos cumplen N = i² + ij + j²). */
export const CLUSTER_SIZES = [3, 4, 7, 12, 19, 21] as const;

export const SECTORIZATIONS: readonly { readonly id: Sectorization; readonly label: string; readonly sectors: number }[] = [
  { id: 'omni', label: 'Omni 360°', sectors: 1 },
  { id: '120deg', label: '3 sectores 120°', sectors: 3 },
  { id: '60deg', label: '6 sectores 60°', sectors: 6 },
];

export type CellularAccessId = 'fdma' | 'tdma' | 'cdma';

/**
 * Técnica de acceso. `reuse` decide qué capacidad se evalúa: clúster de frecuencias (FDMA/TDMA)
 * o reuso universal con ganancia de procesamiento (CDMA).
 */
export interface CellularAccess {
  readonly id: CellularAccessId;
  readonly label: string;
  readonly reuse: 'cluster' | 'universal';
  readonly description: string;
}

export const CELLULAR_ACCESS: readonly CellularAccess[] = [
  { id: 'fdma', label: 'FDMA (AMPS)', reuse: 'cluster', description: 'Un canal analógico de 30 kHz por llamada; el reuso por clúster limita la interferencia co-canal.' },
  { id: 'tdma', label: 'TDMA + FDMA (D-AMPS/GSM)', reuse: 'cluster', description: 'Cada portadora se reparte en ranuras de tiempo: más canales por celda con el mismo clúster.' },
  { id: 'cdma', label: 'CDMA (IS-95/UMTS)', reuse: 'universal', description: 'Todas las celdas usan la misma frecuencia (reuso 1); la capacidad la fija la ganancia de procesamiento.' },
];

export function findCellularAccess(id: CellularAccessId): CellularAccess {
  const a = CELLULAR_ACCESS.find((x) => x.id === id);
  if (!a) throw new Error(`Acceso desconocido: ${id}`);
  return a;
}

export type HandoverClassId = 'intra-celda' | 'inter-celda' | 'inter-bsc' | 'inter-msc';

export const HANDOVER_CLASSES: readonly { readonly id: HandoverClassId; readonly label: string; readonly controller: string; readonly description: string }[] = [
  { id: 'intra-celda', label: 'Intra-celda', controller: 'BSC (supervisada por la MSC)', description: 'Cambio de canal dentro de la misma celda, controlado por la BSC, que a su vez depende de la MSC.' },
  { id: 'inter-celda', label: 'Inter-celda, intra-BSC', controller: 'BSC', description: 'Escenario típico: la BSC asigna un canal nuevo en la celda destino y libera el viejo.' },
  { id: 'inter-bsc', label: 'Inter-BSC, intra-MSC', controller: 'MSC', description: 'Entre celdas de distintas BSC: lo controla la MSC.' },
  { id: 'inter-msc', label: 'Inter-MSC', controller: 'Ambas MSC', description: 'Entre celdas de distintas MSC: lo controlan ambas, que deben ser compatibles entre sí.' },
];

export const HANDOVER_MODES: readonly { readonly id: HandoverMode; readonly label: string }[] = [
  { id: 'hard', label: 'Hard handover' },
  { id: 'soft', label: 'Soft handover (CDMA)' },
];

export type CellularPresetId = 'amps-1g' | 'alta-capacidad-n3' | 'damps-gsm' | 'cdma-is95';

export interface CellularLabState {
  readonly presetId: CellularPresetId;
  readonly accessId: CellularAccessId;
  readonly clusterSizeN: number;
  readonly cellRadiusKm: number;
  readonly sectorization: Sectorization;
  /** Exponente de pérdidas n del modelo de interferencia. */
  readonly pathLossExponent: number;
  /** B_t [MHz]. */
  readonly totalBandwidthMHz: number;
  /** B_c [kHz]. */
  readonly channelBandwidthKHz: number;
  /** Ranuras TDMA por portadora (1 en FDMA puro). */
  readonly timeSlotsPerCarrier: number;
  /** (C/I) mínima de la tecnología [dB]. */
  readonly requiredCiDb: number;
  /** B_ss: ancho de banda expandido CDMA [MHz]. */
  readonly spreadBandwidthMHz: number;
  /** B_d: tasa del canal de datos CDMA [bps]. */
  readonly dataRateBps: number;
  /** (E_b/I_0) requerida CDMA [dB]. */
  readonly ebIoDb: number;
  readonly umbralHoDbm: number;
  readonly umbralRxDbm: number;
  readonly handoverMode: HandoverMode;
  readonly handoverClass: HandoverClassId;
}

export interface CellularPreset extends Omit<CellularLabState, 'presetId'> {
  readonly id: CellularPresetId;
  readonly label: string;
  readonly description: string;
  readonly sourceDoc: string;
}

const HANDOVER_DEFAULTS = { umbralHoDbm: -88, umbralRxDbm: -95, handoverClass: 'inter-celda' } as const;
const CDMA_DEFAULTS = { spreadBandwidthMHz: 12.5, dataRateBps: 9600, ebIoDb: 7 } as const;

export const CELLULAR_PRESETS: readonly CellularPreset[] = [
  {
    id: 'amps-1g',
    label: 'AMPS 1G (FDMA, N = 7, omni)',
    description: 'Macro celdas de 5 km con B_t = 12,5 MHz y canales de 30 kHz: N = 7 da C/I ≈ 18,7 dB ≥ 18 dB.',
    accessId: 'fdma',
    clusterSizeN: 7,
    cellRadiusKm: 5,
    sectorization: 'omni',
    pathLossExponent: 4,
    totalBandwidthMHz: 12.5,
    channelBandwidthKHz: 30,
    timeSlotsPerCarrier: 1,
    requiredCiDb: 18,
    ...CDMA_DEFAULTS,
    ...HANDOVER_DEFAULTS,
    handoverMode: 'hard',
    sourceDoc: `${U3_CELULAR_DOC} (págs. 7–13)`,
  },
  {
    id: 'alta-capacidad-n3',
    label: 'Alta capacidad con interferencia (N = 3, omni)',
    description: 'Clúster N = 3 para multiplicar canales: omni da C/I ≈ 11,3 dB < 18 dB. ¿Qué sectorización lo rescata sin cambiar N?',
    accessId: 'fdma',
    clusterSizeN: 3,
    cellRadiusKm: 1.2,
    sectorization: 'omni',
    pathLossExponent: 4,
    totalBandwidthMHz: 12.5,
    channelBandwidthKHz: 30,
    timeSlotsPerCarrier: 1,
    requiredCiDb: 18,
    ...CDMA_DEFAULTS,
    ...HANDOVER_DEFAULTS,
    handoverMode: 'hard',
    sourceDoc: `${U3_CELULAR_DOC} (págs. 9–11)`,
  },
  {
    id: 'damps-gsm',
    label: 'D-AMPS / GSM (TDMA + FDMA, N = 4, omni)',
    description: 'TDMA tolera C/I ≥ 14 dB: N = 4 da 13,8 dB (el apunte lo redondea a 14 dB) y 3 ranuras por portadora de 30 kHz ⇒ 312 canales/celda.',
    accessId: 'tdma',
    clusterSizeN: 4,
    cellRadiusKm: 2,
    sectorization: 'omni',
    pathLossExponent: 4,
    totalBandwidthMHz: 12.5,
    channelBandwidthKHz: 30,
    timeSlotsPerCarrier: 3,
    requiredCiDb: 14,
    ...CDMA_DEFAULTS,
    ...HANDOVER_DEFAULTS,
    handoverMode: 'hard',
    sourceDoc: `${U3_CELULAR_DOC} (pág. 13)`,
  },
  {
    id: 'cdma-is95',
    label: 'CDMA celular (IS-95/UMTS)',
    description: 'B_t = 12,5 MHz, B_d = 9600 bps, E_b/I_0 = 7 dB: G_p ≈ 31,15 dB y ≈ 1300 canales/celda con soft handover.',
    accessId: 'cdma',
    clusterSizeN: 3,
    cellRadiusKm: 2,
    sectorization: '120deg',
    pathLossExponent: 4,
    totalBandwidthMHz: 12.5,
    channelBandwidthKHz: 30,
    timeSlotsPerCarrier: 1,
    requiredCiDb: 18,
    ...CDMA_DEFAULTS,
    ...HANDOVER_DEFAULTS,
    handoverMode: 'soft',
    sourceDoc: `${U3_CELULAR_DOC} (págs. 13–17)`,
  },
];

export function findCellularPreset(id: CellularPresetId): CellularPreset {
  const p = CELLULAR_PRESETS.find((x) => x.id === id);
  if (!p) throw new Error(`Preset celular desconocido: ${id}`);
  return p;
}

export function initialCellularState(presetId: CellularPresetId = 'amps-1g'): CellularLabState {
  const p = findCellularPreset(presetId);
  return {
    presetId,
    accessId: p.accessId,
    clusterSizeN: p.clusterSizeN,
    cellRadiusKm: p.cellRadiusKm,
    sectorization: p.sectorization,
    pathLossExponent: p.pathLossExponent,
    totalBandwidthMHz: p.totalBandwidthMHz,
    channelBandwidthKHz: p.channelBandwidthKHz,
    timeSlotsPerCarrier: p.timeSlotsPerCarrier,
    requiredCiDb: p.requiredCiDb,
    spreadBandwidthMHz: p.spreadBandwidthMHz,
    dataRateBps: p.dataRateBps,
    ebIoDb: p.ebIoDb,
    umbralHoDbm: p.umbralHoDbm,
    umbralRxDbm: p.umbralRxDbm,
    handoverMode: p.handoverMode,
    handoverClass: p.handoverClass,
  };
}

/** Rango de los sliders de umbral [dBm]. */
export const HANDOVER_THRESHOLD_RANGE_DBM = { ho: { min: -100, max: -60 }, rx: { min: -110, max: -80 } } as const;

/**
 * Aplica un cambio de umbrales garantizando Δ ≥ 1 dB (el dominio exige HO > RX): si el usuario
 * cruza los umbrales, se arrastra el otro para conservar el orden.
 */
export function withHandoverThresholds(state: CellularLabState, patch: { umbralHoDbm?: number; umbralRxDbm?: number }): CellularLabState {
  const { ho, rx } = HANDOVER_THRESHOLD_RANGE_DBM;
  if (patch.umbralHoDbm !== undefined) {
    const umbralHoDbm = Math.min(ho.max, Math.max(rx.min + 1, patch.umbralHoDbm));
    return { ...state, umbralHoDbm, umbralRxDbm: Math.min(state.umbralRxDbm, umbralHoDbm - 1) };
  }
  if (patch.umbralRxDbm !== undefined) {
    const umbralRxDbm = Math.min(rx.max, Math.max(rx.min, patch.umbralRxDbm));
    return { ...state, umbralRxDbm, umbralHoDbm: Math.max(state.umbralHoDbm, umbralRxDbm + 1) };
  }
  return state;
}

export interface ClusterCapacity {
  readonly kind: 'cluster';
  readonly ciDb: number;
  readonly interferers: number;
  readonly meetsCiRequirement: boolean;
  /** C/I − (C/I)min [dB]: negativo pero ≥ −0,5 dB es el redondeo del apunte (N = 4 ⇒ 13,8 ≈ 14 dB). */
  readonly ciMarginDb: number;
  /** m = ⌊⌊B_t/B_c⌋/N⌋ · ranuras TDMA. */
  readonly channelsPerCell: number;
  readonly channelsPerSector: number;
}

export interface UniversalCapacity {
  readonly kind: 'cdma';
  readonly cdma: CdmaCapacityResult;
  readonly channelsPerCell: number;
}

export interface CellularEvaluation {
  readonly preset: CellularPreset;
  readonly access: CellularAccess;
  readonly q: number;
  readonly reuseDistanceKm: number;
  readonly cellCategory: CellSizeCategory;
  readonly sectors: number;
  /** N que dibuja el mapa hexagonal: el clúster elegido, o 1 con reuso universal (CDMA). */
  readonly sceneReuseN: number;
  readonly capacity: ClusterCapacity | UniversalCapacity;
  /** Separación entre BS adyacentes √3·R [m] (recorrido del handover). */
  readonly handoverDistanceM: number;
  readonly handover: HandoverProfileResult;
}

function sectorsOf(sectorization: Sectorization): number {
  return SECTORIZATIONS.find((s) => s.id === sectorization)?.sectors ?? 1;
}

const SCENE_REUSE_N: Readonly<Record<CellularAccess['reuse'], (s: CellularLabState) => number>> = {
  cluster: (s) => s.clusterSizeN,
  universal: () => 1,
};

/** Tasas de datos CDMA seleccionables [bps] (lista blanca del selector B_d). */
export const CDMA_DATA_RATES_BPS = [9600, 14400, 19200] as const;

const CAPACITY_BY_REUSE: Readonly<Record<CellularAccess['reuse'], (s: CellularLabState) => ClusterCapacity | UniversalCapacity>> = {
  cluster: (s) => {
    const ciDb = cellularSignalToInterferenceDb(s.clusterSizeN, s.sectorization, s.pathLossExponent);
    const perCell = channelsPerCell(s.totalBandwidthMHz * 1000, s.channelBandwidthKHz, s.clusterSizeN) * s.timeSlotsPerCarrier;
    return {
      kind: 'cluster',
      ciDb,
      interferers: INTERFERERS_BY_SECTORIZATION[s.sectorization],
      meetsCiRequirement: ciDb >= s.requiredCiDb,
      ciMarginDb: ciDb - s.requiredCiDb,
      channelsPerCell: perCell,
      channelsPerSector: Math.floor(perCell / sectorsOf(s.sectorization)),
    };
  },
  universal: (s) => {
    const cdma = cdmaCellCapacity({ totalBandwidthHz: s.spreadBandwidthMHz * 1e6, dataRateBps: s.dataRateBps, requiredEbIoDb: s.ebIoDb });
    return { kind: 'cdma', cdma, channelsPerCell: cdma.effectiveChannelsPerCell };
  },
};

export function evaluateCellularState(state: CellularLabState): CellularEvaluation {
  const access = findCellularAccess(state.accessId);
  // Celdas adyacentes: distancia entre centros = D con N = 1 = √3·R.
  const handoverDistanceM = coChannelReuseDistanceKm(state.cellRadiusKm, 1) * 1000;
  return {
    preset: findCellularPreset(state.presetId),
    access,
    q: coChannelReuseFactorQ(state.clusterSizeN),
    reuseDistanceKm: coChannelReuseDistanceKm(state.cellRadiusKm, state.clusterSizeN),
    cellCategory: cellSizeCategory(state.cellRadiusKm),
    sectors: sectorsOf(state.sectorization),
    sceneReuseN: SCENE_REUSE_N[access.reuse](state),
    capacity: CAPACITY_BY_REUSE[access.reuse](state),
    handoverDistanceM,
    handover: handoverProfileSimulation({
      distanceM: handoverDistanceM,
      umbralHoDbm: state.umbralHoDbm,
      umbralRxDbm: state.umbralRxDbm,
      handoverMode: state.handoverMode,
    }),
  };
}

// ─── Arquitectura GSM y generaciones ────────────────────────────────────────

export type GsmNodeId = 'ms' | 'bts' | 'bsc' | 'msc' | 'hlr' | 'vlr' | 'eir' | 'auc';

export interface GsmNode {
  readonly id: GsmNodeId;
  readonly name: string;
  readonly fullName: string;
  readonly subsystem: 'MS' | 'BSS' | 'NSS';
  readonly interfaceLabel: string;
  readonly role: string;
  readonly keyData: readonly string[];
}

export const GSM_NODES: readonly GsmNode[] = [
  {
    id: 'ms',
    name: 'MS + SIM',
    fullName: 'Estación móvil con tarjeta SIM',
    subsystem: 'MS',
    interfaceLabel: 'Um (aire) hacia la BTS',
    role: 'El equipo se identifica por su IMEI y el abonado por la SIM, que guarda la identidad y las claves para darse de alta en la red.',
    keyData: ['IMSI (identidad internacional del abonado)', 'MSISDN (número telefónico)', 'PIN / PUK', 'IMEI del equipo', 'Clave de autenticación'],
  },
  {
    id: 'bts',
    name: 'BTS',
    fullName: 'Estación radio base',
    subsystem: 'BSS',
    interfaceLabel: 'Um hacia el móvil · Abis hacia la BSC',
    role: 'Transceptores y antenas de la celda: radian los canales asignados y miden el nivel del enlace.',
    keyData: ['Interfaz de aire Um', 'Canales de tráfico y control de la celda'],
  },
  {
    id: 'bsc',
    name: 'BSC',
    fullName: 'Controladora de estaciones base',
    subsystem: 'BSS',
    interfaceLabel: 'Abis hacia las BTS · A hacia la MSC',
    role: 'Administra los recursos de radio de varias BTS: asignación de canales, control de potencia y handover intra-BSC.',
    keyData: ['Handover inter-celda intra-BSC', 'Control de potencia', 'Asignación de canales'],
  },
  {
    id: 'msc',
    name: 'MSC',
    fullName: 'Centro de conmutación móvil',
    subsystem: 'NSS',
    interfaceLabel: 'A hacia la BSC · PSTN / Internet',
    role: 'Conmuta las llamadas hacia la red telefónica pública e Internet, gestiona la movilidad y los handovers inter-BSC e inter-MSC.',
    keyData: ['Conmutación hacia PSTN/Internet', 'Gestión de movilidad y roaming', 'Consulta HLR/VLR/EIR/AUC'],
  },
  {
    id: 'hlr',
    name: 'HLR',
    fullName: 'Registro de ubicación de origen',
    subsystem: 'NSS',
    interfaceLabel: 'Base de datos de la MSC',
    role: 'Registro permanente de los abonados locales: posición geográfica, datos administrativos y servicios contratados.',
    keyData: ['Abonados locales', 'Perfil y servicios', 'Ubicación (VLR que lo atiende)'],
  },
  {
    id: 'vlr',
    name: 'VLR',
    fullName: 'Registro de ubicación de visitantes',
    subsystem: 'NSS',
    interfaceLabel: 'Base de datos de la MSC',
    role: 'Registro temporal de visitantes (roaming): copia los datos del HLR de origen y los borra al salir de la zona o tras inactividad.',
    keyData: ['Usuarios visitantes', 'Datos temporales copiados del HLR', 'Se eliminan al apagar o salir'],
  },
  {
    id: 'eir',
    name: 'EIR',
    fullName: 'Registro de identidad de equipos',
    subsystem: 'NSS',
    interfaceLabel: 'Base de datos de la MSC',
    role: 'Lista de terminales por IMEI: lista blanca (habilitados), gris (en observación) y negra (robados o bloqueados).',
    keyData: ['IMEI', 'Lista blanca / gris / negra'],
  },
  {
    id: 'auc',
    name: 'AUC',
    fullName: 'Centro de autenticación',
    subsystem: 'NSS',
    interfaceLabel: 'Base de datos de la MSC',
    role: 'Verifica la identidad del abonado (autenticación con la clave de la SIM) y genera las claves de cifrado del enlace.',
    keyData: ['Autenticación del abonado', 'Claves de cifrado'],
  },
];

export interface CellularGeneration {
  readonly generation: string;
  readonly technologies: string;
  readonly access: string;
  readonly modulation: string;
  readonly peakRate: string;
  readonly architecture: string;
}

export const CELLULAR_GENERATIONS: readonly CellularGeneration[] = [
  { generation: '1G', technologies: 'AMPS', access: 'FDMA', modulation: 'FM analógica', peakRate: 'Voz (1–2,4 kbps datos)', architecture: 'Canal de 30 kHz conectado a la red telefónica' },
  { generation: '2G', technologies: 'GSM, D-AMPS, IS-95', access: 'TDMA / CDMA', modulation: 'GMSK (GSM)', peakRate: '9,6–14,4 kbps', architecture: 'BTS/BSC/MSC con interfaces Um, Abis y A; conmutación de circuitos' },
  { generation: '2,5G', technologies: 'GPRS, EDGE', access: 'TDMA', modulation: 'GMSK → 8PSK (EDGE)', peakRate: '115 kbps / 384 kbps', architecture: 'Núcleo de paquetes SGSN/GGSN sobre GERAN' },
  { generation: '3G', technologies: 'UMTS-WCDMA, CDMA2000', access: 'CDMA', modulation: 'QPSK / 16QAM (HSPA)', peakRate: '14,4 Mbps DL / 5,76 Mbps UL', architecture: 'NodeB + RNC (Iub, Iu), MSC-S y CS-MGW; soft handover por macrodiversidad' },
  { generation: '4G', technologies: 'LTE, LTE-A', access: 'OFDMA DL / SC-FDMA UL', modulation: 'QPSK / 16QAM / 64QAM + MIMO', peakRate: '100 Mbps en movimiento / 1 Gbps fijo', architecture: 'Arquitectura plana eNodeB + EPC (MME, S-GW, P-GW); handover 30–50 ms; VoIP sobre IMS' },
  { generation: '5G', technologies: '5G NR', access: 'OFDM + MIMO masivo', modulation: 'Hasta 256QAM', peakRate: '1–10 Gbps', architecture: 'Celdas pequeñas cada ~250 m, ondas milimétricas (3–300 GHz), IoT/M2M' },
];

export const GENERATIONS_SOURCE_DOC = `${U3_GENERACIONES_DOC} / ${U3_EVOLUCION_DOC}`;

// ─── Laboratorio U3-B: Campo cercano y corto alcance ────────────────────────

export type NearFieldFrequencyId = 'lf-125k' | 'hf-13m56' | 'uhf-915m' | 'ism-2g4';

export const NEAR_FIELD_FREQUENCIES: readonly { readonly id: NearFieldFrequencyId; readonly label: string; readonly frequencyHz: number }[] = [
  { id: 'lf-125k', label: '125 kHz (LF · RFID)', frequencyHz: 125e3 },
  { id: 'hf-13m56', label: '13,56 MHz (HF · NFC)', frequencyHz: 13.56e6 },
  { id: 'uhf-915m', label: '915 MHz (UHF · RFID)', frequencyHz: 915e6 },
  { id: 'ism-2g4', label: '2,4 GHz (ISM)', frequencyHz: 2.4e9 },
];

export function findNearFieldFrequency(id: NearFieldFrequencyId) {
  const f = NEAR_FIELD_FREQUENCIES.find((x) => x.id === id);
  if (!f) throw new Error(`Frecuencia desconocida: ${id}`);
  return f;
}

export const SOURCE_TYPES: readonly { readonly id: NearFieldSourceType; readonly label: string }[] = [
  { id: 'magnetic-loop', label: 'Lazo magnético (alta I)' },
  { id: 'electric-dipole', label: 'Dipolo eléctrico (alta V)' },
];

/** Pasos del slider de distancia [m]: escala progresiva de 1 cm a 100 m. */
export const DISTANCE_STEPS_M = [
  0.01, 0.02, 0.03, 0.05, 0.075, 0.1, 0.15, 0.2, 0.3, 0.5, 0.75, 1, 1.5, 2, 3, 5, 7.5, 10, 15, 20, 30, 50, 75, 100,
] as const;

/** Índice del paso más cercano (en escala logarítmica) a una distancia dada. */
export function nearestDistanceStepIndex(distanceM: number): number {
  let best = 0;
  let bestErr = Number.POSITIVE_INFINITY;
  DISTANCE_STEPS_M.forEach((d, i) => {
    const err = Math.abs(Math.log(d) - Math.log(Math.max(distanceM, 1e-6)));
    if (err < bestErr) {
      bestErr = err;
      best = i;
    }
  });
  return best;
}

export type ShortRangeTechId = 'nfc' | 'rfid' | 'zigbee' | 'bluetooth';

export interface ShortRangeTech {
  readonly id: ShortRangeTechId;
  readonly name: string;
  readonly standard: string;
  readonly frequency: string;
  readonly range: string;
  readonly dataRate: string;
  readonly coupling: string;
  readonly topology: string;
  readonly power: string;
  readonly keyFacts: readonly string[];
}

export const SHORT_RANGE_TECHS: readonly ShortRangeTech[] = [
  {
    id: 'nfc',
    name: 'NFC',
    standard: 'ISO/IEC 14443 y 18092',
    frequency: '13,56 MHz (HF)',
    range: '≤ 10–20 cm',
    dataRate: '106 / 212 / 424 / 848 kbps',
    coupling: 'Inductivo en campo cercano (lazo magnético)',
    topology: 'Punto a punto, activo/pasivo',
    power: 'El dispositivo pasivo se alimenta del campo del activo',
    keyFacts: ['3 modos: lector/grabador, P2P y emulación de tarjeta', 'El alcance mínimo es una medida de seguridad (pagos, acceso)', 'Sin pareo: basta acercar los equipos'],
  },
  {
    id: 'rfid',
    name: 'RFID',
    standard: 'ISO 14443/15693 (HF), EPC Gen2 (UHF)',
    frequency: 'LF 125 kHz · HF 13,56 MHz · UHF 860–960 MHz · Microondas 2,45 GHz',
    range: 'cm (LF/HF) a varios metros (UHF)',
    dataRate: 'Baja (identificador del tag)',
    coupling: 'Inductivo (LF/HF) o retrodispersión (UHF)',
    topology: 'Lector ↔ muchos tags',
    power: 'Tags pasivos (sin batería), semipasivos o activos',
    keyFacts: ['Esquema half-duplex de 5 pasos: emite, energiza, modula, responde, extrae', 'Pasivo: toma la energía del campo del lector', 'UHF permite inventarios a distancia en portales'],
  },
  {
    id: 'zigbee',
    name: 'ZigBee',
    standard: 'IEEE 802.15.4',
    frequency: '868 / 915 MHz y 2,4 GHz',
    range: '10–100 m por salto (más con malla)',
    dataRate: 'Hasta 250 kbps',
    coupling: 'Radiado (campo lejano)',
    topology: 'Estrella, malla y árbol (FFD coordinador/router, RFD hoja)',
    power: 'Muy bajo consumo: años con baterías',
    keyFacts: ['Acceso CSMA-CA con ranuras garantizadas (GTS)', 'FFD: coordinador o router; RFD: nodo hoja barato', 'Seguridad AES-128 con CCM* y MIC'],
  },
  {
    id: 'bluetooth',
    name: 'Bluetooth',
    standard: 'IEEE 802.15.1',
    frequency: '2,4 GHz ISM (79 canales de 1 MHz)',
    range: 'Clase 3 ≈ 1 m · Clase 2 ≈ 10 m · Clase 1 ≈ 100 m',
    dataRate: '1–3 Mbps',
    coupling: 'Radiado (campo lejano)',
    topology: 'Piconet (1 máster + 7 esclavos activos + estacionados) y Scatternet',
    power: 'Moderado (pareo y saltos continuos)',
    keyFacts: ['FHSS a 1600 saltos/s con GFSK', 'Piconet: 1 máster + 7 esclavos activos; el resto en modo Parked', 'Scatternet: piconets enlazadas'],
  },
];

export const NEAR_FIELD_SOURCE_DOC = U3_CAMPO_CERCANO_DOC;

export type TechCaseId = 'caso-molinete' | 'caso-deposito' | 'caso-campo';

export interface TechSelectionCase {
  readonly id: TechCaseId;
  readonly title: string;
  readonly scenario: string;
  readonly criteria: readonly string[];
  readonly answer: ShortRangeTechId;
  readonly rationale: string;
}

export const TECH_SELECTION_CASES: readonly TechSelectionCase[] = [
  {
    id: 'caso-molinete',
    title: 'Pago en el molinete',
    scenario: 'El celular paga el pasaje al apoyarse en el molinete del subte: la transacción debe ocurrir a pocos centímetros, sin pareo previo y sin que un tercero la capture a distancia.',
    criteria: ['Alcance ≤ 4 cm', 'Sin pareo', 'Seguridad por proximidad'],
    answer: 'nfc',
    rationale: 'NFC a 13,56 MHz trabaja por acoplamiento inductivo en campo cercano: el alcance de centímetros es la propia medida de seguridad (emulación de tarjeta).',
  },
  {
    id: 'caso-deposito',
    title: 'Inventario de pallets',
    scenario: 'Un depósito necesita leer etiquetas sin batería pegadas en pallets que pasan por un portal a 5–8 m del lector, a muy bajo costo por etiqueta.',
    criteria: ['Etiquetas pasivas sin batería', 'Lectura a varios metros', 'Costo mínimo por unidad'],
    answer: 'rfid',
    rationale: 'RFID UHF pasivo: el tag toma energía del lector y responde por retrodispersión a varios metros; NFC no llega y ZigBee/Bluetooth requieren batería.',
  },
  {
    id: 'caso-campo',
    title: 'Sensores de humedad en el campo',
    scenario: 'Doscientos sensores de humedad de suelo con pilas AA deben durar años, reportar pocos bytes cada 10 minutos y reenrutar solos si un nodo falla.',
    criteria: ['Años de batería', 'Baja tasa', 'Red en malla autorreparable'],
    answer: 'zigbee',
    rationale: 'ZigBee (IEEE 802.15.4) está diseñado para bajo consumo y baja tasa (≤ 250 kbps) con topología en malla de FFD routers y RFD hoja.',
  },
];

export interface NearFieldLabState {
  readonly frequencyId: NearFieldFrequencyId;
  readonly sourceType: NearFieldSourceType;
  readonly distanceM: number;
  readonly techAnswers: Readonly<Record<TechCaseId, ShortRangeTechId | null>>;
}

const EMPTY_ANSWERS: Readonly<Record<TechCaseId, ShortRangeTechId | null>> = {
  'caso-molinete': null,
  'caso-deposito': null,
  'caso-campo': null,
};

export function initialNearFieldState(): NearFieldLabState {
  return { frequencyId: 'hf-13m56', sourceType: 'magnetic-loop', distanceM: 0.1, techAnswers: EMPTY_ANSWERS };
}

export interface NearFieldEvaluation {
  readonly frequencyHz: number;
  readonly wave: NearFieldWaveResult;
  /** |Z − 377| [Ω]: cuánto se aparta de la onda plana. */
  readonly planeWaveDeviationOhms: number;
}

export function evaluateNearFieldState(state: NearFieldLabState): NearFieldEvaluation {
  const { frequencyHz } = findNearFieldFrequency(state.frequencyId);
  const wave = nearFieldWaveBehavior({ frequencyHz, distanceMeters: state.distanceM, sourceType: state.sourceType });
  return { frequencyHz, wave, planeWaveDeviationOhms: Math.abs(wave.waveImpedanceOhms - FREE_SPACE_IMPEDANCE_OHMS) };
}

/** Eje logarítmico común de las escenas de campo cercano [m]. */
export const NEAR_FIELD_AXIS_M = { min: 0.005, max: 1000 } as const;

/** Curva Z(r) del emisor elegido, muestreada en escala logarítmica sobre el eje de la escena. */
export function nearFieldImpedanceCurve(state: Pick<NearFieldLabState, 'frequencyId' | 'sourceType'>, samples = 96): readonly { readonly distanceM: number; readonly impedanceOhms: number }[] {
  const { frequencyHz } = findNearFieldFrequency(state.frequencyId);
  const logMin = Math.log10(NEAR_FIELD_AXIS_M.min);
  const logMax = Math.log10(NEAR_FIELD_AXIS_M.max);
  return Array.from({ length: samples }, (_, k) => {
    const distanceM = 10 ** (logMin + ((logMax - logMin) * k) / (samples - 1));
    return { distanceM, impedanceOhms: nearFieldWaveBehavior({ frequencyHz, distanceMeters: distanceM, sourceType: state.sourceType }).waveImpedanceOhms };
  });
}

export function isTechCaseSolved(state: NearFieldLabState, caseId: TechCaseId): boolean {
  const c = TECH_SELECTION_CASES.find((x) => x.id === caseId);
  return c !== undefined && state.techAnswers[caseId] === c.answer;
}

// ─── Misiones U3 ────────────────────────────────────────────────────────────

/** C/I mínima de AMPS (FDMA) [dB]. */
export const MISSION_AMPS_MIN_CI_DB = 18;
/** Objetivos de la misión CDMA. */
export const MISSION_CDMA_MIN_GP_DB = 30;
export const MISSION_CDMA_MIN_CHANNELS = 1000;
/** Distancia máxima de lectura NFC de la misión [m]. */
export const MISSION_NFC_MAX_DISTANCE_M = 0.2;
/** Tolerancia de onda plana en campo lejano [Ω]. */
export const MISSION_PLANE_WAVE_TOLERANCE_OHMS = 5;

/** Recursos honestos: no se vale ganar subiendo el exponente n ni bajando el requisito de C/I. */
function sameHardware(state: CellularLabState, presetId: CellularPresetId): boolean {
  const p = findCellularPreset(presetId);
  return state.pathLossExponent <= p.pathLossExponent + 1e-9 && state.requiredCiDb >= p.requiredCiDb - 1e-9;
}

export const CELLULAR_MISSIONS: readonly Mission<CellularLabState>[] = [
  {
    id: 'u3-cel-sector-rescue',
    title: 'Rescate por sectorización',
    briefing: 'Con el clúster N = 3 (omni, C/I ≈ 11,3 dB) la red no cumple el mínimo AMPS. Sin cambiar N ni el exponente n, sectorizá las celdas hasta superar C/I ≥ 18 dB.',
    hint: 'Con 120° quedan 2 interferentes pero uno sigue a distancia D: probá también 60°, donde queda 1 solo a D + 0,7R.',
    points: LAB_MISSION_POINTS,
    startState: () => initialCellularState('alta-capacidad-n3'),
    isAccomplished: (s) => {
      if (s.clusterSizeN !== 3 || s.sectorization === 'omni' || !sameHardware(s, 'alta-capacidad-n3')) return false;
      const { capacity } = evaluateCellularState(s);
      return capacity.kind === 'cluster' && capacity.ciDb >= MISSION_AMPS_MIN_CI_DB;
    },
  },
  {
    id: 'u3-cel-handover-opt',
    title: 'Margen Δ de handover',
    briefing: 'El umbral de HO quedó a 1 dB del de recepción y se cortan las llamadas. Ajustá Umbral HO y Umbral RX hasta un diagnóstico óptimo (3 ≤ Δ ≤ 10 dB).',
    hint: 'Δ = Umbral HO − Umbral RX: muy chico corta la llamada, muy grande genera ping-pong. Probá Δ ≈ 6 dB.',
    points: LAB_MISSION_POINTS,
    startState: () => ({ ...initialCellularState('amps-1g'), umbralHoDbm: -94, umbralRxDbm: -95 }),
    isAccomplished: (s) => evaluateCellularState(s).handover.diagnosis.verdict === 'optimo',
  },
  {
    id: 'u3-cel-cdma-soft',
    title: 'CDMA con soft handover',
    briefing: 'Partiendo de una sola portadora IS-95 de 1,25 MHz con hard handover, llevá la celda CDMA a G_p ≥ 30 dB y ≥ 1000 canales/celda con soft handover, sin bajar B_d ni la E_b/I_0 requerida.',
    hint: 'G_p = B_ss/B_d: expandí B_ss hasta 12,5 MHz y activá el soft handover (doble canal en el borde de celda).',
    points: LAB_MISSION_POINTS,
    startState: () => ({ ...initialCellularState('cdma-is95'), spreadBandwidthMHz: 1.25, handoverMode: 'hard' }),
    isAccomplished: (s) => {
      const p = findCellularPreset('cdma-is95');
      if (s.accessId !== 'cdma' || s.handoverMode !== 'soft' || s.dataRateBps < p.dataRateBps || s.ebIoDb < p.ebIoDb - 1e-9) return false;
      const { capacity } = evaluateCellularState(s);
      return capacity.kind === 'cdma' && capacity.cdma.processingGainDb >= MISSION_CDMA_MIN_GP_DB && capacity.channelsPerCell >= MISSION_CDMA_MIN_CHANNELS;
    },
  },
];

export const NEAR_FIELD_MISSIONS: readonly Mission<NearFieldLabState>[] = [
  {
    id: 'u3-nf-nfc-inductive',
    title: 'Lectura NFC inductiva',
    briefing: 'A 13,56 MHz, con un lazo magnético, ubicá el receptor en campo cercano a r ≤ 0,20 m con Z < 377 Ω y acoplamiento inductivo viable.',
    hint: 'NFC usa un lazo (alta corriente): en campo cercano domina H y Z = E/H queda por debajo de 377 Ω. Acercá el tag a pocos centímetros.',
    points: LAB_MISSION_POINTS,
    startState: () => ({ ...initialNearFieldState(), sourceType: 'electric-dipole', distanceM: 5 }),
    isAccomplished: (s) => {
      if (s.frequencyId !== 'hf-13m56' || s.sourceType !== 'magnetic-loop' || s.distanceM > MISSION_NFC_MAX_DISTANCE_M) return false;
      const { wave } = evaluateNearFieldState(s);
      return wave.region === 'near-field' && wave.waveImpedanceOhms < FREE_SPACE_IMPEDANCE_OHMS && wave.inductiveCouplingViable;
    },
  },
  {
    id: 'u3-nf-far-field',
    title: 'Onda plana en UHF',
    briefing: 'En UHF (915 MHz) o 2,4 GHz, alejá el receptor al campo lejano (r > 2·λ/2π) hasta confirmar onda plana con Z = 377 ± 5 Ω.',
    hint: 'r₀ = λ/2π es de pocos centímetros en UHF; Z tiende a 377 Ω recién a varios r₀ (kr ≳ 6).',
    points: LAB_MISSION_POINTS,
    startState: () => ({ ...initialNearFieldState(), frequencyId: 'uhf-915m', distanceM: 0.02 }),
    isAccomplished: (s) => {
      if (s.frequencyId !== 'uhf-915m' && s.frequencyId !== 'ism-2g4') return false;
      const { wave, planeWaveDeviationOhms } = evaluateNearFieldState(s);
      return wave.region === 'far-field' && planeWaveDeviationOhms <= MISSION_PLANE_WAVE_TOLERANCE_OHMS;
    },
  },
  {
    id: 'u3-nf-tech-match',
    title: 'Selección tecnológica',
    briefing: 'Resolvé los 3 casos reales eligiendo NFC, RFID, ZigBee o Bluetooth según alcance, consumo, batería y aplicación.',
    hint: 'Centímetros y seguridad ⇒ NFC; tags sin batería a metros ⇒ RFID UHF; años de batería en malla ⇒ ZigBee.',
    points: LAB_MISSION_POINTS,
    startState: () => ({ ...initialNearFieldState(), techAnswers: EMPTY_ANSWERS }),
    isAccomplished: (s) => TECH_SELECTION_CASES.every((c) => isTechCaseSolved(s, c.id)),
  },
];

export const U3_MISSIONS: readonly (Mission<CellularLabState> | Mission<NearFieldLabState>)[] = [...CELLULAR_MISSIONS, ...NEAR_FIELD_MISSIONS];
export const U3_MISSION_IDS: readonly string[] = U3_MISSIONS.map((m) => m.id);

/** Figuras reales del curso (IDs de `courseAssets.ts`) de cada laboratorio. */
export const CELLULAR_FIGURES = ['u3-cluster-celdas', 'u3-sectorizacion', 'u3-handover-delta', 'u3-arquitectura-gsm'] as const;
export const NEAR_FIELD_FIGURES = ['u3-mapa-corto-alcance', 'u3-rfid-pasivo', 'u3-zigbee-topologias'] as const;
