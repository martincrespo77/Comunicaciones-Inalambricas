/**
 * Escenarios, presets y misiones de los laboratorios de la Unidad 1.
 * Los evaluadores de misión son funciones puras sobre el estado del laboratorio:
 * toda la física se delega en `domain/physics`.
 */
import {
  evaluateRadioLinkScenario,
  ionosphericPropagationOutcome,
  radioHorizonKm,
  type IonosphericPropagationOutcome,
  type RadioLinkScenarioResult,
} from '../domain/physics';

const U1_IONOSPHERE_DOC = 'Sistemas de comunicaciones Inalambricas/unidad 1/1.Propagacion ondas de radio C.pdf';
const U1_LOS_DOC = 'Sistemas de comunicaciones Inalambricas/unidad 1/2.Propagacion por ondas directa o espacial - Radionelaces C.pdf';
const U1_REFRACTION_DOC = 'Sistemas de comunicaciones Inalambricas/unidad 1/3.Onda directa o espacial en la atmosfera - Refraccion C.pdf';
const U1_REFLECTION_DOC = 'Sistemas de comunicaciones Inalambricas/unidad 1/4.Onda directa o espacial en la atmosfera - Reflexion C.pdf';
const TP_DOC = 'TP/TP Radio enlace/Calculo_de_radio_enlace_ CT CRESPO.pdf';

// ─── Laboratorio U1-A: Ionosfera HF ─────────────────────────────────────────

export type IonosphericLayerId = 'D' | 'E' | 'F1' | 'F2' | 'F';

export interface IonosphericLayer {
  readonly id: IonosphericLayerId;
  readonly label: string;
  readonly bottomKm: number;
  readonly topKm: number;
  /** Densidad relativa para la visualización ∈ (0, 1]. */
  readonly intensity: number;
}

export type IonospherePresetId = 'summer-noon' | 'winter-night' | 'solar-storm';

export interface IonospherePreset {
  readonly id: IonospherePresetId;
  readonly label: string;
  readonly description: string;
  readonly isDaytime: boolean;
  readonly criticalFreqMHz: number;
  readonly lufMHz: number;
  /** Altura virtual de la capa reflejante (F2 o F fusionada) [km]. */
  readonly virtualHeightKm: number;
  readonly layers: readonly IonosphericLayer[];
  readonly sourceDoc: string;
}

export const IONOSPHERE_PRESETS: readonly IonospherePreset[] = [
  {
    id: 'summer-noon',
    label: 'Mediodía de verano',
    description: 'Alta actividad solar: capa D activa (LUF ≈ 6,5 MHz), capa E presente y F dividida en F1 y F2.',
    isDaytime: true,
    criticalFreqMHz: 9,
    lufMHz: 6.5,
    virtualHeightKm: 300,
    layers: [
      { id: 'D', label: 'Capa D', bottomKm: 50, topKm: 90, intensity: 0.8 },
      { id: 'E', label: 'Capa E', bottomKm: 90, topKm: 140, intensity: 0.7 },
      { id: 'F1', label: 'Capa F1', bottomKm: 140, topKm: 210, intensity: 0.6 },
      { id: 'F2', label: 'Capa F2', bottomKm: 210, topKm: 500, intensity: 0.9 },
    ],
    sourceDoc: U1_IONOSPHERE_DOC,
  },
  {
    id: 'winter-night',
    label: 'Noche de invierno',
    description: 'Baja actividad solar: la capa D desaparece (LUF ≈ 2 MHz), E se debilita y F1 se fusiona con F2 a mayor altura.',
    isDaytime: false,
    criticalFreqMHz: 5,
    lufMHz: 2,
    virtualHeightKm: 350,
    layers: [
      { id: 'E', label: 'Capa E (residual)', bottomKm: 90, topKm: 140, intensity: 0.25 },
      { id: 'F', label: 'Capa F (F1+F2)', bottomKm: 200, topKm: 500, intensity: 0.6 },
    ],
    sourceDoc: U1_IONOSPHERE_DOC,
  },
  {
    id: 'solar-storm',
    label: 'Tormenta solar',
    description: 'Disturbio ionosférico: absorción elevada en D (LUF ≈ 12 MHz) y caída de f_c (≈ 6,5 MHz) que cierran parte de la ventana HF.',
    isDaytime: true,
    criticalFreqMHz: 6.5,
    lufMHz: 12,
    virtualHeightKm: 320,
    layers: [
      { id: 'D', label: 'Capa D (reforzada)', bottomKm: 50, topKm: 90, intensity: 1 },
      { id: 'E', label: 'Capa E', bottomKm: 90, topKm: 140, intensity: 0.6 },
      { id: 'F1', label: 'Capa F1', bottomKm: 140, topKm: 210, intensity: 0.4 },
      { id: 'F2', label: 'Capa F2 (deprimida)', bottomKm: 210, topKm: 500, intensity: 0.5 },
    ],
    sourceDoc: U1_IONOSPHERE_DOC,
  },
];

