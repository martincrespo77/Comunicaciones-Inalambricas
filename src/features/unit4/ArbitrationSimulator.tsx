import { useState } from 'react';
import { Badge, Panel, SegmentedControl } from '../../components/ui';
import { CABFRA_BANDS, VERDICT_LABELS, findCabfraBand } from '../../data/unit4Scenarios';
import { evaluateSpectrumArbitration, formatCabfraLabel, type AttributionCategory } from '../../domain/regulation/unit4Regulation';
import { CATEGORY_OPTIONS } from './labels';

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm text-slate-200">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="accent-cyan-400" />
      {label}
    </label>
  );
}

const yesNo = (v: boolean) => (v ? 'Sí' : 'No');

/** Simulador de arbitraje en vivo: toda la resolución la entrega el dominio. */
export function ArbitrationSimulator() {
  const [bandId, setBandId] = useState('c32-2400');
  const [incumbent, setIncumbent] = useState<AttributionCategory>('PRIMARIA');
  const [challenger, setChallenger] = useState<AttributionCategory>('SECUNDARIA');
  const [interferes, setInterferes] = useState(false);
  const [claims, setClaims] = useState(false);
  const [authorized, setAuthorized] = useState(true);
  const band = findCabfraBand(bandId);
  const result = evaluateSpectrumArbitration({
    band,
    incumbentServiceName: 'Servicio incumbente',
    incumbentCategory: incumbent,
    challengerServiceName: 'Servicio solicitante',
    challengerCategory: challenger,
    challengerClaimsProtection: claims,
    challengerCausesHarmfulInterference: interferes,
    hasNationalT10Authorization: authorized,
  });

  return (
    <Panel title="Simulador de arbitraje espectral" subtitle="Combiná categorías y conducta del solicitante">
      <label className="flex flex-col gap-1 text-xs text-slate-300">
        Sub-banda en disputa
        <select value={bandId} onChange={(e) => setBandId(e.target.value)} className="rounded-md border border-c3-edge bg-c3-bg px-2 py-1 text-sm text-slate-100">
          {CABFRA_BANDS.map((b) => (
            <option key={b.id} value={b.id}>
              {b.connector} · {b.bandLabel}
            </option>
          ))}
        </select>
      </label>
      <p className="mt-1 text-xs text-slate-400">Columna Argentina: {band.argentinaH1Services.map(formatCabfraLabel).join(' · ')}</p>
      <div className="mt-3 space-y-2">
        <div>
          <p className="text-xs text-slate-400">Categoría del incumbente</p>
          <SegmentedControl<AttributionCategory> label="Categoría del incumbente" options={CATEGORY_OPTIONS} value={incumbent} onChange={setIncumbent} />
        </div>
        <div>
          <p className="text-xs text-slate-400">Categoría del solicitante</p>
          <SegmentedControl<AttributionCategory> label="Categoría del solicitante" options={CATEGORY_OPTIONS} value={challenger} onChange={setChallenger} />
        </div>
        <Toggle label="El solicitante causa interferencia perjudicial" checked={interferes} onChange={setInterferes} />
        <Toggle label="El solicitante reclama protección" checked={claims} onChange={setClaims} />
        <Toggle label="Tiene autorización nacional (T10)" checked={authorized} onChange={setAuthorized} />
      </div>
      <section aria-label="Resolución del arbitraje" aria-live="polite" data-testid="arbitration-result" className="mt-3 rounded-lg border border-c3-edge bg-c3-bg/60 p-3 text-sm">
        <p className="flex flex-wrap items-center gap-2 font-semibold text-slate-100">
          {VERDICT_LABELS[result.verdict]}
          <Badge tone={result.allowedToOperate ? 'emerald' : 'rose'}>{result.allowedToOperate ? 'Puede operar' : 'No puede operar'}</Badge>
        </p>
        <p className="mt-1 text-slate-200">{result.explanation}</p>
        <dl className="mt-2 flex flex-wrap gap-4 text-xs">
          <div>
            <dt className="text-slate-400">Debe mitigar interferencia</dt>
            <dd className="text-slate-100">{yesNo(result.mustMitigateInterference)}</dd>
          </div>
          <div>
            <dt className="text-slate-400">Derecho a protección</dt>
            <dd className="text-slate-100">{yesNo(result.protectionRight)}</dd>
          </div>
        </dl>
        <p className="mt-2 text-xs text-slate-400">{result.legalRule}</p>
      </section>
    </Panel>
  );
}
