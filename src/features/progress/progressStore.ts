import { TRACKED_VIEWS, isViewId, type ViewId } from '../navigation';

export const PROGRESS_STORAGE_KEY = 'operacion-espectro:progress:v1';
export const POINTS_PER_CORRECT_ANSWER = 10;
/** Puntos por defecto de una misión de laboratorio (se otorgan una sola vez por misión). */
export const DEFAULT_MISSION_POINTS = 25;

export interface ProgressState {
  readonly version: 1;
  readonly score: number;
  readonly streak: number;
  readonly bestStreak: number;
  readonly bestRoundScore: number;
  readonly roundsPlayed: number;
  readonly visitedViews: readonly ViewId[];
  /** Desafíos respondidos correctamente al menos una vez. */
  readonly masteredChallengeIds: readonly string[];
  /**
   * Misiones de laboratorio completadas (Paquete 2+). Retrocompatible: los registros v1
   * guardados antes de su existencia se leen como `[]`.
   */
  readonly completedMissionIds: readonly string[];
}

export const INITIAL_PROGRESS: ProgressState = {
  version: 1,
  score: 0,
  streak: 0,
  bestStreak: 0,
  bestRoundScore: 0,
  roundsPlayed: 0,
  visitedViews: [],
  masteredChallengeIds: [],
  completedMissionIds: [],
};

/** Almacenamiento mínimo requerido (compatible con window.localStorage). */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const MAX_SAFE_COUNTER = 1_000_000_000;

function sanitizeCounter(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return 0;
  return Math.min(Math.floor(value), MAX_SAFE_COUNTER);
}

function sanitizeIdList(value: unknown, isValid: (v: string) => boolean): string[] {
  if (!Array.isArray(value)) return [];
  const unique = new Set<string>();
  for (const item of value) {
    if (typeof item === 'string' && item.length <= 64 && isValid(item)) unique.add(item);
  }
  return [...unique];
}

const NO_KNOWN_IDS: ReadonlySet<string> = new Set();

/** Valida datos no confiables (localStorage puede estar corrupto o manipulado). */
export function parseProgress(
  raw: string | null,
  knownChallengeIds: ReadonlySet<string>,
  knownMissionIds: ReadonlySet<string> = NO_KNOWN_IDS,
): ProgressState {
  if (!raw) return INITIAL_PROGRESS;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return INITIAL_PROGRESS;
  }
  if (typeof data !== 'object' || data === null || (data as { version?: unknown }).version !== 1) {
    return INITIAL_PROGRESS;
  }
  const d = data as Record<string, unknown>;
  const streak = sanitizeCounter(d.streak);
  return {
    version: 1,
    score: sanitizeCounter(d.score),
    streak,
    bestStreak: Math.max(sanitizeCounter(d.bestStreak), streak),
    bestRoundScore: sanitizeCounter(d.bestRoundScore),
    roundsPlayed: sanitizeCounter(d.roundsPlayed),
    visitedViews: sanitizeIdList(d.visitedViews, isViewId) as ViewId[],
    masteredChallengeIds: sanitizeIdList(d.masteredChallengeIds, (id) => knownChallengeIds.has(id)),
    completedMissionIds: sanitizeIdList(d.completedMissionIds, (id) => knownMissionIds.has(id)),
  };
}

export function recordVisit(state: ProgressState, view: ViewId): ProgressState {
  if (!TRACKED_VIEWS.includes(view) || state.visitedViews.includes(view)) return state;
  return { ...state, visitedViews: [...state.visitedViews, view] };
}

export function recordAnswer(state: ProgressState, challengeId: string, isCorrect: boolean): ProgressState {
  if (!isCorrect) return { ...state, streak: 0 };
  const streak = state.streak + 1;
  return {
    ...state,
    score: state.score + POINTS_PER_CORRECT_ANSWER,
    streak,
    bestStreak: Math.max(state.bestStreak, streak),
    masteredChallengeIds: state.masteredChallengeIds.includes(challengeId)
      ? state.masteredChallengeIds
      : [...state.masteredChallengeIds, challengeId],
  };
}

export function recordRoundFinished(state: ProgressState, roundScore: number): ProgressState {
  return {
    ...state,
    roundsPlayed: state.roundsPlayed + 1,
    bestRoundScore: Math.max(state.bestRoundScore, sanitizeCounter(roundScore)),
  };
}

/**
 * Completa una misión sumando sus puntos una sola vez (idempotente: repetirla devuelve
 * el mismo estado, sin notificar ni duplicar puntaje). No altera la racha del desafío.
 */
export function recordMissionCompleted(state: ProgressState, missionId: string, points = DEFAULT_MISSION_POINTS): ProgressState {
  if (state.completedMissionIds.includes(missionId)) return state;
  return {
    ...state,
    score: Math.min(MAX_SAFE_COUNTER, state.score + sanitizeCounter(points)),
    completedMissionIds: [...state.completedMissionIds, missionId],
  };
}

/**
 * Progreso de campaña en partes iguales entre los componentes con contenido:
 * módulos visitados, desafíos dominados y (si `totalMissions > 0`) misiones de laboratorio.
 * Sin misiones conserva el reparto 50 % / 50 % del Paquete 1.
 */
export function campaignProgressPercent(state: ProgressState, totalChallenges: number, totalMissions = 0): number {
  const views = state.visitedViews.filter((v) => TRACKED_VIEWS.includes(v)).length / TRACKED_VIEWS.length;
  const mastered = totalChallenges > 0 ? Math.min(1, state.masteredChallengeIds.length / totalChallenges) : 0;
  const parts = [views, mastered];
  if (totalMissions > 0) parts.push(Math.min(1, state.completedMissionIds.length / totalMissions));
  return Math.round((parts.reduce((a, b) => a + b, 0) / parts.length) * 100);
}

type Listener = () => void;

/** Store observable compatible con useSyncExternalStore. */
export class ProgressStore {
  private state: ProgressState;
  private readonly listeners = new Set<Listener>();
  private readonly storage: KeyValueStorage | null;

  constructor(storage: KeyValueStorage | null, knownChallengeIds: ReadonlySet<string>, knownMissionIds: ReadonlySet<string> = NO_KNOWN_IDS) {
    this.storage = storage;
    let raw: string | null = null;
    try {
      raw = storage?.getItem(PROGRESS_STORAGE_KEY) ?? null;
    } catch {
      raw = null; // almacenamiento bloqueado (modo privado, políticas)
    }
    this.state = parseProgress(raw, knownChallengeIds, knownMissionIds);
  }

  readonly subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  readonly getSnapshot = (): ProgressState => this.state;

  update(transition: (s: ProgressState) => ProgressState): void {
    const next = transition(this.state);
    if (next === this.state) return;
    this.state = next;
    try {
      this.storage?.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Sin persistencia disponible: el progreso sigue en memoria.
    }
    this.listeners.forEach((l) => l());
  }
}
