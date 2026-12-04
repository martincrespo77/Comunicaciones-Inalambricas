import { Badge, Panel } from '../../components/ui';
import {
  ANTECEDENTES_SOURCE_DOC,
  INTERNATIONAL_ORGS,
  ORG_ANSWER_OPTIONS,
  ORG_MATCH_CHALLENGES,
  correctOrgCount,
  type OrgAnswerId,
  type Unit4LabState,
} from '../../data/unit4Scenarios';
import { QuizCard } from './QuizCard';
import { ResetButton } from './ResetButton';

/** Pestaña 3: fichas comparativas de organismos y juego de emparejamiento de competencias. */
export function InternationalOrgsTab({
  state,
  onAnswer,
  onReset,
}: {
  state: Unit4LabState;
  onAnswer: (challengeId: string, answer: OrgAnswerId) => void;
  onReset: () => void;
}) {
  return (
    <div className="space-y-4">
      <Panel title="Organismos internacionales" subtitle="Fundación, sede y rol regulatorio o estandarizador">
        <div className="grid gap-3 md:grid-cols-2">
          {INTERNATIONAL_ORGS.map((o) => (
            <article key={o.id} aria-label={o.acronym} className="rounded-lg border border-c3-edge bg-c3-bg/60 p-3 text-sm">
              <h4 className="flex flex-wrap items-center gap-2 font-semibold text-slate-100">
                <Badge tone="cyan">{o.acronym}</Badge> {o.name}
              </h4>
              <dl className="mt-2 space-y-1">
                {(
                  [
                    ['Fundación', o.founded],
                    ['Sede', o.seat],
                    ['Rol', o.role],
                  ] as const
                ).map(([term, value]) => (
                  <div key={term}>
                    <dt className="text-xs text-slate-400">{term}</dt>
                    <dd className="text-slate-100">{value}</dd>
                  </div>
                ))}
              </dl>
              <ul className="mt-2 list-inside list-disc text-xs text-slate-300">
                {o.facts.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
        <p className="mt-2 text-xs text-slate-500">Fuente: {ANTECEDENTES_SOURCE_DOC}</p>
      </Panel>

      <Panel
        title="Emparejamiento de competencias"
        subtitle={`Aciertos: ${correctOrgCount(state)}/${ORG_MATCH_CHALLENGES.length}`}
        actions={<ResetButton label="Reiniciar emparejamiento" onClick={onReset} />}
      >
        <ol className="grid gap-3 lg:grid-cols-2">
          {ORG_MATCH_CHALLENGES.map((c, i) => (
            <QuizCard
              key={c.id}
              title={`Competencia ${i + 1}`}
              prompt={c.question}
              options={ORG_ANSWER_OPTIONS}
              answer={state.orgAnswers[c.id]}
              correctId={c.answer}
              explanation={c.justification}
              onAnswer={(id) => {
                const option = ORG_ANSWER_OPTIONS.find((o) => o.id === id);
                if (option) onAnswer(c.id, option.id);
              }}
            />
          ))}
        </ol>
      </Panel>
    </div>
  );
}
