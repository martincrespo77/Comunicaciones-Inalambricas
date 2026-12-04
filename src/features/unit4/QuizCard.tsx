import { Badge } from '../../components/ui';

export interface QuizOption {
  readonly id: string;
  readonly label: string;
}

/**
 * Pregunta de opción única estilo tribunal: la primera respuesta queda fija (se reinicia por
 * sección), de modo que no se puede acertar probando todas las opciones.
 */
export function QuizCard({
  title,
  prompt,
  options,
  answer,
  correctId,
  explanation,
  onAnswer,
}: {
  title: string;
  prompt: string;
  options: readonly QuizOption[];
  answer: string | undefined;
  correctId: string;
  explanation: string;
  onAnswer: (optionId: string) => void;
}) {
  const answered = answer !== undefined;
  const correct = answer === correctId;
  const correctLabel = options.find((o) => o.id === correctId)?.label ?? correctId;
  return (
    <li className="rounded-lg border border-c3-edge bg-c3-bg/60 p-3" aria-label={title}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold text-slate-100">{title}</p>
        {answered && <Badge tone={correct ? 'emerald' : 'rose'}>{correct ? 'Correcto' : 'Incorrecto'}</Badge>}
      </div>
      <p className="mt-1 text-sm text-slate-300">{prompt}</p>
      <div role="group" aria-label={`Opciones: ${title}`} className="mt-2 flex flex-wrap gap-1">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            aria-pressed={answer === o.id}
            aria-disabled={answered}
            onClick={() => {
              if (!answered) onAnswer(o.id);
            }}
            className={`rounded-md border px-2 py-1 text-left text-xs font-medium ${
              answer === o.id ? 'border-cyan-400/70 bg-cyan-500/20 text-cyan-100' : 'border-c3-edge text-slate-300 hover:border-cyan-500/50'
            } ${answered ? 'cursor-default' : ''}`}
          >
            {o.label}
          </button>
        ))}
      </div>
      <p role="status" aria-live="polite" className={answered ? `mt-2 text-xs ${correct ? 'text-emerald-200' : 'text-rose-200'}` : 'sr-only'}>
        {answered ? `${correct ? 'Correcto.' : `Incorrecto: la respuesta es «${correctLabel}».`} ${explanation}` : ''}
      </p>
    </li>
  );
}