export function findIonospherePreset(id: IonospherePresetId): IonospherePreset {
  const preset = IONOSPHERE_PRESETS.find((p) => p.id === id);
  if (!preset) throw new Error(`Preset ionosférico desconocido: ${id}`);
  return preset;
}

/** Alturas de antena usadas para el alcance de onda de superficie/directa del laboratorio [m]. */
export const HF_STATION_HEIGHTS_M = { tx: 30, rx: 2 } as const;

export interface IonosphereLabState {
  readonly presetId: IonospherePresetId;
  readonly frequencyMHz: number;
  readonly incidenceAngleDeg: number;
  readonly criticalFreqMHz: number;
}

export interface IonosphereLabEvaluation {
  readonly preset: IonospherePreset;
  readonly outcome: IonosphericPropagationOutcome;
  /** Alcance por onda de superficie/directa: horizonte 4,12·(√hₑ + √hᵣ) [km]. */
  readonly groundRangeKm: number;
}

export function evaluateIonosphereState(state: IonosphereLabState): IonosphereLabEvaluation {
  const preset = findIonospherePreset(state.presetId);
  const outcome = ionosphericPropagationOutcome({
    frequencyMHz: state.frequencyMHz,
    criticalFreqMHz: state.criticalFreqMHz,
    incidenceAngleDeg: state.incidenceAngleDeg,
    lufMHz: preset.lufMHz,
    isDaytime: preset.isDaytime,
    virtualHeightKm: preset.virtualHeightKm,
  });
  return { preset, outcome, groundRangeKm: radioHorizonKm(HF_STATION_HEIGHTS_M.tx, HF_STATION_HEIGHTS_M.rx) };
}

export function initialIonosphereState(presetId: IonospherePresetId = 'summer-noon'): IonosphereLabState {
  const preset = findIonospherePreset(presetId);
  return { presetId, frequencyMHz: 10, incidenceAngleDeg: 45, criticalFreqMHz: preset.criticalFreqMHz };
}

// ─── Laboratorio U1-B: Radioenlace LOS ──────────────────────────────────────

export type RadioLinkScenarioId = 'parcial-2017' | 'water-2022' | 'desert' | 'plain' | 'ducting-coast' | 'tp-libertador';

export interface RadioLinkScenario {
  readonly id: RadioLinkScenarioId;
  readonly label: string;
  readonly description: string;
  readonly frequencyGHz: number;
  readonly distanceKm: number;
  readonly towerAHeightM: number;
  readonly towerBHeightM: number;
  readonly obstacleHeightM: number;
  /** Posición del obstáculo como fracción del trayecto desde A ∈ (0, 1). */
  readonly obstacleRatio: number;
  readonly deltaNPerKm: number;
  readonly waterReflection: boolean;
  /** Coeficiente de reflexión de la superficie del trayecto. */
  readonly gamma: number;
  readonly txPowerDbm: number;
  readonly antennaGainDbi: number;
  readonly extraLossesDb: number;
  readonly thresholdDbm: number;
  readonly relatedAssetIds: readonly string[];
  readonly sourceDoc: string;
}

