import { useState } from 'react';
import { AssetThumbnail } from '../../components/AssetThumbnail';
import { Lightbox } from '../../components/Lightbox';
import { Badge, Panel } from '../../components/ui';
import { COURSE_ASSETS, type CourseAsset } from '../../data/courseAssets';
import { SATELLITE_BANDS, SATELLITE_SERVICES } from '../../data/satellitesCatalog';
import { GEO_ALTITUDE_KM, freeSpacePathLossDb } from '../../domain/physics';

const U2_ASSETS = COURSE_ASSETS.filter((a) => a.unit === 'U2');

export function ServicesAndBands() {
  const [openAsset, setOpenAsset] = useState<CourseAsset | null>(null);
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <Panel title="Servicios satelitales" subtitle="Clasificación por tipo de servicio (apunte U2)">
        <ul className="grid gap-2 sm:grid-cols-2">
          {SATELLITE_SERVICES.map((s) => (
            <li key={s.id} className="rounded-lg border border-c3-edge bg-c3-bg/60 p-3" data-testid={`service-${s.id}`}>
              <div className="flex items-center gap-2">
                <Badge tone="cyan">{s.id}</Badge>
                <span className="text-sm font-semibold text-slate-100">{s.name}</span>
              </div>
              <p className="mt-1 text-xs text-slate-300">{s.description}</p>
              <p className="mt-1 text-xs text-slate-400">Ej.: {s.examples.join(', ')}</p>
              <div className="mt-1 flex flex-wrap gap-1">
                {s.typicalBands.map((b) => (
                  <Badge key={b} tone="amber">
                    {b}
                  </Badge>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title="Bandas L → Q/V" subtitle={`A₀ de espacio libre al cenit de un GEO (${GEO_ALTITUDE_KM.toLocaleString('es-AR')} km)`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs" data-testid="bands-table">
            <thead className="text-slate-400">
              <tr>
                <th className="py-1 pr-2">Banda</th>
                <th className="py-1 pr-2">Rango</th>
                <th className="py-1 pr-2">Uso</th>
                <th className="py-1 pr-2 text-right">A₀ [dB]</th>
              </tr>
            </thead>
            <tbody>
              {SATELLITE_BANDS.map((b) => {
                const ao = freeSpacePathLossDb(GEO_ALTITUDE_KM, b.representativeGHz);
                return (
                  <tr key={b.id} className="border-t border-c3-edge align-top" title={b.note}>
                    <td className="py-1 pr-2 font-semibold text-amber-300">{b.id}</td>
                    <td className="py-1 pr-2 text-slate-300">{b.range}</td>
                    <td className="py-1 pr-2 text-slate-300">{b.use}</td>
                    <td className="py-1 pr-2 text-right font-mono text-cyan-300">
                      {ao.toFixed(1)} <span className="text-slate-500">@{b.representativeGHz} GHz</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-slate-400">
          El enlace ascendente siempre usa la frecuencia más alta del par. La lluvia pesa desde Ku y es crítica en Ka y Q/V.
        </p>
      </Panel>

      <Panel title="Figuras reales de la Unidad 2" subtitle="Hacé clic para ampliar y ver qué te preguntan en el oral" className="xl:col-span-2">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {U2_ASSETS.map((a) => (
            <AssetThumbnail key={a.id} asset={a} onOpen={setOpenAsset} compact />
          ))}
        </div>
      </Panel>
      {openAsset && <Lightbox asset={openAsset} onClose={() => setOpenAsset(null)} />}
    </div>
  );
}
