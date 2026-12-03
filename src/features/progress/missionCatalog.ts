import { U1_MISSION_IDS } from '../../data/unit1Scenarios';
import { U2_MISSION_IDS } from '../../data/unit2Scenarios';

/**
 * Todas las misiones de laboratorio de la campaña (U1 + U2): base del porcentaje de progreso y
 * lista blanca con la que `ProgressProvider` sanea `completedMissionIds` leídos de localStorage.
 */
export const ALL_MISSION_IDS: readonly string[] = [...U1_MISSION_IDS, ...U2_MISSION_IDS];
