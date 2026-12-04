import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { MissionPanel } from '../../components/MissionPanel';
import {
  ORAL_MISSIONS,
  initialOralState,
  resetOralSection,
  type OralDefenseAttempt,
  type OralSection,
  type OralSimulatorState,
} from '../../data/oralExamBank';
import type { RandomSource } from '../challenge/roundBuilder';
import { useMissionProgress } from '../progress/useMissionProgress';
import { BlindBoardTab } from './BlindBoardTab';
import { QuestionBankTab } from './QuestionBankTab';
import { createBrowserSpeechAdapter, type OralSpeechAdapter } from './speechAdapter';
import { TribunalTab } from './TribunalTab';

const TABS: readonly { readonly id: OralSection; readonly label: string }[] = [
  { id: 'tribunal', label: 'Mesa Oral (2 bolillas)' },
  { id: 'board', label: 'Pizarrón Mudo' },
  { id: 'bank', label: 'Banco Real 2017–2025' },
];

const MAX_TRACKED_DEFENSES = 50;

/**
 * Módulo 8 — Simulador de Examen Oral Final. El avance vive aquí (las pestañas quedan montadas y
 * ocultas); cada cambio de estado acredita las misiones cumplidas (la acreditación es idempotente).
 * `random` y `speechAdapter` son inyectables para tests deterministas.
 */
export function OralExamSimulator({ random = Math.random, speechAdapter }: { random?: RandomSource; speechAdapter?: OralSpeechAdapter }) {
  const [tab, setTab] = useState<OralSection>('tribunal');
  const [state, setState] = useState<OralSimulatorState>(() => initialOralState());
  const { completedMissionIds, onMissionCompleted } = useMissionProgress();
  const speech = useMemo(() => speechAdapter ?? createBrowserSpeechAdapter(), [speechAdapter]);
  const baseId = useId();
  const tabRefs = useRef<Partial<Record<OralSection, HTMLButtonElement | null>>>({});

  useEffect(() => {
    ORAL_MISSIONS.filter((m) => m.isAccomplished(state)).forEach(onMissionCompleted);
  }, [state, onMissionCompleted]);

  // Al salir del módulo se corta cualquier lectura en voz alta pendiente.
  useEffect(() => () => speech.stopSpeaking(), [speech]);

  const recordDefense = (attempt: OralDefenseAttempt) => setState((s) => ({ ...s, defenses: [...s.defenses, attempt].slice(-MAX_TRACKED_DEFENSES) }));

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const keys: Readonly<Record<string, number>> = { ArrowRight: 1, ArrowLeft: -1 };
    const step = keys[e.key];
    if (step === undefined) return;
    e.preventDefault();
    const idx = TABS.findIndex((t) => t.id === tab);
    const next = TABS[(idx + step + TABS.length) % TABS.length];
    if (!next) return;
    setTab(next.id);
    tabRefs.current[next.id]?.focus();
  };

  const panels: Readonly<Record<OralSection, () => ReactNode>> = {
    tribunal: () => (
      <TribunalTab
        random={random}
        speech={speech}
        onDefense={recordDefense}
        onTribunalCompleted={(avg) => setState((s) => ({ ...s, tribunalAverages: [...s.tribunalAverages, avg] }))}
      />
    ),
    board: () => (
      <BlindBoardTab onBoardCleared={(id) => setState((s) => (s.clearedBoardIds.includes(id) ? s : { ...s, clearedBoardIds: [...s.clearedBoardIds, id] }))} />
    ),
    bank: () => (
      <QuestionBankTab
        speech={speech}
        onPracticeEvaluated={(attempt) =>
          setState((s) => ({
            ...s,
            drilledQuestionIds: s.drilledQuestionIds.includes(attempt.questionId) ? s.drilledQuestionIds : [...s.drilledQuestionIds, attempt.questionId],
            defenses: [...s.defenses, attempt].slice(-MAX_TRACKED_DEFENSES),
          }))
        }
      />
    ),
  };

  return (
    <div className="space-y-4">
      <header>
        <p className="text-xs uppercase tracking-[0.2em] text-cyan-400">Módulo 8</p>
        <h2 className="text-2xl font-bold text-slate-100">Simulador de Examen Oral Final</h2>
        <p className="text-sm text-slate-400">
          Mesa del tribunal con 2 bolillas de unidades distintas, pizarrones mudos para señalar partes y el Banco Real 2017–2025 con rúbrica automática, autoevaluación y voz opcional.
        </p>
      </header>
      <div role="tablist" aria-label="Secciones del examen oral" className="inline-flex flex-wrap gap-1 rounded-lg border border-c3-edge bg-c3-bg/70 p-1" onKeyDown={onKeyDown}>
        {TABS.map((t) => (
          <button
            key={t.id}
            ref={(el) => {
              tabRefs.current[t.id] = el;
            }}
            type="button"
            role="tab"
            id={`${baseId}-tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`${baseId}-panel-${t.id}`}
            tabIndex={tab === t.id ? 0 : -1}
            onClick={() => setTab(t.id)}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
              tab === t.id ? 'bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-400/60' : 'text-slate-300 hover:bg-slate-700/40'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {TABS.map((t) => (
        <div key={t.id} role="tabpanel" id={`${baseId}-panel-${t.id}`} aria-labelledby={`${baseId}-tab-${t.id}`} hidden={tab !== t.id}>
          {panels[t.id]()}
        </div>
      ))}
      <MissionPanel
        title="Misiones del Examen Oral"
        missions={ORAL_MISSIONS}
        state={state}
        onLoad={(next) => {
          setState((s) => resetOralSection(s, next.focus));
          setTab(next.focus);
        }}
        completedMissionIds={completedMissionIds}
        onMissionCompleted={onMissionCompleted}
      />
    </div>
  );
}
