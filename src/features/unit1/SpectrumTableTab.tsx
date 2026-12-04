import { Fragment, useId, useState } from 'react';
import { MathFormula } from '../../components/MathFormula';
import { Badge, Panel, Stat } from '../../components/ui';
import { SPECTRUM_BANDS, SPECTRUM_DRILL_QUESTIONS, SPECTRUM_SOURCE_DOC, spectrumBandById } from '../../data/spectrumTableData';
import {
  formatWavelengthHuman,
  halfWaveDipoleMetersFromHz,
  lookupSpectrumBandByHz,
  wavelengthMetersFromHz,
  type SpectrumBandId,
  type SpectrumBandSpec,
} from '../../domain/physics/spectrumTable';

const UNIT_FACTORS = { kHz: 1e3, MHz: 1e6, GHz: 1e9 } as const;
type FrequencyUnit = keyof typeof UNIT_FACTORS;
const UNITS = Object.keys(UNIT_FACTORS) as FrequencyUnit[];

const PRESETS: readonly { readonly label: string; readonly value: string; readonly unit: FrequencyUnit }[] = [
  { label: '15 kHz VLF', value: '15', unit: 'kHz' },
  { label: '1 MHz MF/AM', value: '1', unit: 'MHz' },
  { label: '7 MHz HF', value: '7', unit: 'MHz' },
  { label: '100 MHz VHF/FM', value: '100', unit: 'MHz' },
  { label: '900 MHz UHF', value: '900', unit: 'MHz' },
  { label: '6 GHz SHF', value: '6', unit: 'GHz' },
  { label: '60 GHz EHF', value: '60', unit: 'GHz' },
];

/** Texto del usuario (admite coma decimal) a Hz; `null` si no es una frecuencia positiva y finita. */
function parseFrequencyHz(text: string, unit: FrequencyUnit): number | null {
  const hz = Number(text.trim().replace(',', '.')) * UNIT_FACTORS[unit];
  return Number.isFinite(hz) && hz > 0 ? hz : null;
}

function FrequencyProbe() {
  const id = useId();
  const [text, setText] = useState('100');
  const [unit, setUnit] = useState<FrequencyUnit>('MHz');
  const hz = parseFrequencyHz(text, unit);
  const band = hz === null ? undefined : lookupSpectrumBandByHz(SPECTRUM_BANDS, hz);

  return (
    <Panel title="Sonda de frecuencia y longitud de onda" subtitle="Escribí una frecuencia: banda del cuadro, λ, dipolo λ/2, propagación y antenas.">
      <div className="flex flex-wrap items-end gap-2">
        <label htmlFor={`${id}-f`} className="space-y-1 text-sm text-slate-300">
          <span className="block">Frecuencia a sondear</span>
          <input
            id={`${id}-f`}
            type="text"
            inputMode="decimal"
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-40 rounded-md border border-c3-edge bg-c3-bg px-3 py-2 font-mono text-cyan-200"
          />
        </label>
        <label htmlFor={`${id}-u`} className="space-y-1 text-sm text-slate-300">
          <span className="block">Unidad de frecuencia</span>
          <select
            id={`${id}-u`}
            value={unit}
            onChange={(e) => setUnit(UNITS.find((u) => u === e.target.value) ?? 'MHz')}
            className="rounded-md border border-c3-edge bg-c3-bg px-3 py-2 text-slate-100"
          >
            {UNITS.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="mt-3 flex flex-wrap gap-1" role="group" aria-label="Pruebas rápidas">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => {
              setText(p.value);
              setUnit(p.unit);
            }}
            aria-pressed={text === p.value && unit === p.unit}
            className="rounded-md border border-c3-edge px-3 py-1.5 text-sm text-slate-300 transition hover:border-cyan-400/60 aria-pressed:bg-cyan-500/20 aria-pressed:text-cyan-200"
          >
            {p.label}
          </button>
        ))}
      </div>

      {hz === null ? (
        <p role="alert" className="mt-3 text-sm text-rose-300">
          Ingresá una frecuencia numérica mayor que 0.
        </p>
      ) : !band ? (
        <p role="alert" className="mt-3 text-sm text-rose-300">
          Esa frecuencia queda fuera del cuadro (hasta 10²⁰ Hz).
        </p>
      ) : (
        <div className="mt-3 space-y-3" aria-live="polite">
          <p className="flex flex-wrap items-center gap-2">
            <span data-testid="probe-band" className="text-lg font-semibold text-slate-100">
              {band.acronym} · {band.spanishName}
            </span>
            <span className="text-sm text-slate-400">({band.englishName})</span>
            <Badge tone={band.isRadioWave ? 'amber' : 'slate'}>{band.isRadioWave ? 'Onda de radio' : 'Fuera del recuadro de radio'}</Badge>
          </p>
          <dl className="grid gap-2 sm:grid-cols-3">
            <Stat label="Longitud de onda" value={<span data-testid="probe-wavelength">{formatWavelengthHuman(wavelengthMetersFromHz(hz))}</span>} />
            <Stat label="Dipolo de media onda" tone="amber" value={<span data-testid="probe-dipole">{formatWavelengthHuman(halfWaveDipoleMetersFromHz(hz))}</span>} />
            <Stat label="Designación métrica" tone="emerald" value={<span className="text-sm">{band.metricDesignation}</span>} />
          </dl>
          <p className="text-sm text-slate-300">
            <strong className="text-slate-100">Propagación dominante: </strong>
            {band.propagationMode}
          </p>
          <div className="text-sm text-slate-300">
            <strong className="text-slate-100">Antenas típicas:</strong>
            <ul data-testid="probe-antennas" className="ml-5 list-disc">
              {band.antennaTypes.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </div>
          <MathFormula tex={'\\lambda = \\dfrac{c}{f}, \\qquad L_{\\lambda/2} = \\dfrac{c}{2f}'} />
        </div>
      )}
    </Panel>
  );
}

