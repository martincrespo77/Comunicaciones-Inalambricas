import { CheckCircle2, Circle, Search } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Panel } from '../../components/ui';
import { CABFRA_BANDS, CABFRA_CONNECTORS, CABFRA_SOURCE_DOC, lookupChecklist, type Unit4LabState } from '../../data/unit4Scenarios';
import { PhysicsDomainError } from '../../domain/physics/errors';
import { findCabfraBandsByFrequency, type CabfraBandEntry } from '../../domain/regulation/unit4Regulation';
import { BandSheet } from './BandSheet';
import { FREQUENCY_UNITS, parseFrequencyMHz, type FrequencyUnit } from './frequencyInput';

interface SearchResult {
  readonly bands: readonly CabfraBandEntry[];
  readonly message: string;
  readonly isError: boolean;
  readonly connector?: string;
}

const EMPTY_RESULT: SearchResult = { bands: [], message: 'Buscá una frecuencia o elegí un conector.', isError: false };

function searchByFrequency(text: string, unit: FrequencyUnit): SearchResult {
  try {
    const bands = findCabfraBandsByFrequency(CABFRA_BANDS, parseFrequencyMHz(text, unit));
    const query = `${text.trim()} ${unit}`;
    const found = bands.length === 1 ? '1 sub-banda' : `${bands.length} sub-bandas (límites inclusivos)`;
    const message = bands.length ? `${found} para ${query}.` : `${query} no está entre las bandas clave curadas: consultá el CABFRA completo.`;
    return { bands, message, isError: false };
  } catch (error) {
    if (!(error instanceof PhysicsDomainError)) throw error;
    return { bands: [], message: 'Ingresá una frecuencia numérica mayor que 0.', isError: true };
  }
}

function CheckItem({ done, label }: { done: boolean; label: string }) {
  const Icon = done ? CheckCircle2 : Circle;
  return (
    <li className={`flex items-center gap-1 ${done ? 'text-emerald-300' : 'text-slate-400'}`}>
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {label}
      <span className="sr-only">{done ? ' (hecho)' : ' (pendiente)'}</span>
    </li>
  );
}

/** Buscador del CABFRA por frecuencia o conector, con las hojas H1 y H2 lado a lado. */
export function CabfraExplorer({ state, onExplore }: { state: Unit4LabState; onExplore: (bandIds: readonly string[]) => void }) {
  const [text, setText] = useState('');
  const [unit, setUnit] = useState<FrequencyUnit>('MHz');
  const [result, setResult] = useState<SearchResult>(EMPTY_RESULT);
  const checklist = lookupChecklist(state);

  const show = (next: SearchResult) => {
    setResult(next);
    if (next.bands.length) onExplore(next.bands.map((b) => b.id));
  };

  const showConnector = (connector: string) =>
    show({ bands: CABFRA_BANDS.filter((b) => b.connector === connector), message: `Conector ${connector}.`, isError: false, connector });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    show(searchByFrequency(text, unit));
  };

  return (
    <Panel title="Explorador H1 / H2 del CABFRA" subtitle="MAYÚSCULAS = atribución primaria · minúsculas = secundaria (solo se lee en la H1)">
      <form onSubmit={submit} className="flex flex-wrap items-end gap-2" noValidate>
        <label className="flex flex-col gap-1 text-xs text-slate-300">
          Frecuencia a buscar
          <input
            type="text"
            inputMode="decimal"
            maxLength={16}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="2450"
            className="w-32 rounded-md border border-c3-edge bg-c3-bg px-2 py-1 font-mono text-sm text-slate-100"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-slate-300">
          Unidad
          <select
            value={unit}
            onChange={(e) => setUnit(FREQUENCY_UNITS.find((u) => u === e.target.value) ?? 'MHz')}
            className="rounded-md border border-c3-edge bg-c3-bg px-2 py-1 text-sm text-slate-100"
          >
            {FREQUENCY_UNITS.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="inline-flex items-center gap-1 rounded-md bg-cyan-500/20 px-3 py-1.5 text-sm font-medium text-cyan-100 ring-1 ring-cyan-400/60 hover:bg-cyan-500/30">
          <Search className="h-4 w-4" aria-hidden="true" /> Buscar
        </button>
      </form>
      <div role="group" aria-label="Conectores de hoja" className="mt-3 flex flex-wrap gap-1">
        {CABFRA_CONNECTORS.map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={result.connector === c}
            onClick={() => showConnector(c)}
            className={`rounded-md border px-2 py-1 font-mono text-xs ${
              result.connector === c ? 'border-cyan-400/70 bg-cyan-500/20 text-cyan-100' : 'border-c3-edge text-slate-300 hover:border-cyan-500/50'
            }`}
          >
            {c}
          </button>
        ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs" aria-label="Objetivos de lectura del CABFRA">
        <CheckItem done={checklist.secondary} label="Banda con atribución secundaria en Argentina" />
        <CheckItem done={checklist.unattributed} label="Sub-banda NO ATRIBUIDA" />
      </ul>
      <p role="status" aria-live="polite" className={`mt-2 text-sm ${result.isError ? 'text-rose-300' : 'text-slate-400'}`}>
        {result.message}
      </p>
      <div className="mt-2 space-y-3">
        {result.bands.map((b) => (
          <BandSheet key={b.id} band={b} />
        ))}
      </div>
      <p className="mt-2 text-xs text-slate-500">Fuente: {CABFRA_SOURCE_DOC}</p>
    </Panel>
  );
}
