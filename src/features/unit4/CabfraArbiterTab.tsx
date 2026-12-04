import { Panel } from '../../components/ui';
import { ARBITER_CASES, VERDICT_LABELS, correctArbiterCount, findCabfraBand, resolveArbiterCase, type Unit4LabState } from '../../data/unit4Scenarios';
import type { ArbitrationVerdict } from '../../domain/regulation/unit4Regulation';
import { ArbitrationSimulator } from './ArbitrationSimulator';
import { CabfraExplorer } from './CabfraExplorer';
import { QuizCard } from './QuizCard';
import { ResetButton } from './ResetButton';

/** Pestaña 1: explorador H1/H2, simulador de arbitraje y casos tipo examen oral. */
export function CabfraArbiterTab({
  state,
  onExplore,
  onAnswerCase,
  onResetCases,
}: {
  state: Unit4LabState;
  onExplore: (bandIds: readonly string[]) => void;
  onAnswerCase: (caseId: string, verdict: ArbitrationVerdict) => void;
  onResetCases: () => void;
}) {
  return (
    <div className="space-y-4">
      <CabfraExplorer state={state} onExplore={onExplore} />
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <ArbitrationSimulator />
        <Panel
          title="Casos de examen oral"
          subtitle={`Aciertos: ${correctArbiterCount(state)}/${ARBITER_CASES.length}`}
          actions={<ResetButton label="Reiniciar casos de arbitraje" onClick={onResetCases} />}
        >
          <ol className="space-y-3">
            {ARBITER_CASES.map((c) => {
              const band = findCabfraBand(c.bandId);
              return (
                <QuizCard
                  key={c.id}
                  title={c.title}
                  prompt={`${c.scenario} [${band.connector} · ${band.bandLabel}] ${c.question}`}
                  options={c.options.map((v) => ({ id: v, label: VERDICT_LABELS[v] }))}
                  answer={state.arbiterAnswers[c.id]}
                  correctId={c.expectedVerdict}
                  explanation={`${c.examExplanation} Norma: ${resolveArbiterCase(c).legalRule}`}
                  onAnswer={(id) => {
                    const verdict = c.options.find((v) => v === id);
                    if (verdict) onAnswerCase(c.id, verdict);
                  }}
                />
              );
            })}
          </ol>
        </Panel>
      </div>
    </div>
  );
}
