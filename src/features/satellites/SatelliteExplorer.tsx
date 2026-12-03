import { Pause, Play } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge, Panel, RangeField, SegmentedControl } from '../../components/ui';
import { ORBIT_CLASSES, SATELLITES, findOrbitClass } from '../../data/satellitesCatalog';
import type { OrbitClassId } from '../../domain/models/catalog';
import { OrbitCalculator } from './OrbitCalculator';
import { OrbitSimulator } from './OrbitSimulator';
import {
  apogeeAltitudeFromEccentricity,
  computeOrbitMetrics,
  eccentricityFromAltitudes,
  type OrbitScenario,
} from './orbitModel';
import { ServicesAndBands } from './ServicesAndBands';
import { shouldAutoplayAnimations, useAnimationClock } from './useAnimationClock';

const HEO_ECCENTRICITY_RANGE = { min: 0.3, max: 0.74 } as const;

function initialAltitude(id: OrbitClassId): number {
  return findOrbitClass(id).simulation.perigeeAltitudeKm;
}

function initialEccentricity(): number {
  const heo = findOrbitClass('HEO').simulation;
  return Number(eccentricityFromAltitudes(heo.perigeeAltitudeKm, heo.apogeeAltitudeKm).toFixed(3));
}

export function SatelliteExplorer() {
  const [orbitClass, setOrbitClass] = useState<OrbitClassId>('GEO');
  const [altitudeKm, setAltitudeKm] = useState(() => initialAltitude('GEO'));
  const [eccentricity, setEccentricity] = useState(initialEccentricity);
  const [playing, setPlaying] = useState(shouldAutoplayAnimations);
  const elapsed = useAnimationClock(playing);

  const orbitInfo = findOrbitClass(orbitClass);
  const isHeo = orbitClass === 'HEO';
  const scenario: OrbitScenario = useMemo(
    () => ({
      orbitClass,
      perigeeAltitudeKm: altitudeKm,
      apogeeAltitudeKm: isHeo ? apogeeAltitudeFromEccentricity(altitudeKm, eccentricity) : altitudeKm,
    }),
    [orbitClass, altitudeKm, eccentricity, isHeo],
  );
  const metrics = useMemo(() => computeOrbitMetrics(scenario), [scenario]);
  const satellites = SATELLITES.filter((s) => s.orbit === orbitClass);

  const selectOrbit = (id: OrbitClassId) => {
    setOrbitClass(id);
    setAltitudeKm(initialAltitude(id));
    if (id === 'HEO') setEccentricity(initialEccentricity());
  };

  return (
    <div className="space-y-4">
      <header>
        <h2 className="text-2xl font-bold text-slate-100">Explorador Visual de Satélites</h2>
        <p className="text-sm text-slate-400">Órbitas a escala, leyes de Kepler en vivo y servicios/bandas de la Unidad 2.</p>
      </header>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <Panel
          title={orbitInfo.name}
          subtitle={orbitInfo.altitudeRange}
          actions={
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              aria-pressed={playing}
              aria-label={playing ? 'Pausar animación' : 'Reproducir animación'}
              className="inline-flex items-center gap-1 rounded-md border border-c3-edge px-3 py-1 text-sm text-slate-200 hover:border-cyan-500/60"
            >
              {playing ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
              {playing ? 'Pausa' : 'Play'}
            </button>
          }
        >
          <div className="mb-3">
            <SegmentedControl
              label="Tipo de órbita"
              options={ORBIT_CLASSES.map((o) => ({ id: o.id, label: o.id }))}
              value={orbitClass}
              onChange={selectOrbit}
            />
          </div>
          <OrbitSimulator scenario={scenario} metrics={metrics} elapsedSec={elapsed} />
        </Panel>

        <div className="space-y-4">
          <Panel title="Parámetros orbitales" subtitle="Mové los sliders y mirá cómo cambian T, v y el retardo">
            <div className="space-y-3">
              <RangeField
                id="altitude-slider"
                label={isHeo ? 'Altitud de perigeo' : 'Altitud orbital'}
                value={altitudeKm}
                min={orbitInfo.altitudeSliderKm.min}
                max={orbitInfo.altitudeSliderKm.max}
                step={orbitInfo.altitudeSliderKm.step}
                unit="km"
                onChange={setAltitudeKm}
              />
              {isHeo && (
                <RangeField
                  id="eccentricity-slider"
                  label="Excentricidad"
                  value={eccentricity}
                  min={HEO_ECCENTRICITY_RANGE.min}
                  max={HEO_ECCENTRICITY_RANGE.max}
                  step={0.001}
                  unit=""
                  onChange={setEccentricity}
                  format={(v) => v.toFixed(3)}
                />
              )}
              {isHeo && (
                <p className="text-xs text-slate-400">
                  Apogeo resultante: <span className="font-mono text-amber-300">{Math.round(scenario.apogeeAltitudeKm).toLocaleString('es-AR')} km</span>
                </p>
              )}
              <OrbitCalculator metrics={metrics} />
            </div>
          </Panel>

          <Panel title="Qué tenés que saber" subtitle={orbitInfo.description}>
            <div className="grid gap-3 sm:grid-cols-2 text-sm">
              <div>
                <h4 className="font-semibold text-emerald-300">Ventajas</h4>
                <ul className="list-disc pl-5 text-slate-300">
                  {orbitInfo.pros.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-rose-300">Limitaciones</h4>
                <ul className="list-disc pl-5 text-slate-300">
                  {orbitInfo.cons.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </div>
            </div>
            <ul className="mt-3 space-y-2" aria-label="Satélites reales de esta órbita">
              {satellites.map((s) => (
                <li key={s.id} className="rounded-lg border border-c3-edge bg-c3-bg/60 p-2 text-sm">
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="font-semibold text-slate-100">{s.name}</span>
                    {s.services.map((sv) => (
                      <Badge key={sv} tone="cyan">
                        {sv}
                      </Badge>
                    ))}
                    {s.bands.map((b) => (
                      <Badge key={b} tone="amber">
                        {b}
                      </Badge>
                    ))}
                  </div>
                  <p className="text-xs text-slate-400">{s.facts[0]}</p>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>

      <ServicesAndBands />
    </div>
  );
}
