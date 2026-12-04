import { Satellite } from 'lucide-react';
import { Badge, Panel } from '../../components/ui';
import { TELEPUERTO_602 } from '../../data/antennasCatalog';

export function TelepuertoCard() {
  return (
    <Panel
      title={
        <span className="inline-flex items-center gap-2">
          <Satellite className="h-5 w-5 text-amber-300" aria-hidden="true" /> Caso real: {TELEPUERTO_602.name}
        </span>
      }
      subtitle={TELEPUERTO_602.location}
      className="border-amber-500/40"
    >
      <p className="text-sm text-slate-300">{TELEPUERTO_602.mission}</p>
      <dl className="mt-3 grid gap-2 md:grid-cols-2">
        {TELEPUERTO_602.facts.map((f) => (
          <div key={f.label} className="rounded-lg border border-c3-edge bg-c3-bg/60 p-2">
            <dt className="text-xs uppercase tracking-wide text-amber-300">{f.label}</dt>
            <dd className="text-sm text-slate-200">{f.value}</dd>
          </div>
        ))}
      </dl>
      <h4 className="mt-4 text-sm font-semibold text-slate-100">ACM observado en el hub iDirect (demostración de desapuntamiento)</h4>
      <div className="overflow-x-auto">
        <table className="mt-1 w-full text-left text-xs" data-testid="acm-table">
          <thead className="text-slate-400">
            <tr>
              <th className="py-1 pr-2">Condición</th>
              <th className="py-1 pr-2">Modulación</th>
              <th className="py-1 pr-2">FEC</th>
              <th className="py-1 pr-2">Eficiencia</th>
              <th className="py-1 pr-2">Robustez</th>
            </tr>
          </thead>
          <tbody>
            {TELEPUERTO_602.acmTable.map((row) => (
              <tr key={row.condition} className="border-t border-c3-edge">
                <td className="py-1 pr-2 text-slate-200">{row.condition}</td>
                <td className="py-1 pr-2 font-mono text-cyan-300">{row.modulation}</td>
                <td className="py-1 pr-2 font-mono text-amber-300">{row.fec}</td>
                <td className="py-1 pr-2 text-slate-300">{row.efficiency}</td>
                <td className="py-1 pr-2 text-slate-300">{row.robustness}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-slate-500">
        <Badge tone="amber">Fuente</Badge> {TELEPUERTO_602.source.doc}
      </p>
    </Panel>
  );
}
