import { useId, useState } from 'react';
import { Badge, Panel, SegmentedControl } from '../../components/ui';
import { BLIND_BOARDS } from '../../data/oralExamBank';
import { evaluateBlindBoardAttempt, type BlindBoardAttemptResult, type BlindBoardDiagram } from '../../domain/exam/oralExam';
import { BlindBoardSvg, type MarkerVerdict } from './BlindBoardSvg';

/**
 * Pizarrón mudo: el alumno asigna con `<select>` (accesible, sin depender de arrastrar) el concepto
 * de cada marcador numerado y corrige contra `evaluateBlindBoardAttempt`.
 */
export function BlindBoardTab({ onBoardCleared }: { onBoardCleared: (boardId: string) => void }) {
  const [boardId, setBoardId] = useState<string>(BLIND_BOARDS[0]?.id ?? '');
  const [rehearsal, setRehearsal] = useState(false);
  const toggleId = useId();
  const board = BLIND_BOARDS.find((b) => b.id === boardId) ?? BLIND_BOARDS[0];
  if (!board) return null;

  return (
    <div className="space-y-4">
      <Panel title="Pizarrón mudo" subtitle="Señalá cada parte del esquema como lo harías en el pizarrón frente al tribunal.">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SegmentedControl label="Elegí el pizarrón" options={BLIND_BOARDS.map((b) => ({ id: b.id, label: b.title }))} value={board.id} onChange={setBoardId} />
          <div className="flex items-center gap-2 text-sm text-slate-300">
            <input id={toggleId} type="checkbox" checked={rehearsal} onChange={(e) => setRehearsal(e.target.checked)} className="accent-amber-400" />
            <label htmlFor={toggleId}>Modo ensayo oral (ocultar ayudas)</label>
          </div>
        </div>
      </Panel>
      <BoardWorkspace key={board.id} board={board} rehearsal={rehearsal} onBoardCleared={onBoardCleared} />
    </div>
  );
}

function BoardWorkspace({ board, rehearsal, onBoardCleared }: { board: BlindBoardDiagram; rehearsal: boolean; onBoardCleared: (boardId: string) => void }) {
  const baseId = useId();
  const [assignments, setAssignments] = useState<Readonly<Record<string, string | undefined>>>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [result, setResult] = useState<BlindBoardAttemptResult | null>(null);
  // Las opciones se ordenan alfabéticamente: el orden no delata el número del marcador.
  const options = [...board.hotspots].sort((a, b) => a.label.localeCompare(b.label, 'es'));
  const hotspotById = new Map(board.hotspots.map((h) => [h.id, h]));

  const verdicts: Readonly<Record<string, MarkerVerdict>> = result
    ? Object.fromEntries([...result.correctIds.map((id) => [id, 'correct']), ...result.incorrectIds.map((id) => [id, 'incorrect'])])
    : {};

  const selectMarker = (id: string) => {
    setSelected(id);
    document.getElementById(`${baseId}-sel-${id}`)?.focus();
  };

  const correct = () => {
    const r = evaluateBlindBoardAttempt(board, assignments);
    setResult(r);
    if (r.allCorrect) onBoardCleared(board.id);
  };

  const retry = () => {
    setAssignments({});
    setResult(null);
    setSelected(null);
  };

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[3fr_2fr]">
      <Panel title={board.title} subtitle={board.subtitle}>
        <BlindBoardSvg board={board} idPrefix={baseId.replace(/:/g, '')} selectedHotspotId={selected} verdicts={verdicts} onSelectHotspot={selectMarker} />
        <p className="mt-2 text-xs text-slate-500">El esquema no tiene rótulos: tocá un número (o usá Tab + Enter) para ir a su selector.</p>
      </Panel>
      <Panel title="Marcadores" subtitle={`Asigná un concepto a cada uno de los ${board.hotspots.length} marcadores`}>
        <ol className="space-y-2">
          {board.hotspots.map((h) => {
            const selectId = `${baseId}-sel-${h.id}`;
            const chosen = assignments[h.id];
            const chosenHotspot = chosen ? hotspotById.get(chosen) : undefined;
            const verdict = verdicts[h.id];
            return (
              <li key={h.id} className={`rounded-md border p-2 ${selected === h.id ? 'border-amber-400/70' : 'border-c3-edge'}`}>
                <label htmlFor={selectId} className="flex items-center gap-2 text-sm text-slate-200">
                  Concepto del marcador {h.markerNumber}
                  {verdict && <Badge tone={verdict === 'correct' ? 'emerald' : 'rose'}>{verdict === 'correct' ? 'Correcto' : 'Incorrecto'}</Badge>}
                </label>
                <select
                  id={selectId}
                  value={chosen ?? ''}
                  onFocus={() => setSelected(h.id)}
                  onChange={(e) => {
                    const value = e.target.value;
                    setAssignments((a) => ({ ...a, [h.id]: value === '' ? undefined : value }));
                    setResult(null);
                  }}
                  className="mt-1 w-full rounded-md border border-c3-edge bg-c3-bg p-1.5 text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
                >
                  <option value="">— Elegí un concepto —</option>
                  {options.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </select>
                {!rehearsal && chosenHotspot && result === null && <p className="mt-1 text-xs text-slate-400">Ayuda: {chosenHotspot.description}</p>}
              </li>
            );
          })}
        </ol>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={correct} className="rounded-md bg-cyan-500/20 px-3 py-1.5 text-sm font-medium text-cyan-100 ring-1 ring-cyan-400/60 hover:bg-cyan-500/30">
            Corregir pizarrón
          </button>
          <button type="button" onClick={retry} className="rounded-md border border-c3-edge px-3 py-1.5 text-sm text-slate-200 hover:border-cyan-500/60">
            Reiniciar pizarrón
          </button>
        </div>
      </Panel>
      {result && (
        <section aria-label="Devolución del pizarrón" className="space-y-2 rounded-xl border border-c3-edge bg-c3-panel/90 p-4 lg:col-span-2">
          <p role="status" aria-live="polite" className="text-sm text-slate-100">
            Puntaje del pizarrón: <span className="font-mono text-cyan-300">{result.scorePercent} %</span>{' '}
            {result.allCorrect ? '— ¡Pizarrón completo sin errores!' : `— ${result.incorrectIds.length} marcador(es) para revisar.`}
          </p>
          <ol className="grid gap-2 md:grid-cols-2">
            {board.hotspots.map((h) => (
              <li key={h.id} className="rounded-md border border-c3-edge bg-c3-bg/60 p-2 text-sm">
                <p className="font-semibold text-slate-100">
                  {h.markerNumber}. {h.label}
                </p>
                <p className="text-slate-300">{h.description}</p>
                <p className="mt-1 text-amber-200">
                  <span className="font-medium">Qué decirle al tribunal:</span> {h.examCue}
                </p>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