const LOS_ASSETS = ['u1-zonas-fresnel', 'u1-geometria-fresnel', 'u1-delta-n', 'u1-gases-atmosfericos', 'u1-atenuacion-lluvia'] as const;

export const RADIO_LINK_SCENARIOS: readonly RadioLinkScenario[] = [
  {
    id: 'parcial-2017',
    label: 'Parcial 2017 Ej. 2',
    description: 'd = 50 km, obstáculo de 120 m a 25 km, f = 7,5 GHz, h_A = 60 m, h_B = 100 m, ΔN = −40 N/km. Arranca obstruido: elevá las torres hasta cumplir C₁ y C₂.',
    frequencyGHz: 7.5,
    distanceKm: 50,
    towerAHeightM: 60,
    towerBHeightM: 100,
    obstacleHeightM: 120,
    obstacleRatio: 0.5,
    deltaNPerKm: -40,
    waterReflection: false,
    gamma: -0.95,
    txPowerDbm: 30,
    antennaGainDbi: 35,
    extraLossesDb: 0,
    thresholdDbm: -90,
    relatedAssetIds: LOS_ASSETS,
    sourceDoc: 'parciales Inalambricas/parciales/2017 (Ej. 2, despejamiento UIT)',
  },
  {
    id: 'water-2022',
    label: 'Enlace sobre agua (Parcial 2022/25)',
    description:
      'd = 50 km, f = 7,5 GHz, h_A = 68 m (h₁ del parcial ⇒ Δh = 7,35 m). El receptor a 73,5 m cae en un nulo de multitrayecto (Δr ≈ 5λ, Γ = −0,95): la diversidad de Vigants lo rescata.',
    frequencyGHz: 7.5,
    distanceKm: 50,
    towerAHeightM: 68,
    towerBHeightM: 73.5,
    obstacleHeightM: 2,
    obstacleRatio: 0.5,
    deltaNPerKm: -40,
    waterReflection: true,
    gamma: -0.95,
    txPowerDbm: 20,
    antennaGainDbi: 25,
    extraLossesDb: 0,
    thresholdDbm: -90,
    relatedAssetIds: ['u1-zonas-fresnel', 'u1-geometria-fresnel', 'u1-delta-n'],
    sourceDoc: `parciales Inalambricas/parciales/PARCIAL_2022 y PARCIAL_2025 (diversidad Vigants) + ${U1_REFLECTION_DOC}`,
  },
  {
    id: 'desert',
    label: 'Clima desértico (K < 1)',
    description: 'ΔN = +40 N/km ⇒ K ≈ 0,80: la Tierra ficticia se abulta e invade la 1.ª zona de Fresnel aunque el criterio UIT parezca holgado.',
    frequencyGHz: 8,
    distanceKm: 40,
    towerAHeightM: 60,
    towerBHeightM: 60,
    obstacleHeightM: 30,
    obstacleRatio: 0.5,
    deltaNPerKm: 40,
    waterReflection: false,
    gamma: -0.95,
    txPowerDbm: 27,
    antennaGainDbi: 32,
    extraLossesDb: 0,
    thresholdDbm: -90,
    relatedAssetIds: LOS_ASSETS,
    sourceDoc: U1_REFRACTION_DOC,
  },
  {
    id: 'plain',
    label: 'Llanura (K = 4/3)',
    description: 'Atmósfera estándar ΔN = −39,25 N/km ⇒ K = 4/3: referencia de diseño del criterio C₁.',
    frequencyGHz: 13,
    distanceKm: 30,
    towerAHeightM: 40,
    towerBHeightM: 40,
    obstacleHeightM: 15,
    obstacleRatio: 0.5,
    deltaNPerKm: -39.25,
    waterReflection: false,
    gamma: -0.95,
    txPowerDbm: 25,
    antennaGainDbi: 33,
    extraLossesDb: 0,
    thresholdDbm: -90,
    relatedAssetIds: LOS_ASSETS,
    sourceDoc: U1_LOS_DOC,
  },
  {
    id: 'ducting-coast',
    label: 'Costa marítima con ducting',
    description: 'ΔN = −170 N/km < −157 ⇒ K → ∞: conducto troposférico, Tierra ficticia plana, alcances anómalos e interferencias lejanas.',
    frequencyGHz: 6,
    distanceKm: 60,
    towerAHeightM: 80,
    towerBHeightM: 80,
    obstacleHeightM: 40,
    obstacleRatio: 0.5,
    deltaNPerKm: -170,
    waterReflection: true,
    gamma: -0.95,
    txPowerDbm: 30,
    antennaGainDbi: 35,
    extraLossesDb: 0,
    thresholdDbm: -90,
    relatedAssetIds: ['u1-delta-n', 'u1-zonas-fresnel'],
    sourceDoc: U1_REFRACTION_DOC,
  },
  {
    id: 'tp-libertador',
    label: 'TP Edificio Libertador – City Bell',
    description:
      'TP de cátedra: 41,74 km sobre el Río de la Plata a 7,275 GHz, cotas de irradiación 87,74 m (Libertador) y 37 m (City Bell), ΔN = −50 N/km, 30 dBm, antenas de 40,8 dBi, pérdidas extra 48,72 dB (lluvia + varias) ⇒ Pr ≈ −79,2 dBm.',
    frequencyGHz: 7.275,
    distanceKm: 41.74,
    towerAHeightM: 87.74,
    towerBHeightM: 37,
    obstacleHeightM: 6,
    obstacleRatio: 21 / 41.74,
    deltaNPerKm: -50,
    waterReflection: false,
    gamma: -0.95,
    txPowerDbm: 30,
    antennaGainDbi: 40.8,
    extraLossesDb: 14.72 + 29 + 5,
    thresholdDbm: -90,
    relatedAssetIds: ['u1-ge-perfil', 'u1-rm-perfil', 'u1-delta-n', 'u1-zona-lluvia'],
    sourceDoc: TP_DOC,
  },
];

