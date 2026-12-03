import { CheckCircle2, Gavel, RotateCcw, Trophy, XCircle } from 'lucide-react';
import { useCallback, useState } from 'react';
import { AssetThumbnail } from '../../components/AssetThumbnail';
import { Lightbox } from '../../components/Lightbox';
import { MathFormula } from '../../components/MathFormula';
import { Badge, Panel, Stat } from '../../components/ui';
import { findCourseAsset, type CourseAsset } from '../../data/courseAssets';
import { RECOGNITION_CHALLENGES, TOPIC_LABELS, type RecognitionChallenge } from '../../data/recognitionChallenges';
import { POINTS_PER_CORRECT_ANSWER, recordAnswer, recordRoundFinished } from '../progress/progressStore';
import { useProgress, useProgressStore } from '../progress/useProgress';
import { buildRound, type RandomSource } from './roundBuilder';

interface RoundState {
  readonly cases: readonly RecognitionChallenge[];
  readonly index: number;
  readonly selectedOptionId: string | null;
  readonly correctCount: number;
  readonly finished: boolean;
}

function newRound(random: RandomSource): RoundState {
  return { cases: buildRound(RECOGNITION_CHALLENGES, random), index: 0, selectedOptionId: null, correctCount: 0, finished: false };
}

export function RecognitionGame({ random = Math.random }: { random?: RandomSource }) {
  const store = useProgressStore();
  const progress = useProgress();
  const [round, setRound] = useState<RoundState>(() => newRound(random));
  const [openAsset, setOpenAsset] = useState<CourseAsset | null>(null);

  const current = round.cases[round.index];
  const answered = round.selectedOptionId !== null;
  const selected = current?.options.find((o) => o.id === round.selectedOptionId);

  const answer = useCallback(
    (optionId: string) => {
      if (!current || answered) return;
      const option = current.options.find((o) => o.id === optionId);
      if (!option) return;
      store.update((s) => recordAnswer(s, current.id, option.isCorrect));
      setRound((r) => ({ ...r, selectedOptionId: optionId, correctCount: r.correctCount + (option.isCorrect ? 1 : 0) }));
    },
    [answered, current, store],
  );

  const next = () => {
    if (round.index + 1 >= round.cases.length) {
      store.update((s) => recordRoundFinished(s, round.correctCount * POINTS_PER_CORRECT_ANSWER));
      setRound((r) => ({ ...r, finished: true }));
      return;
    }
    setRound((r) => ({ ...r, index: r.index + 1, selectedOptionId: null }));
  };

  const header = (
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="text-2xl font-bold text-slate-100">Desafío de Reconocimiento y Criterio Oral</h2>
        <p className="text-sm text-slate-400">Casos reales con devolución estilo tribunal. Cada acierto suma {POINTS_PER_CORRECT_ANSWER} puntos.</p>
      </div>
      <dl className="grid grid-cols-3 gap-2">
        <Stat label="Racha" value={progress.streak} tone="amber" />
        <Stat label="Mejor racha" value={progress.bestStreak} tone="emerald" />
        <Stat label="Mejor ronda" value={progress.bestRoundScore} />
      </dl>
    </header>
  );

  if (round.finished || !current) {
    const total = round.cases.length;
    return (
      <div className="space-y-4">
        {header}
        <Panel title={<span className="inline-flex items-center gap-2"><Trophy className="h-5 w-5 text-amber-300" aria-hidden="true" /> Ronda terminada</span>}>
          <p className="text-lg text-slate-100" data-testid="round-summary">
            Acertaste {round.correctCount} de {total} casos ({round.correctCount * POINTS_PER_CORRECT_ANSWER} puntos).
          </p>
          <p className="text-sm text-slate-400">
            {round.correctCount === total
              ? 'Tribunal: impecable. Defendiste cada criterio con fundamento físico.'
              : 'Tribunal: repasá las devoluciones de los casos fallados y volvé a intentarlo.'}
          </p>
          <button
            type="button"
            onClick={() => setRound(newRound(random))}
            className="mt-3 inline-flex items-center gap-2 rounded-md bg-cyan-500/20 px-4 py-2 text-cyan-100 ring-1 ring-cyan-400/60 hover:bg-cyan-500/30"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" /> Nueva ronda
          </button>
        </Panel>
      </div>
    );
  }

  const asset = current.relatedAssetId ? findCourseAsset(current.relatedAssetId) : undefined;

  return (
    <div className="space-y-4">
      {header}
      <div className="flex items-center gap-3 text-sm text-slate-400">
        <span data-testid="case-counter">
          Caso {round.index + 1} de {round.cases.length}
        </span>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-c3-edge" aria-hidden="true">
          <div className="h-full bg-cyan-400" style={{ width: `${(round.index / round.cases.length) * 100}%` }} />
        </div>
        <Badge tone="cyan">{TOPIC_LABELS[current.topic]}</Badge>
      </div>

      <Panel>
        <h3 className="text-lg font-semibold text-slate-100" data-testid="case-prompt">
          {current.prompt}
        </h3>
        <div role="group" aria-label="Opciones de respuesta" className="mt-3 grid gap-2">
          {current.options.map((o, i) => {
            const stateClass = !answered
              ? 'border-c3-edge hover:border-cyan-400/60'
              : o.isCorrect
                ? 'border-emerald-500/70 bg-emerald-500/10'
                : o.id === round.selectedOptionId
                  ? 'border-rose-500/70 bg-rose-500/10'
                  : 'border-c3-edge opacity-70';
            return (
              <button
                key={o.id}
                type="button"
                disabled={answered}
                onClick={() => answer(o.id)}
                className={`rounded-lg border bg-c3-bg/60 px-3 py-2 text-left text-sm text-slate-200 transition ${stateClass}`}
              >
                <span className="mr-2 font-mono text-cyan-300">{String.fromCharCode(65 + i)}.</span>
                {o.text}
              </button>
            );
          })}
        </div>

        {answered && selected && (
          <div className="mt-4 space-y-3" aria-live="polite" data-testid="tribunal-feedback">
            <p className={`flex items-center gap-2 text-base font-semibold ${selected.isCorrect ? 'text-emerald-300' : 'text-rose-300'}`}>
              {selected.isCorrect ? <CheckCircle2 aria-hidden="true" /> : <XCircle aria-hidden="true" />}
              {selected.isCorrect ? 'Tribunal: correcto.' : 'Tribunal: incorrecto.'}
            </p>
            <ul className="space-y-1 text-sm">
              {current.options.map((o) => (
                <li key={o.id} className={o.isCorrect ? 'text-emerald-200' : 'text-slate-400'}>
                  <strong>{o.isCorrect ? '✔ ' : '✘ '}</strong>
                  {o.explanation}
                </li>
              ))}
            </ul>
            <p className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-2 text-sm text-amber-100">
              <Gavel className="mt-0.5 h-4 w-4 flex-none text-amber-300" aria-hidden="true" />
              {current.tribunalTakeaway}
            </p>
            <div className="grid gap-3 md:grid-cols-[1fr_200px]">
              <div className="text-slate-100">
                {current.formulaTex && <MathFormula display tex={current.formulaTex} label="Fórmula relacionada" />}
                <p className="text-xs text-slate-500">Fuente: {current.source}</p>
              </div>
              {asset && <AssetThumbnail asset={asset} onOpen={setOpenAsset} compact />}
            </div>
            <button
              type="button"
              onClick={next}
              className="rounded-md bg-cyan-500/20 px-4 py-2 text-cyan-100 ring-1 ring-cyan-400/60 hover:bg-cyan-500/30"
            >
              {round.index + 1 >= round.cases.length ? 'Ver resultado' : 'Siguiente caso'}
            </button>
          </div>
        )}
      </Panel>
      {openAsset && <Lightbox asset={openAsset} onClose={() => setOpenAsset(null)} />}
    </div>
  );
}