function BandSheet({ band }: { band: SpectrumBandSpec }) {
  return (
    <div role="region" aria-label={`Ficha de ${band.acronym}`} className="max-w-4xl space-y-2 text-sm text-slate-300">
      <p>
        <strong className="text-cyan-300">
          {band.englishName} — {band.spanishName}.
        </strong>
      </p>
      <p>
        <strong className="text-slate-100">Por qué esas antenas: </strong>
        {band.antennaPhysicsNote}
      </p>
      <p>
        <strong className="text-amber-300">Tip de examen: </strong>
        {band.examTip}
      </p>
      {band.erratumNote && <p className="text-rose-300">{band.erratumNote}</p>}
    </div>
  );
}

const COLUMNS = ['Denominación', 'f', 'λ', 'Designación métrica', 'Antenas típicas', 'Propagación', 'Uso'] as const;

function BandTable() {
  const [openId, setOpenId] = useState<SpectrumBandId | null>(null);
  const toggle = (id: SpectrumBandId) => setOpenId((current) => (current === id ? null : id));

  return (
    <Panel title="Cuadro completo del espectro" subtitle="El bloque ámbar es el recuadro de ondas de radio (LF a EHF). Tocá una fila para ver la ficha.">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[60rem] border-collapse text-left text-sm">
          <caption className="pb-2 text-left text-xs text-slate-400">Cuadro completo de bandas — fuente: {SPECTRUM_SOURCE_DOC}</caption>
          <thead>
            <tr className="border-b border-c3-edge text-xs text-slate-400">
              {COLUMNS.map((c) => (
                <th key={c} scope="col" className="px-2 py-2 font-medium">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {SPECTRUM_BANDS.map((b) => {
              const open = openId === b.id;
              const radioEdge = b.isRadioWave ? 'bg-amber-500/10 border-x-2 border-x-amber-500/70' : '';
              return (
                <Fragment key={b.id}>
                  <tr onClick={() => toggle(b.id)} className={`cursor-pointer border-b border-c3-edge align-top transition hover:bg-cyan-500/10 ${radioEdge}`}>
                    <th scope="row" className="px-2 py-2 font-normal">
                      {/* El clic burbujea a la fila; el botón aporta foco y teclado. */}
                      <button
                        type="button"
                        aria-label={`Ver ficha de ${b.acronym}`}
                        aria-expanded={open}
                        className="rounded text-left font-semibold text-cyan-300 underline underline-offset-2"
                      >
                        {b.acronym}
                      </button>
                      <span className="block text-slate-200">{b.spanishName}</span>
                      <span className="block text-xs text-slate-400">{b.englishName}</span>
                      {b.isRadioWave && <span className="text-xs font-medium text-amber-300">Onda de radio</span>}
                    </th>
                    <td className="whitespace-nowrap px-2 py-2 font-mono text-slate-200">{b.frequencyLabel}</td>
                    <td className="whitespace-nowrap px-2 py-2 font-mono text-slate-200">
                      {b.wavelengthLabel}
                      {b.erratumNote && <span className="block font-sans text-xs text-rose-300">ver errata</span>}
                    </td>
                    <td className="px-2 py-2 text-slate-300">{b.metricDesignation}</td>
                    <td className="px-2 py-2 text-xs text-slate-200">{b.antennaTypes.join(' · ')}</td>
                    <td className="px-2 py-2 text-xs text-slate-400">{b.propagationMode}</td>
                    <td className="px-2 py-2 text-xs text-slate-300">{b.typicalUses}</td>
                  </tr>
                  {open && (
                    <tr className="border-b border-c3-edge bg-c3-bg/80">
                      <td colSpan={COLUMNS.length} className="px-3 py-3">
                        <BandSheet band={b} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

interface QuizState {
  readonly index: number;
  readonly selected: number | null;
  readonly hits: number;
  readonly streak: number;
  readonly bestStreak: number;
}

const QUIZ_START: QuizState = { index: 0, selected: null, hits: 0, streak: 0, bestStreak: 0 };

/** Puntaje y racha propios del quiz: no suma misiones ni toca el progreso global. */
function SpectrumQuiz() {
  const [state, setState] = useState<QuizState>(QUIZ_START);
  const total = SPECTRUM_DRILL_QUESTIONS.length;
  const q = SPECTRUM_DRILL_QUESTIONS[state.index];
  const answered = state.selected !== null;
  const correct = q !== undefined && state.selected === q.correctIndex;

  const answer = (choice: number) => {
    setState((s) => {
      const current = SPECTRUM_DRILL_QUESTIONS[s.index];
      if (!current || s.selected !== null) return s;
      const ok = choice === current.correctIndex;
      const streak = ok ? s.streak + 1 : 0;
      return { ...s, selected: choice, hits: s.hits + (ok ? 1 : 0), streak, bestStreak: Math.max(s.bestStreak, streak) };
    });
  };

  return (
    <section aria-label="Quiz rápido del cuadro">
      <Panel
        title="Quiz rápido del cuadro (para el oral)"
        subtitle={`Aciertos: ${state.hits} · Racha: ${state.streak} · Mejor racha: ${state.bestStreak}`}
        actions={
          <button type="button" onClick={() => setState(QUIZ_START)} className="rounded-md border border-c3-edge px-3 py-1.5 text-sm text-slate-300 hover:border-cyan-400/60">
            Reiniciar quiz
          </button>
        }
      >
        {!q ? (
          <p role="status" className="text-lg font-semibold text-slate-100">
            Resultado: {state.hits} de {total}.
          </p>
        ) : (
          <div className="space-y-3">
            <p className="text-xs uppercase tracking-wide text-slate-400">
              Pregunta {state.index + 1} de {total}
            </p>
            <p className="font-medium text-slate-100">{q.prompt}</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {q.options.map((option, i) => (
                <button
                  key={option}
                  type="button"
                  disabled={answered}
                  onClick={() => answer(i)}
                  className={`rounded-md border px-3 py-2 text-left text-sm transition ${
                    answered && i === q.correctIndex
                      ? 'border-emerald-500/70 bg-emerald-500/10 text-emerald-200'
                      : answered && i === state.selected
                        ? 'border-rose-500/70 bg-rose-500/10 text-rose-200'
                        : 'border-c3-edge text-slate-200 enabled:hover:border-cyan-400/60'
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
            {answered && (
              <>
                <div role="status" className="rounded-lg border border-c3-edge bg-c3-bg/60 p-3 text-sm text-slate-300">
                  <p className={`font-semibold ${correct ? 'text-emerald-300' : 'text-rose-300'}`}>
                    {correct ? 'Tribunal: Correcto.' : `Tribunal: Incorrecto. La respuesta era «${q.options[q.correctIndex]}».`}
                  </p>
                  <p>{q.explanation}</p>
                  <p className="text-xs text-slate-400">Banda del cuadro: {spectrumBandById(q.bandId).spanishName}.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setState((s) => ({ ...s, index: s.index + 1, selected: null }))}
                  className="rounded-md bg-cyan-500/20 px-3 py-1.5 text-sm font-medium text-cyan-200 ring-1 ring-cyan-400/60"
                >
                  {state.index === total - 1 ? 'Ver resultado' : 'Siguiente pregunta'}
                </button>
              </>
            )}
          </div>
        )}
      </Panel>
    </section>
  );
}

/** Lab U1-C — Cuadro VLF–EHF (y óptica) con antenas por banda. */
export function SpectrumTableTab() {
  return (
    <div className="space-y-4">
      <header>
        <h3 className="text-xl font-bold text-slate-100">Lab U1-C — Cuadro del Espectro y Antenas</h3>
        <p className="text-sm text-slate-400">De muy baja a extremadamente alta frecuencia: rangos, λ, designación métrica, propagación y qué antena usa cada banda.</p>
      </header>
      <FrequencyProbe />
      <BandTable />
      <SpectrumQuiz />
    </div>
  );
}
