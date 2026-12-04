import { useState } from 'react';
import { Badge, Panel } from '../../components/ui';
import {
  ANTECEDENTES_SOURCE_DOC,
  ARGENTINA_TIMELINE,
  DEC764_AUDIT_CASES,
  DEC764_REGULATIONS,
  ENACOM_QUESTION,
  correctAuditCount,
  type RegulationId,
  type Unit4LabState,
} from '../../data/unit4Scenarios';
import { QuizCard } from './QuizCard';
import { ResetButton } from './ResetButton';

const REGULATION_OPTIONS = DEC764_REGULATIONS.map((r) => ({ id: r.id, label: r.shortName }));

function ChoiceButton({ selected, label, onClick }: { selected: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`rounded-md border px-2 py-1 text-left text-xs font-medium ${
        selected ? 'border-cyan-400/70 bg-cyan-500/20 text-cyan-100' : 'border-c3-edge text-slate-300 hover:border-cyan-500/50'
      }`}
    >
      {label}
    </button>
  );
}

/** Pestaña 2: línea de tiempo del marco argentino y auditoría del Decreto 764/2000. */
export function ArgentinaTimelineTab({
  state,
  onAnswer,
  onReset,
}: {
  state: Unit4LabState;
  onAnswer: (caseId: string, optionId: string) => void;
  onReset: () => void;
}) {
  const [milestoneId, setMilestoneId] = useState('entel');
  const [regulationId, setRegulationId] = useState<RegulationId>('licencias');
  const milestone = ARGENTINA_TIMELINE.find((m) => m.id === milestoneId) ?? ARGENTINA_TIMELINE[0];
  const regulation = DEC764_REGULATIONS.find((r) => r.id === regulationId) ?? DEC764_REGULATIONS[0];

  return (
    <div className="space-y-4">
      <Panel title="Línea de tiempo del marco regulatorio argentino" subtitle="De ENTel a ENACOM: elegí un hito">
        <ol className="flex flex-wrap gap-1" aria-label="Hitos regulatorios en orden cronológico">
          {ARGENTINA_TIMELINE.map((m) => (
            <li key={m.id}>
              <ChoiceButton selected={m.id === milestoneId} label={`${m.period} · ${m.norm}`} onClick={() => setMilestoneId(m.id)} />
            </li>
          ))}
        </ol>
        {milestone && (
          <section aria-live="polite" aria-label="Detalle del hito" data-testid="milestone-detail" className="mt-3 rounded-lg border border-c3-edge bg-c3-bg/60 p-3 text-sm">
            <p className="font-semibold text-slate-100">{milestone.title}</p>
            <p className="text-xs text-cyan-300">
              {milestone.norm} · {milestone.period}
            </p>
            <p className="mt-2 text-slate-200">{milestone.summary}</p>
            <ul className="mt-2 list-inside list-disc text-xs text-slate-300">
              {milestone.keyPoints.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </section>
        )}
        <p className="mt-2 text-xs text-slate-500">Fuente: {ANTECEDENTES_SOURCE_DOC}</p>
      </Panel>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Panel title="Los 4 Reglamentos del Decreto 764/2000" subtitle="Explorá cada anexo antes de auditar">
          <div role="group" aria-label="Reglamentos del Decreto 764/2000" className="flex flex-wrap gap-1">
            {DEC764_REGULATIONS.map((r) => (
              <ChoiceButton key={r.id} selected={r.id === regulationId} label={`${r.annex}: ${r.shortName}`} onClick={() => setRegulationId(r.id)} />
            ))}
          </div>
          {regulation && (
            <section aria-live="polite" aria-label="Detalle del reglamento" data-testid="regulation-detail" className="mt-3 rounded-lg border border-c3-edge bg-c3-bg/60 p-3 text-sm">
              <p className="flex flex-wrap items-center gap-2 font-semibold text-slate-100">
                <Badge tone="cyan">{regulation.annex}</Badge> {regulation.name}
              </p>
              <p className="mt-2 text-slate-200">{regulation.purpose}</p>
              <ul className="mt-2 list-inside list-disc text-xs text-slate-300">
                {regulation.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </section>
          )}
        </Panel>

        <Panel
          title="Auditor del Decreto 764/2000"
          subtitle={`Aciertos: ${correctAuditCount(state)}/${DEC764_AUDIT_CASES.length + 1}`}
          actions={<ResetButton label="Reiniciar auditoría" onClick={onReset} />}
        >
          <ol className="space-y-3">
            {DEC764_AUDIT_CASES.map((c, i) => (
              <QuizCard
                key={c.id}
                title={`Expediente ${i + 1}`}
                prompt={c.situation}
                options={REGULATION_OPTIONS}
                answer={state.auditAnswers[c.id]}
                correctId={c.answer}
                explanation={c.justification}
                onAnswer={(id) => onAnswer(c.id, id)}
              />
            ))}
            <QuizCard
              title="Rol de ENACOM"
              prompt={ENACOM_QUESTION.question}
              options={ENACOM_QUESTION.options}
              answer={state.auditAnswers[ENACOM_QUESTION.id]}
              correctId={ENACOM_QUESTION.correctOptionId}
              explanation={ENACOM_QUESTION.justification}
              onAnswer={(id) => onAnswer(ENACOM_QUESTION.id, id)}
            />
          </ol>
        </Panel>
      </div>
    </div>
  );
}