export function findRadioLinkScenario(id: RadioLinkScenarioId): RadioLinkScenario {
  const scenario = RADIO_LINK_SCENARIOS.find((s) => s.id === id);
  if (!scenario) throw new Error(`Escenario de radioenlace desconocido: ${id}`);
  return scenario;
}

export interface RadioLinkLabState {
  readonly scenarioId: RadioLinkScenarioId;
  readonly frequencyGHz: number;
  readonly distanceKm: number;
  readonly towerAHeightM: number;
  readonly towerBHeightM: number;
  readonly obstacleHeightM: number;
  readonly deltaNPerKm: number;
  readonly waterReflection: boolean;
  readonly diversityEnabled: boolean;
  readonly diversityOffsetM: number;
}

export function initialRadioLinkState(scenarioId: RadioLinkScenarioId = 'parcial-2017'): RadioLinkLabState {
  const s = findRadioLinkScenario(scenarioId);
  return {
    scenarioId,
    frequencyGHz: s.frequencyGHz,
    distanceKm: s.distanceKm,
    towerAHeightM: s.towerAHeightM,
    towerBHeightM: s.towerBHeightM,
    obstacleHeightM: s.obstacleHeightM,
    deltaNPerKm: s.deltaNPerKm,
    waterReflection: s.waterReflection,
    diversityEnabled: false,
    diversityOffsetM: 0,
  };
}

export function obstacleDistanceKm(state: RadioLinkLabState): number {
  return state.distanceKm * findRadioLinkScenario(state.scenarioId).obstacleRatio;
}

