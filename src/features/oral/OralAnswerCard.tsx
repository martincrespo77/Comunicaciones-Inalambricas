import { CheckCircle2, Mic, MicOff, Volume2, XCircle } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { MathFormula } from '../../components/MathFormula';
import { RelatedFigures } from '../../components/RelatedFigures';
import { Badge } from '../../components/ui';
import { ORAL_QUESTION_TYPE_LABELS, type OralDefenseAttempt } from '../../data/oralExamBank';
import { evaluateOralResponse, type OralEvaluationResult, type OralQuestion } from '../../domain/exam/oralExam';
import { GRADE_LABELS, GRADE_TONES } from './gradeLabels';
import { ORAL_SPEECH_LANG, type OralSpeechAdapter } from './speechAdapter';

const joinText = (base: string, addition: string) => [base.trimEnd(), addition.trim()].filter((p) => p.length > 0).join(' ');

/**
 * Tarjeta de defensa oral: enunciado, lectura en voz alta, dictado (con fallback a texto), rúbrica
 * automática por puntos clave, autoevaluación de matices y respuesta modelo con fórmula y figura.
 * Toda la corrección se delega en `evaluateOralResponse` (dominio puro).
 */
export function OralAnswerCard({
  question,
  speech,
  onEvaluated,
  allowEarlyReveal = false,
}: {
  question: OralQuestion;
  speech: OralSpeechAdapter;
  onEvaluated: (evaluation: OralEvaluationResult, attempt: OralDefenseAttempt) => void;
  /** Permite revelar la respuesta modelo antes de evaluar (práctica libre del banco). */
  allowEarlyReveal?: boolean;
}) {
  const baseId = useId();
  const [response, setResponse] = useState('');
  const [evaluatedText, setEvaluatedText] = useState<string | null>(null);
  const [selfChecked, setSelfChecked] = useState<readonly number[]>([]);
  const [listening, setListening] = useState(false);
  const [usedVoice, setUsedVoice] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const releaseRef = useRef<(() => void) | null>(null);
  const dictationBaseRef = useRef('');

  // Al desmontar (cambio de pregunta o de vista) se libera el micrófono y se corta la lectura.
  useEffect(
    () => () => {
      releaseRef.current?.();
      releaseRef.current = null;
      speech.stopSpeaking();
    },
    [speech],
  );

  const evaluation = evaluatedText === null ? null : evaluateOralResponse(question, evaluatedText, selfChecked);
  const keywordMatched = evaluatedText === null ? [] : evaluateOralResponse(question, evaluatedText).matchedIndices;

  const report = (text: string, checked: readonly number[]) => {
    const result = evaluateOralResponse(question, text, checked);
    onEvaluated(result, {
      questionId: question.id,
      hasResponse: text.trim().length > 0,
      usedVoice,
      selfCheckedCount: checked.length,
      coveragePercent: result.coveragePercent,
    });
  };

  const evaluate = () => {
    const text = response;
    const autoMatched = new Set(evaluateOralResponse(question, text).matchedIndices);
    // La autoevaluación solo conserva los puntos que las palabras clave no detectaron.
    const checked = selfChecked.filter((i) => !autoMatched.has(i));
    setEvaluatedText(text);
    setSelfChecked(checked);
    report(text, checked);
  };

  const toggleSelfCheck = (index: number) => {
    if (evaluatedText === null) return;
    const next = selfChecked.includes(index) ? selfChecked.filter((i) => i !== index) : [...selfChecked, index].sort((a, b) => a - b);
    setSelfChecked(next);
    report(evaluatedText, next);
  };

  const startDictation = () => {
    setVoiceError(null);
    dictationBaseRef.current = response;
    setListening(true);
    releaseRef.current = speech.startListening({
      lang: ORAL_SPEECH_LANG,
      onTranscript: (text) => {
        if (text.length === 0) return;
        setUsedVoice(true);
        setResponse(joinText(dictationBaseRef.current, text));
      },
      onError: (message) => setVoiceError(message),
      onEnd: () => {
        releaseRef.current = null;
        setListening(false);
      },
    });
  };

  const stopDictation = () => {
    speech.stopListening();
    releaseRef.current?.();
    releaseRef.current = null;
    setListening(false);
  };

  const showModel = evaluation !== null || revealed;
  const responseId = `${baseId}-response`;

  return (
    <article className="space-y-3 rounded-xl border border-c3-edge bg-c3-bg/60 p-4" aria-labelledby={`${baseId}-prompt`}>
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="amber">Fuente: {question.sourceTag}</Badge>
        <Badge tone="slate">Unidad {question.unit}</Badge>
        <Badge tone="slate">{ORAL_QUESTION_TYPE_LABELS[question.type]}</Badge>
      </div>
      <p id={`${baseId}-prompt`} className="text-base font-medium text-slate-100">
        {question.prompt}
      </p>

      <div className="flex flex-wrap items-center gap-2">
        {speech.synthesisSupported && (
          <button type="button" onClick={() => speech.speak(question.prompt)} className="inline-flex items-center gap-1 rounded-md border border-c3-edge px-2 py-1 text-xs text-slate-200 hover:border-cyan-500/60">
            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" /> Leer pregunta
          </button>
        )}
        {speech.recognitionSupported &&
          (listening ? (
            <button type="button" onClick={stopDictation} className="inline-flex items-center gap-1 rounded-md bg-rose-500/20 px-2 py-1 text-xs font-medium text-rose-100 ring-1 ring-rose-400/60">
              <MicOff className="h-3.5 w-3.5" aria-hidden="true" /> Detener micrófono
            </button>
          ) : (
            <button type="button" onClick={startDictation} className="inline-flex items-center gap-1 rounded-md border border-c3-edge px-2 py-1 text-xs text-slate-200 hover:border-cyan-500/60">
              <Mic className="h-3.5 w-3.5" aria-hidden="true" /> Dictar por voz
            </button>
          ))}
        {!speech.recognitionSupported && (
          <p role="note" className="text-xs text-slate-400">
            Tu navegador no ofrece dictado por voz: escribí tu respuesta en el cuadro de texto (la evaluación es la misma).
          </p>
        )}
      </div>
      <p role="status" aria-live="polite" className={listening ? 'text-xs text-rose-200' : 'sr-only'}>
        {listening ? 'Escuchando… hablá con claridad y tocá "Detener micrófono" al terminar.' : ''}
      </p>
      {voiceError && (
        <p role="alert" className="rounded-md border border-amber-500/50 bg-amber-500/10 p-2 text-xs text-amber-200">
          {voiceError}
        </p>
      )}

      <div className="space-y-1">
        <label htmlFor={responseId} className="text-sm text-slate-300">
          Tu respuesta oral
        </label>
        <textarea
          id={responseId}
          value={response}
          onChange={(e) => setResponse(e.target.value)}
          rows={4}
          maxLength={4000}
          className="w-full rounded-md border border-c3-edge bg-c3-bg p-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
          placeholder="Respondé como si estuvieras frente al tribunal: definí, nombrá las magnitudes y cerrá con el criterio."
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={evaluate} className="rounded-md bg-cyan-500/20 px-3 py-1.5 text-sm font-medium text-cyan-100 ring-1 ring-cyan-400/60 hover:bg-cyan-500/30">
          Evaluar respuesta
        </button>
        {allowEarlyReveal && evaluation === null && (
          <button type="button" onClick={() => setRevealed((r) => !r)} aria-expanded={revealed} className="rounded-md border border-c3-edge px-3 py-1.5 text-sm text-slate-200 hover:border-cyan-500/60">
            {revealed ? 'Ocultar respuesta modelo' : 'Revelar respuesta modelo'}
          </button>
        )}
      </div>

      {evaluation && (
        <section aria-label="Devolución del tribunal" className="space-y-2 rounded-lg border border-c3-edge bg-c3-panel/70 p-3">
          <p role="status" aria-live="polite" className="flex flex-wrap items-center gap-2 text-sm text-slate-200">
            <span>
              Cobertura de puntos clave: <span className="font-mono text-cyan-300">{evaluation.coveragePercent.toLocaleString('es-AR')} %</span>
            </span>
            <Badge tone={GRADE_TONES[evaluation.grade]}>Veredicto: {GRADE_LABELS[evaluation.grade]}</Badge>
          </p>
          <fieldset>
            <legend className="text-xs uppercase tracking-wide text-slate-400">Puntos clave (autoevaluá los matices que dijiste con otras palabras)</legend>
            <ul className="mt-1 space-y-1">
              {question.keyPoints.map((point, i) => {
                const auto = keywordMatched.includes(i);
                const covered = evaluation.matchedIndices.includes(i);
                const inputId = `${baseId}-kp-${i}`;
                return (
                  <li key={inputId} className="flex items-start gap-2 text-sm">
                    <input
                      id={inputId}
                      type="checkbox"
                      checked={covered}
                      disabled={auto}
                      onChange={() => toggleSelfCheck(i)}
                      className="mt-1 accent-emerald-400"
                    />
                    <label htmlFor={inputId} className={covered ? 'text-emerald-200' : 'text-slate-300'}>
                      {covered ? <CheckCircle2 className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" /> : <XCircle className="mr-1 inline h-3.5 w-3.5 text-rose-300" aria-hidden="true" />}
                      {point}
                      <span className="sr-only">{auto ? ' (detectado en tu respuesta)' : covered ? ' (autoevaluado)' : ' (faltante)'}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </fieldset>
        </section>
      )}

      {showModel && (
        <section aria-label="Respuesta modelo" className="space-y-2 rounded-lg border border-emerald-600/40 bg-emerald-500/5 p-3">
          <h4 className="text-sm font-semibold text-emerald-200">Respuesta modelo</h4>
          <p className="text-sm text-slate-200">{question.modelAnswer}</p>
          {question.formulaLatex && <MathFormula tex={question.formulaLatex} display label="Fórmula de la respuesta modelo" className="text-slate-100" />}
        </section>
      )}
      {showModel && question.relatedAssetId && <RelatedFigures assetIds={[question.relatedAssetId]} title="Figura relacionada del curso" />}
    </article>
  );
}
