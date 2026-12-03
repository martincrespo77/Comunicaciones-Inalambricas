import { useCallback } from 'react';
import type { Mission } from '../../data/missions';
import { recordMissionCompleted } from './progressStore';
import { useProgress, useProgressStore } from './useProgress';

export interface MissionProgressBinding {
  readonly completedMissionIds: readonly string[];
  readonly onMissionCompleted: (mission: Pick<Mission<unknown>, 'id' | 'points'>) => void;
}

/** Conecta un `MissionPanel` (presentacional) con el progreso persistido de la campaña. */
export function useMissionProgress(): MissionProgressBinding {
  const progress = useProgress();
  const store = useProgressStore();
  const onMissionCompleted = useCallback(
    (mission: Pick<Mission<unknown>, 'id' | 'points'>) => store.update((s) => recordMissionCompleted(s, mission.id, mission.points)),
    [store],
  );
  return { completedMissionIds: progress.completedMissionIds, onMissionCompleted };
}