export function evaluateRadioLinkState(state: RadioLinkLabState): RadioLinkScenarioResult {
  const s = findRadioLinkScenario(state.scenarioId);
  return evaluateRadioLinkScenario({
    distanceKm: state.distanceKm,
    frequencyGHz: state.frequencyGHz,
    towerAHeightM: state.towerAHeightM,
    towerBHeightM: state.towerBHeightM,
    obstacleHeightM: state.obstacleHeightM,
    obstacleDistanceKm: obstacleDistanceKm(state),
    deltaNPerKm: state.deltaNPerKm,
    txPowerDbm: s.txPowerDbm,
    txGainDbi: s.antennaGainDbi,
    rxGainDbi: s.antennaGainDbi,
    extraLossesDb: s.extraLossesDb,
    thresholdDbm: s.thresholdDbm,
    reflection: state.waterReflection
      ? { gamma: s.gamma, diversityOffsetM: state.diversityEnabled ? state.diversityOffsetM : undefined }
      : undefined,
  });
}

// ─── Misiones ───────────────────────────────────────────────────────────────

export const U1_MISSION_POINTS = 25;

export interface Mission<TState> {
  readonly id: string;
  readonly title: string;
  readonly briefing: string;
  readonly hint: string;
  readonly points: number;
  /** Estado de partida que se carga con "Cargar escenario". */
  readonly startState: () => TState;
  readonly isAccomplished: (state: TState) => boolean;
}

const same = (a: number, b: number, tol = 1e-9) => Math.abs(a - b) <= tol;

/** La ionosfera del preset no se negocia: f_c debe seguir siendo la del preset. */
function untouchedIonosphere(state: IonosphereLabState, presetId: IonospherePresetId): boolean {
  return state.presetId === presetId && same(state.criticalFreqMHz, findIonospherePreset(presetId).criticalFreqMHz);
}

export const IONOSPHERE_MISSIONS: readonly Mission<IonosphereLabState>[] = [
  {
    id: 'u1-hf-nvis-night',
    title: 'NVIS nocturno',
    briefing: 'Noche de invierno: comunicá a corta distancia con incidencia casi vertical (θᵢ ≤ 20°) en régimen de reflexión óptima.',
    hint: 'Con θᵢ ≈ 0° la MUF ≈ f_c = 5 MHz y la FOT ≈ 4,25 MHz: elegí una frecuencia HF baja (3–4 MHz).',
    points: U1_MISSION_POINTS,
    startState: () => ({ ...initialIonosphereState('winter-night'), incidenceAngleDeg: 10, frequencyMHz: 7 }),
    isAccomplished: (s) =>
      untouchedIonosphere(s, 'winter-night') && s.incidenceAngleDeg <= 20 && evaluateIonosphereState(s).outcome.regime === 'reflected-optimal',
  },
  {
    id: 'u1-hf-day-window',
    title: 'Ventana diurna a 60°',
    briefing: 'Mediodía de verano con θᵢ = 60°: ubicá la frecuencia entre la LUF de la capa D y la FOT.',
    hint: 'MUF = 9/cos 60° = 18 MHz, FOT = 15,3 MHz y LUF = 6,5 MHz: cualquier f en [6,5; 15,3] MHz.',
    points: U1_MISSION_POINTS,
    startState: () => ({ ...initialIonosphereState('summer-noon'), incidenceAngleDeg: 60, frequencyMHz: 4 }),
    isAccomplished: (s) =>
      untouchedIonosphere(s, 'summer-noon') &&
      Math.abs(s.incidenceAngleDeg - 60) <= 2 &&
      evaluateIonosphereState(s).outcome.regime === 'reflected-optimal',
  },
  {
    id: 'u1-hf-storm',
    title: 'Sobrevivir a la tormenta',
    briefing: 'Tormenta solar: la LUF sube a 12 MHz y f_c cae a 6,5 MHz. Reabrí la ventana HF con reflexión óptima.',
    hint: 'Necesitás FOT ≥ LUF ⇒ 0,85·6,5/cos θᵢ ≥ 12 ⇒ θᵢ ≳ 63°. Subí el ángulo (enlace más largo) y usá f entre 12 MHz y la FOT.',
    points: U1_MISSION_POINTS,
    startState: () => ({ ...initialIonosphereState('solar-storm'), incidenceAngleDeg: 30, frequencyMHz: 10 }),
    isAccomplished: (s) => untouchedIonosphere(s, 'solar-storm') && evaluateIonosphereState(s).outcome.regime === 'reflected-optimal',
  },
];

