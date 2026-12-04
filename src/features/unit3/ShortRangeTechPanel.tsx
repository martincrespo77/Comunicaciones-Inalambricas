import { useState } from 'react';
import { Panel, SegmentedControl } from '../../components/ui';
import {
  SHORT_RANGE_TECHS,
  TECH_SELECTION_CASES,
  isTechCaseSolved,
  type NearFieldLabState,
  type ShortRangeTechId,
  type TechCaseId,
} from '../../data/unit3Scenarios';

const TECH_OPTIONS = SHORT_RANGE_TECHS.map((t) => ({ id: t.id, label: t.name }));

/** Comparador interactivo NFC / RFID / ZigBee / Bluetooth. */
export function TechComparator() {
  const [selected, setSelected] = useState<ShortRangeTechId>('nfc');
  const tech = SHORT_RANGE_TECHS.find((t) => t.id === selected) ?? SHORT_RANGE_TECHS[0];
  return (
    <Panel title="Comparador de tecnologías de corto alcance" subtitle="Alcance, tasa, acoplamiento y consumo">
      <SegmentedControl<ShortRangeTechId> label="Tecnología a comparar" options={TECH_OPTIONS} value={selected} onChange={setSelected} />
      {tech && (
        <dl className="mt-3 grid grid-cols-1 gap-x-4 gap-y-2 text-sm sm:grid-cols-2" aria-label={`Ficha de ${tech.name}`} data-testid="tech-sheet">
          {(
            [
              ['Estándar', tech.standard],
              ['Frecuencia', tech.frequency],
              ['Alcance', tech.range],
              ['Tasa de datos', tech.dataRate],
              ['Acoplamiento', tech.coupling],
              ['Topología', tech.topology],
              ['Alimentación', tech.power],
            ] as const
          ).map(([k, v]) => (
            <div key={k}>
              <dt className="text-xs text-slate-400">{k}</dt>
              <dd className="text-slate-100">{v}</dd>
            </div>
          ))}
          <div className="sm:col-span-2">
            <dt className="text-xs text-slate-400">Claves de examen</dt>
            <dd>
              <ul className="list-inside list-disc text-xs text-slate-300">
                {tech.keyFacts.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </dd>
          </div>
        </dl>
      )}
    </Panel>
  );
}

/** Desafío de selección tecnológica: 3 casos reales (estado en el lab para la misión `u3-nf-tech-match`). */
export function TechSelectionChallenge({
  state,
  onAnswer,
}: {
  state: NearFieldLabState;
  onAnswer: (caseId: TechCaseId, tech: ShortRangeTechId) => void;
}) {
  const solved = TECH_SELECTION_CASES.filter((c) => isTechCaseSolved(state, c.id)).length;
  return (
    <Panel title="Desafío de selección tecnológica" subtitle={`Casos resueltos: ${solved}/${TECH_SELECTION_CASES.length}`}>
      <ol className="space-y-3">
        {TECH_SELECTION_CASES.map((c) => {
          const answer = state.techAnswers[c.id];
          const ok = isTechCaseSolved(state, c.id);
          return (
            <li key={c.id} className="rounded-lg border border-c3-edge bg-c3-bg/60 p-3" aria-label={`Caso: ${c.title}`}>
              <p className="font-semibold text-slate-100">{c.title}</p>
              <p className="mt-1 text-sm text-slate-300">{c.scenario}</p>
              <p className="mt-1 text-xs text-slate-400">Criterios: {c.criteria.join(' · ')}</p>
              <div role="radiogroup" aria-label={`Tecnología para el caso ${c.title}`} className="mt-2 inline-flex flex-wrap gap-1 rounded-lg border border-c3-edge bg-c3-bg/70 p-1">
                {SHORT_RANGE_TECHS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    role="radio"
                    aria-checked={answer === t.id}
                    onClick={() => onAnswer(c.id, t.id)}
                    className={`rounded-md px-3 py-1 text-sm font-medium transition ${
                      answer === t.id ? 'bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-400/60' : 'text-slate-300 hover:bg-slate-700/40'
                    }`}
                  >
                    {t.name}
                  </button>
                ))}
              </div>
              <p
                role="status"
                aria-live="polite"
                className={answer ? `mt-2 rounded-md border p-2 text-xs ${ok ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-200' : 'border-amber-500/50 bg-amber-500/10 text-amber-200'}` : 'sr-only'}
              >
                {answer ? (ok ? `Correcto. ${c.rationale}` : 'No encaja: revisá alcance, consumo y si el dispositivo tiene batería.') : ''}
              </p>
            </li>
          );
        })}
      </ol>
    </Panel>
  );
}
