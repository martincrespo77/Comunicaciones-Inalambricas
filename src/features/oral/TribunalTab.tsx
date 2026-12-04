import { Dices, Gavel } from 'lucide-react';
import { useState } from 'react';
import { Badge, Panel } from '../../components/ui';
import { EXAM_BOLILLAS, ORAL_EXAM_QUESTIONS, QUESTIONS_PER_BOLILLA, type OralDefenseAttempt } from '../../data/oralExamBank';
import {
  computeTribunalScore,
  drawExamBolillas,
  selectQuestionsForBolillas,
  type Bolilla,
  type OralEvaluationResult,
  type OralQuestion,
} from '../../domain/exam/oralExam';
import type { RandomSource } from '../challenge/roundBuilder';
import { GRADE_LABELS, GRADE_TONES } from './gradeLabels';
import { OralAnswerCard } from './OralAnswerCard';
import type { OralSpeechAdapter } from './speechAdapter';

interface Mesa {
  readonly bolillas: readonly Bolilla[];
  readonly questions: readonly OralQuestion[];
  readonly index: number;
  readonly evaluations: Readonly<Record<string, OralEvaluationResult>>;
  readonly finished: boolean;
}

/**
 * Mesa del tribunal: sorteo de 2 bolillas de unidades distintas, 2 preguntas por bolilla y acta final
 * con la nota de `computeTribunalScore`.
 */