/** Geometría y frecuencia del escenario intactas (solo se permiten las palancas de la misión). */
function untouchedLinkGeometry(state: RadioLinkLabState, id: RadioLinkScenarioId): boolean {
  const s = findRadioLinkScenario(id);
  return (
    state.scenarioId === id &&
    same(state.frequencyGHz, s.frequencyGHz) &&
    same(state.distanceKm, s.distanceKm) &&
    same(state.obstacleHeightM, s.obstacleHeightM) &&
    same(state.deltaNPerKm, s.deltaNPerKm)
  );
}

/** Tolerancia de montaje de la antena de diversidad respecto del Δh de Vigants [m]. */
export const VIGANTS_TOLERANCE_M = 0.25;

export const RADIO_LINK_MISSIONS: readonly Mission<RadioLinkLabState>[] = [
  {
    id: 'u1-los-parcial-2017',
    title: 'Despejar el Parcial 2017',
    briefing: 'Sin mover el obstáculo de 120 m ni cambiar f, d o ΔN, elevá las torres hasta cumplir C₁ (K = 4/3, 100 % R₁) y C₂ (K = 4/5, 30 % R₁).',
    hint: 'Gobierna C₂: h_haz ≥ 120 + 61,32 + 0,3·22,36 ≈ 188 m. Con B = 100 m, A ≈ 276 m (o B ≈ 316 m con A = 60 m).',
    points: U1_MISSION_POINTS,
    startState: () => initialRadioLinkState('parcial-2017'),
    isAccomplished: (s) => untouchedLinkGeometry(s, 'parcial-2017') && evaluateRadioLinkState(s).clearance.isClear,
  },
  {
    id: 'u1-los-water-vigants',
    title: 'Rescate sobre el agua',
    briefing: 'Con la reflexión en agua activa, montá la antena de diversidad a la separación óptima de Vigants y recuperá el umbral de −90 dBm.',
    hint: 'Δh = λ·d/(4·h_A) = 0,04·50 000/(4·68) ≈ 7,35 m: corre la diferencia de camino λ/2 y convierte el nulo en un máximo.',
    points: U1_MISSION_POINTS,
    startState: () => initialRadioLinkState('water-2022'),
    isAccomplished: (s) => {
      if (!untouchedLinkGeometry(s, 'water-2022') || !s.waterReflection || !s.diversityEnabled) return false;
      const r = evaluateRadioLinkState(s);
      const vigants = r.multipath?.vigantsRecommendedDeltaHM ?? Number.NaN;
      return Math.abs(s.diversityOffsetM - vigants) <= VIGANTS_TOLERANCE_M && r.budget.isFeasible;
    },
  },
  {
    id: 'u1-los-desert',
    title: 'Tierra abultada en el desierto',
    briefing: 'Con ΔN = +40 N/km (K ≈ 0,80) dejá libre el 100 % de R₁ sobre el obstáculo con el K real del instante, sin tocar f, d ni ΔN.',
    hint: 'Z(K≈0,8) ≈ 39 m y R₁ ≈ 19 m a 8 GHz: el haz sobre el obstáculo debe superar ≈ 30 + 39 + 19 ≈ 89 m.',
    points: U1_MISSION_POINTS,
    startState: () => initialRadioLinkState('desert'),
    isAccomplished: (s) => untouchedLinkGeometry(s, 'desert') && evaluateRadioLinkState(s).currentClearanceRatioR1 >= 1,
  },
];

export const U1_MISSION_IDS: readonly string[] = [...IONOSPHERE_MISSIONS, ...RADIO_LINK_MISSIONS].map((m) => m.id);
