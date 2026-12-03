/**
 * Contrato común de las misiones de laboratorio (U1, U2, ...): el evaluador es una función pura
 * sobre el estado del laboratorio y toda la física se delega en `domain/physics`.
 */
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

/** Puntos por misión de laboratorio (se otorgan una sola vez). */
export const LAB_MISSION_POINTS = 25;
