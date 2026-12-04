import { useId, useMemo, useState } from 'react';
import { Badge, Panel, SegmentedControl } from '../../components/ui';
import { ORAL_EXAM_QUESTIONS, ORAL_QUESTION_TYPE_LABELS, type OralDefenseAttempt } from '../../data/oralExamBank';
import { normalizeOralText, type ExamUnit, type OralQuestion, type OralQuestionType } from '../../domain/exam/oralExam';
import { OralAnswerCard } from './OralAnswerCard';
import type { OralSpeechAdapter } from './speechAdapter';

type UnitFilter = 'all' | `${ExamUnit}`;
type TypeFilter = 'all' | OralQuestionType;

const UNIT_OPTIONS: readonly { readonly id: UnitFilter; readonly label: string }[] = [
  { id: 'all', label: 'Todas' },
  { id: '1', label: 'U1' },
  { id: '2', label: 'U2' },
  { id: '3', label: 'U3' },
  { id: '4', label: 'U4' },
];

const TYPE_OPTIONS: readonly { readonly id: TypeFilter; readonly label: string }[] = [
  { id: 'all', label: 'Todos' },
  ...(Object.entries(ORAL_QUESTION_TYPE_LABELS) as [OralQuestionType, string][]).map(([id, label]) => ({ id, label })),
];

/** Texto normalizado en el que busca el filtro (enunciado, fuente, puntos clave y respuesta modelo). */
const SEARCH_INDEX: ReadonlyMap<string, string> = new Map(
  ORAL_EXAM_QUESTIONS.map((q) => [q.id, normalizeOralText([q.prompt, q.sourceTag, ...q.keyPoints, q.modelAnswer].join(' '))]),
);

function matches(q: OralQuestion, unit: UnitFilter, type: TypeFilter, needle: string): boolean {
  return (unit === 'all' || String(q.unit) === unit) && (type === 'all' || q.type === type) && (needle === '' || (SEARCH_INDEX.get(q.id) ?? '').includes(needle));
}

/** Banco Real 2017–2025: filtros por unidad y tipo, búsqueda sin tildes y práctica con rúbrica. */
export function QuestionBankTab({
  speech,
  onPracticeEvaluated,
}: {
  speech: OralSpeechAdapter;
  onPracticeEvaluated: (attempt: OralDefenseAttempt) => void;
}) {
  const searchId = useId();
  const [unit, setUnit] = useState<UnitFilter>('all');
  const [type, setType] = useState<TypeFilter>('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const needle = normalizeOralText(search);
  const filtered = useMemo(() => ORAL_EXAM_QUESTIONS.filter((q) => matches(q, unit, type, needle)), [unit, type, needle]);
  const selected = ORAL_EXAM_QUESTIONS.find((q) => q.id === selectedId) ?? null;

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[2fr_3fr]">
      <Panel title="Banco Real 2017–2025" subtitle={`${ORAL_EXAM_QUESTIONS.length} preguntas de parciales, guía, apuntes, Telepuerto 602 y CABFRA`}>
        <div className="space-y-3">
          <SegmentedControl label="Filtrar por unidad" options={UNIT_OPTIONS} value={unit} onChange={setUnit} />
          <SegmentedControl label="Filtrar por tipo" options={TYPE_OPTIONS} value={type} onChange={setType} />
          <div className="space-y-1">
            <label htmlFor={searchId} className="text-sm text-slate-300">
              Buscar en el banco
            </label>
            <input
              id={searchId}
              type="search"
              value={search}
              maxLength={120}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="p. ej. difraccion, CABFRA, G/T"
              className="w-full rounded-md border border-c3-edge bg-c3-bg p-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>
          <p role="status" aria-live="polite" className="text-xs text-slate-400">
            {filtered.length} {filtered.length === 1 ? 'pregunta encontrada' : 'preguntas encontradas'}
          </p>
          <ul aria-label="Preguntas del banco" className="max-h-[32rem] space-y-2 overflow-y-auto pr-1">
            {filtered.map((q) => (
              <li key={q.id} className={`rounded-md border p-2 ${selectedId === q.id ? 'border-cyan-400/70 bg-cyan-500/5' : 'border-c3-edge'}`}>
                <div className="flex flex-wrap gap-1">
                  <Badge tone="slate">U{q.unit}</Badge>
                  <Badge tone="slate">{ORAL_QUESTION_TYPE_LABELS[q.type]}</Badge>
                  <Badge tone="amber">{q.sourceTag}</Badge>
                </div>
                <p className="mt-1 text-sm text-slate-200">{q.prompt}</p>
                <button
                  type="button"
                  onClick={() => setSelectedId(q.id)}
                  aria-pressed={selectedId === q.id}
                  aria-label={`Practicar: ${q.prompt}`}
                  className="mt-1 rounded-md border border-c3-edge px-2 py-0.5 text-xs text-cyan-200 hover:border-cyan-500/60"
                >
                  Practicar
                </button>
              </li>
            ))}
          </ul>
          {filtered.length === 0 && <p className="text-sm text-slate-400">No hay preguntas con esos filtros.</p>}
        </div>
      </Panel>
      <Panel title="Tarjeta de práctica" subtitle="Redactá o dictá tu respuesta y evaluala contra la rúbrica del tribunal">
        {selected ? (
          <OralAnswerCard key={selected.id} question={selected} speech={speech} allowEarlyReveal onEvaluated={(_, attempt) => onPracticeEvaluated(attempt)} />
        ) : (
          <p className="text-sm text-slate-400">Elegí una pregunta del banco con "Practicar".</p>
        )}
      </Panel>
    </div>
  );
}
