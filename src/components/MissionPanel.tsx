import { CheckCircle2, Target } from 'lucide-react';
import { useState } from 'react';
import type { Mission } from '../data/missions';
import { Badge, Panel } from './ui';

type Feedback = { readonly tone: 'success' | 'info' | 'pending'; readonly text: string };

const FEEDBACK_STYLES: Readonly<Record<Feedback['tone'], string>> = {
  success: 'border-emerald-500/50 bg-emerald-500/10 text-emerald-200',
  info: 'border-cyan-500/50 bg-cyan-500/10 text-cyan-200',
  pending: 'border-amber-500/50 bg-amber-500/10 text-amber-200',
};

/**
 * Panel de misiones genérico (U1, U2, ...): carga el escenario de partida y valida con el evaluador
 * puro. Es presentacional: el progreso llega por props (`completedMissionIds`) y la acreditación se
 * delega en `onMissionCompleted` (en las vistas, `useMissionProgress`).
 */
export function MissionPanel<TState>({
  title,
  missions,
  state,
  onLoad,
  completedMissionIds,
  onMissionCompleted,
}: {
  title: string;
  missions: readonly Mission<TState>[];
  state: TState;
  onLoad: (next: TState) => void;
  completedMissionIds: readonly string[];
  onMissionCompleted: (mission: Mission<TState>) => void;
}) {
  const [feedback, setFeedback] = useState<Readonly<Record<string, Feedback>>>({});
  const done = missions.filter((m) => completedMissionIds.includes(m.id)).length;

  const validate = (mission: Mission<TState>) => {
    const alreadyDone = completedMissionIds.includes(mission.id);
    let next: Feedback;
    if (!mission.isAccomplished(state)) {
      next = { tone: 'pending', text: `Todavía no. Pista: ${mission.hint}` };
    } else if (alreadyDone) {
      next = { tone: 'info', text: 'Condición cumplida. Misión ya completada: no suma puntos extra.' };
    } else {
      onMissionCompleted(mission);
      next = { tone: 'success', text: `¡Misión cumplida! +${mission.points} pts` };
    }
    setFeedback((f) => ({ ...f, [mission.id]: next }));
  };

  return (
    <Panel title={title} subtitle={`Completadas: ${done}/${missions.length}`}>
      <ol className="space-y-3">
        {missions.map((m) => {
          const completed = completedMissionIds.includes(m.id);
          const fb = feedback[m.id];
          return (
            <li key={m.id} className="rounded-lg border border-c3-edge bg-c3-bg/60 p-3" aria-label={`Misión: ${m.title}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-1 font-semibold text-slate-100">
                  {completed ? <CheckCircle2 className="h-4 w-4 text-emerald-400" aria-hidden="true" /> : <Target className="h-4 w-4 text-amber-300" aria-hidden="true" />}
                  {m.title}
                </p>
                <Badge tone={completed ? 'emerald' : 'slate'}>{completed ? 'Completada' : `${m.points} pts`}</Badge>
              </div>
              <p className="mt-1 text-sm text-slate-300">{m.briefing}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onLoad(m.startState());
                    setFeedback((f) => ({ ...f, [m.id]: { tone: 'info', text: 'Escenario cargado. Ajustá los controles y validá.' } }));
                  }}
                  aria-label={`Cargar escenario de la misión ${m.title}`}
                  className="rounded-md border border-c3-edge px-2 py-1 text-xs text-slate-200 hover:border-cyan-500/60"
                >
                  Cargar escenario
                </button>
                <button
                  type="button"
                  onClick={() => validate(m)}
                  aria-label={`Validar misión ${m.title}`}
                  className="rounded-md bg-cyan-500/20 px-2 py-1 text-xs font-medium text-cyan-100 ring-1 ring-cyan-400/60 hover:bg-cyan-500/30"
                >
                  Validar misión
                </button>
              </div>
              <p role="status" aria-live="polite" className={fb ? `mt-2 rounded-md border p-2 text-xs ${FEEDBACK_STYLES[fb.tone]}` : 'sr-only'}>
                {fb?.text ?? ''}
              </p>
            </li>
          );
        })}
      </ol>
    </Panel>
  );
}
