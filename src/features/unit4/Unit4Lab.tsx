import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { MissionPanel } from '../../components/MissionPanel';
import { RelatedFigures } from '../../components/RelatedFigures';
import { U4_FIGURES, U4_MISSIONS, initialUnit4State, resetUnit4Section, type Unit4LabState, type Unit4Section } from '../../data/unit4Scenarios';
import { useMissionProgress } from '../progress/useMissionProgress';
import { ArgentinaTimelineTab } from './ArgentinaTimelineTab';
import { CabfraArbiterTab } from './CabfraArbiterTab';
import { InternationalOrgsTab } from './InternationalOrgsTab';

type LabTab = 'cabfra' | 'argentina' | 'orgs';

const TABS: readonly { readonly id: LabTab; readonly label: string }[] = [
  { id: 'cabfra', label: 'CABFRA y arbitraje' },
  { id: 'argentina', label: 'Marco argentino y Dec. 764/2000' },
  { id: 'orgs', label: 'Organismos internacionales' },
];

const SECTION_TAB: Readonly<Record<Unit4Section, LabTab>> = { lookup: 'cabfra', arbiter: 'cabfra', audit: 'argentina', orgs: 'orgs' };

/**
 * Módulo 7 — Unidad 4. El avance de los desafíos vive aquí (las pestañas quedan montadas y ocultas)
 * y cada cambio acredita al instante las misiones cumplidas (la acreditación es idempotente).
 */
export function Unit4Lab() {
  const [tab, setTab] = useState<LabTab>('cabfra');
  const [state, setState] = useState<Unit4LabState>(() => initialUnit4State());
  const { completedMissionIds, onMissionCompleted } = useMissionProgress();
  const baseId = useId();
  const tabRefs = useRef<Partial<Record<LabTab, HTMLButtonElement | null>>>({});

  const advance = (next: Unit4LabState) => {
    setState(next);
    U4_MISSIONS.filter((m) => m.isAccomplished(next)).forEach(onMissionCompleted);
  };
  const reset = (section: Unit4Section) => setState((s) => resetUnit4Section(s, section));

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

  const panels: Readonly<Record<LabTab, () => ReactNode>> = {
    cabfra: () => (
      <CabfraArbiterTab
        state={state}
        onExplore={(ids) => advance({ ...state, exploredBandIds: [...new Set([...state.exploredBandIds, ...ids])] })}
        onAnswerCase={(id, verdict) => advance({ ...state, arbiterAnswers: { ...state.arbiterAnswers, [id]: verdict } })}
        onResetCases={() => reset('arbiter')}
      />
    ),
    argentina: () => (
      <ArgentinaTimelineTab
        state={state}
        onAnswer={(id, option) => advance({ ...state, auditAnswers: { ...state.auditAnswers, [id]: option } })}
        onReset={() => reset('audit')}
      />
    ),
    orgs: () => (
      <InternationalOrgsTab
        state={state}
        onAnswer={(id, answer) => advance({ ...state, orgAnswers: { ...state.orgAnswers, [id]: answer } })}
        onReset={() => reset('orgs')}
      />
    ),
  };

  return (
    <div className="space-y-4">
      <header>
        <h2 className="text-2xl font-bold text-slate-100">Unidad 4 — Regulación, UIT, ENACOM y CABFRA</h2>
        <p className="text-sm text-slate-400">
          Lectura del Cuadro de Atribución de Bandas de la República Argentina, arbitraje primario / secundario, marco regulatorio argentino y organismos internacionales.
        </p>
      </header>
      <div role="tablist" aria-label="Secciones de la Unidad 4" className="inline-flex flex-wrap gap-1 rounded-lg border border-c3-edge bg-c3-bg/70 p-1" onKeyDown={onKeyDown}>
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
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <MissionPanel
          title="Misiones de la Unidad 4"
          missions={U4_MISSIONS}
          state={state}
          onLoad={(next) => {
            reset(next.focus);
            setTab(SECTION_TAB[next.focus]);
          }}
          completedMissionIds={completedMissionIds}
          onMissionCompleted={onMissionCompleted}
        />
        <RelatedFigures assetIds={U4_FIGURES} />
      </div>
    </div>
  );
}
