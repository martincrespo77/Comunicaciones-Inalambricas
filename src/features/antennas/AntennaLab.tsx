import { useState } from 'react';
import { AssetThumbnail } from '../../components/AssetThumbnail';
import { Lightbox } from '../../components/Lightbox';
import { MathFormula } from '../../components/MathFormula';
import { Badge, Panel } from '../../components/ui';
import { ANTENNAS, findAntenna, type AntennaEntry } from '../../data/antennasCatalog';
import { findCourseAsset, type CourseAsset } from '../../data/courseAssets';
import { ANTENNA_DIAGRAMS } from './antennaDiagramRegistry';
import { GainComparator } from './GainComparator';
import { TelepuertoCard } from './TelepuertoCard';

const CATEGORY_LABEL: Readonly<Record<AntennaEntry['category'], string>> = {
  satelital: 'Satelital',
  terrestre: 'Radioenlace',
  celular: 'Celular',
  'campo-cercano': 'Campo cercano',
};

export function AntennaLab() {
  const [selectedId, setSelectedId] = useState('offset');
  const [openAsset, setOpenAsset] = useState<CourseAsset | null>(null);
  const antenna = findAntenna(selectedId) ?? (ANTENNAS[0] as AntennaEntry);
  const Diagram = ANTENNA_DIAGRAMS[antenna.diagram];
  const related = antenna.relatedAssetIds.map(findCourseAsset).filter((a): a is CourseAsset => a !== undefined);

  return (
    <div className="space-y-4">
      <header>
        <h2 className="text-2xl font-bold text-slate-100">Catálogo y Comparador Visual de Antenas</h2>
        <p className="text-sm text-slate-400">La física de cada antena en un diagrama, con el caso real del Telepuerto del Batallón 602.</p>
      </header>

      <div className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
        <nav aria-label="Catálogo de antenas" className="space-y-1">
          {ANTENNAS.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => setSelectedId(a.id)}
              aria-current={a.id === antenna.id ? 'true' : undefined}
              className={`w-full rounded-lg border px-3 py-2 text-left text-sm transition ${
                a.id === antenna.id ? 'border-cyan-400/70 bg-cyan-500/10 text-cyan-100' : 'border-c3-edge bg-c3-panel text-slate-300 hover:border-slate-500'
              }`}
            >
              <span className="block font-medium">{a.shortName}</span>
              <span className="text-xs text-slate-400">{CATEGORY_LABEL[a.category]}</span>
            </button>
          ))}
        </nav>

        <Panel title={antenna.name} subtitle={antenna.role}>
          <div className="grid gap-4 xl:grid-cols-2">
            <div data-testid="antenna-diagram">
              <Diagram />
            </div>
            <div className="space-y-3 text-sm">
              <p className="text-slate-300">{antenna.physics}</p>
              <div className="flex flex-wrap gap-1">
                {antenna.efficiency && (
                  <Badge tone="cyan">
                    η = {antenna.efficiency.value.toFixed(2)} ({antenna.efficiency.origin})
                  </Badge>
                )}
                {antenna.frontToBackDb && (
                  <Badge tone="amber">
                    F/B: STD {antenna.frontToBackDb.std} dB · HP {antenna.frontToBackDb.hp} dB
                  </Badge>
                )}
              </div>
              <div className="rounded-lg border border-c3-edge bg-c3-bg/60 p-2 text-slate-100">
                <MathFormula display tex={antenna.formulaTex} label={`Fórmula de ${antenna.shortName}`} />
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <ul className="list-disc pl-5 text-emerald-200">
                  {antenna.pros.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
                <ul className="list-disc pl-5 text-rose-200">
                  {antenna.cons.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </div>
              {antenna.telepuerto602 && (
                <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-2 text-amber-100" data-testid="telepuerto-usage">
                  <strong className="text-amber-300">Telepuerto 602: </strong>
                  {antenna.telepuerto602}
                </p>
              )}
              <p className="text-amber-200">
                <strong>Tip de oral:</strong> {antenna.examTip}
              </p>
            </div>
          </div>
          {related.length > 0 && (
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {related.map((a) => (
                <AssetThumbnail key={a.id} asset={a} onOpen={setOpenAsset} compact />
              ))}
            </div>
          )}
        </Panel>
      </div>

      <GainComparator />
      <TelepuertoCard />
      {openAsset && <Lightbox asset={openAsset} onClose={() => setOpenAsset(null)} />}
    </div>
  );
}
