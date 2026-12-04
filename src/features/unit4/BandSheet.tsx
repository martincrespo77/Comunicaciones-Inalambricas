import { Badge, type BadgeTone } from '../../components/ui';
import { formatCabfraLabel, type AttributionCategory, type CabfraBandEntry, type CabfraServiceEntry } from '../../domain/regulation/unit4Regulation';
import { CATEGORY_LABELS } from './labels';

const CATEGORY_TONES: Readonly<Record<AttributionCategory, BadgeTone>> = {
  PRIMARIA: 'emerald',
  SECUNDARIA: 'amber',
  NO_ATRIBUIDA: 'rose',
};

function ServiceList({ title, services }: { title: string; services: readonly CabfraServiceEntry[] }) {
  return (
    <div>
      <h5 className="text-xs font-semibold uppercase tracking-wide text-slate-400">{title}</h5>
      <ul className="mt-1 space-y-1" aria-label={title}>
        {services.map((s) => (
          <li key={`${s.serviceName}-${s.category}`} className="flex flex-wrap items-center gap-2 text-sm text-slate-100">
            <span className="font-mono">{formatCabfraLabel(s)}</span>
            {s.notes && <span className="text-xs text-slate-400">({s.notes})</span>}
            <Badge tone={CATEGORY_TONES[s.category]}>{CATEGORY_LABELS[s.category]}</Badge>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Ficha de una sub-banda: Hoja 1 (relación UIT – Argentina) y Hoja 2 (detalle de Argentina). */
export function BandSheet({ band }: { band: CabfraBandEntry }) {
  return (
    <article className="rounded-lg border border-c3-edge bg-c3-bg/60 p-3" aria-label={`Banda ${band.bandLabel}`} data-testid={`band-${band.id}`}>
      <h4 className="flex flex-wrap items-center gap-2 font-semibold text-slate-100">
        <Badge tone="cyan">{band.connector}</Badge> {band.bandLabel}
      </h4>
      <div className="mt-2 grid gap-3 lg:grid-cols-2">
        <section aria-label={`Hoja 1 de ${band.bandLabel}`} className="rounded-md border border-c3-edge p-2">
          <p className="mb-2 text-xs font-bold text-cyan-300">H1 · RELACIÓN UIT - ARGENTINA</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <ServiceList title="Región 2 – UIT" services={band.uitRegion2Services} />
            <ServiceList title="República Argentina" services={band.argentinaH1Services} />
          </div>
        </section>
        <section aria-label={`Hoja 2 de ${band.bandLabel}`} className="rounded-md border border-c3-edge p-2 text-sm">
          <p className="mb-2 text-xs font-bold text-cyan-300">H2 · DETALLE DE ARGENTINA</p>
          <p className="text-slate-200">{band.argentinaH2Details}</p>
          <p className="mt-2 text-xs text-slate-400">Uso típico: {band.practicalUsage}</p>
          <p className="mt-2 rounded-md border border-amber-500/40 bg-amber-500/10 p-2 text-xs text-amber-200">Tip de examen: {band.examTip}</p>
        </section>
      </div>
    </article>
  );
}
