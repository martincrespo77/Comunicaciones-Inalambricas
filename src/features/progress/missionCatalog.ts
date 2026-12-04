import { ORAL_MISSION_IDS } from '../../data/oralExamBank';
import { U1_MISSION_IDS } from '../../data/unit1Scenarios';
import { U2_MISSION_IDS } from '../../data/unit2Scenarios';
import { U3_MISSION_IDS } from '../../data/unit3Scenarios';
import { U4_MISSION_IDS } from '../../data/unit4Scenarios';

export { ORAL_MISSION_IDS, U4_MISSION_IDS };

/**
 * Todas las misiones de la campaña (U1 + U2 + U3 + U4 + Examen Oral): base del porcentaje de progreso y
 * lista blanca con la que `ProgressProvider` sanea `completedMissionIds` leídos de localStorage.
 */
export const ALL_MISSION_IDS: readonly string[] = [...U1_MISSION_IDS, ...U2_MISSION_IDS, ...U3_MISSION_IDS, ...U4_MISSION_IDS, ...ORAL_MISSION_IDS];