export function TribunalTab({
  random,
  speech,
  onTribunalCompleted,
  onDefense,
}: {
  random: RandomSource;
  speech: OralSpeechAdapter;
  onTribunalCompleted: (averagePercent: number) => void;
  onDefense: (attempt: OralDefenseAttempt) => void;
}) {
  const [mesa, setMesa] = useState<Mesa | null>(null);

  const draw = () => {
    const bolillas = drawExamBolillas(EXAM_BOLILLAS, random);
    const questions = selectQuestionsForBolillas(ORAL_EXAM_QUESTIONS, bolillas.map((b) => b.id), QUESTIONS_PER_BOLILLA, random);
    setMesa({ bolillas, questions, index: 0, evaluations: {}, finished: false });
  };

  return (
    <div className="space-y-4">
      <Panel
        title="Mesa oral del tribunal"
        subtitle="Se sortean 2 bolillas de unidades distintas y se toman 2 preguntas de cada una, como en el final FIE."
        actions={
          <button type="button" onClick={draw} className="inline-flex items-center gap-1 rounded-md bg-cyan-500/20 px-3 py-1.5 text-sm font-medium text-cyan-100 ring-1 ring-cyan-400/60 hover:bg-cyan-500/30">
            <Dices className="h-4 w-4" aria-hidden="true" /> Sortear 2 bolillas
          </button>
        }
      >
        {mesa ? (
          <ul aria-label="Bolillas sorteadas" className="grid gap-3 md:grid-cols-2">
            {mesa.bolillas.map((b) => (
              <li key={b.id} aria-label={`Bolilla ${b.id}: ${b.title}`} className="rounded-lg border border-c3-edge bg-c3-bg/60 p-3">
                <p className="text-xs uppercase tracking-wide text-cyan-300">
                  Bolilla {b.id} · {b.subtitle}
                </p>
                <p className="font-semibold text-slate-100">{b.title}</p>
                <ul className="mt-1 list-inside list-disc text-xs text-slate-400">
                  {b.topics.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-400">Todavía no sorteaste. Tocá "Sortear 2 bolillas" para sentarte frente al tribunal.</p>
        )}
      </Panel>

      {mesa && !mesa.finished && <MesaInProgress mesa={mesa} speech={speech} onChange={setMesa} onDefense={onDefense} onFinish={onTribunalCompleted} />}
      {mesa?.finished && <Acta mesa={mesa} onRedraw={draw} />}
    </div>
  );
}

function MesaInProgress({
  mesa,
  speech,
  onChange,
  onDefense,
  onFinish,
}: {
  mesa: Mesa;
  speech: OralSpeechAdapter;
  onChange: (next: Mesa) => void;
  onDefense: (attempt: OralDefenseAttempt) => void;
  onFinish: (averagePercent: number) => void;
}) {
  const current = mesa.questions[mesa.index];
  if (!current) return null;
  const evaluated = mesa.evaluations[current.id] !== undefined;
  const isLast = mesa.index === mesa.questions.length - 1;

  const next = () => {
    if (!isLast) {
      onChange({ ...mesa, index: mesa.index + 1 });
      return;
    }
    const score = computeTribunalScore(mesa.questions.map((q) => mesa.evaluations[q.id]).filter((e): e is OralEvaluationResult => e !== undefined));
    onChange({ ...mesa, finished: true });
    onFinish(score.averagePercent);
  };

  return (
    <Panel title={`Pregunta ${mesa.index + 1} de ${mesa.questions.length}`} subtitle={`Bolilla ${current.bolillaId}`}>
      <OralAnswerCard
        key={current.id}
        question={current}
        speech={speech}
        onEvaluated={(evaluation, attempt) => {
          onChange({ ...mesa, evaluations: { ...mesa.evaluations, [current.id]: evaluation } });
          onDefense(attempt);
        }}
      />
      <div className="mt-3 flex justify-end">
        <button
          type="button"
          onClick={next}
          disabled={!evaluated}
          className="rounded-md bg-emerald-500/20 px-3 py-1.5 text-sm font-medium text-emerald-100 ring-1 ring-emerald-400/60 hover:bg-emerald-500/30 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isLast ? 'Cerrar mesa y ver acta' : 'Siguiente pregunta'}
        </button>
      </div>
      {!evaluated && <p className="mt-1 text-right text-xs text-slate-500">Evaluá la respuesta para avanzar.</p>}
    </Panel>
  );
}

function Acta({ mesa, onRedraw }: { mesa: Mesa; onRedraw: () => void }) {
  const all = mesa.questions.map((q) => mesa.evaluations[q.id]).filter((e): e is OralEvaluationResult => e !== undefined);
  const score = computeTribunalScore(all);
  return (
    <Panel title="Acta del Tribunal" subtitle={`${score.passedCount} de ${score.totalCount} respuestas aprobadas`}>
      <section aria-label="Acta del Tribunal" className="space-y-3">
        <p className="flex flex-wrap items-center gap-2 text-lg text-slate-100">
          <Gavel className="h-5 w-5 text-amber-300" aria-hidden="true" />
          Nota final: <span className="font-mono text-cyan-300">{score.averagePercent.toLocaleString('es-AR')} %</span>
          <Badge tone={GRADE_TONES[score.finalGrade]}>{GRADE_LABELS[score.finalGrade]}</Badge>
        </p>
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Desglose por bolilla</caption>
          <thead className="text-xs uppercase text-slate-400">
            <tr>
              <th scope="col">Bolilla</th>
              <th scope="col">Promedio</th>
              <th scope="col">Veredicto</th>
            </tr>
          </thead>
          <tbody>
            {mesa.bolillas.map((b) => {
              const partial = computeTribunalScore(mesa.questions.filter((q) => q.bolillaId === b.id).map((q) => mesa.evaluations[q.id]).filter((e): e is OralEvaluationResult => e !== undefined));
              return (
                <tr key={b.id} className="border-t border-c3-edge text-slate-200">
                  <th scope="row" className="py-1 font-normal">
                    Bolilla {b.id}: {b.title}
                  </th>
                  <td className="font-mono">{partial.averagePercent.toLocaleString('es-AR')} %</td>
                  <td>{GRADE_LABELS[partial.finalGrade]}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <button type="button" onClick={onRedraw} className="rounded-md bg-cyan-500/20 px-3 py-1.5 text-sm font-medium text-cyan-100 ring-1 ring-cyan-400/60 hover:bg-cyan-500/30">
          Sortear nueva mesa
        </button>
      </section>
    </Panel>
  );
}
