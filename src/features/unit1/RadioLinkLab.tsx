import { Pause, Play } from 'lucide-react';
import { useMemo, useState } from 'react';
import { MathFormula } from '../../components/MathFormula';
import { Badge, Panel, RangeField } from '../../components/ui';
import { EARTH_RADIUS_KM, curvedTerrainProfile, fresnelEllipseProfile } from '../../domain/physics';
import {
  RADIO_LINK_MISSIONS,
  RADIO_LINK_SCENARIOS,
  evaluateRadioLinkState,
  findRadioLinkScenario,
  initialRadioLinkState,
  obstacleDistanceKm,
  type RadioLinkLabState,
} from '../../data/unit1Scenarios';
import { shouldAutoplayAnimations, useAnimationClock } from '../satellites/useAnimationClock';
import { fmt, texNum } from '../../components/format';
import { MissionPanel } from '../../components/MissionPanel';
import { RadioLinkScene } from './RadioLinkScene';
import { RelatedFigures } from '../../components/RelatedFigures';
import { useMissionProgress } from '../progress/useMissionProgress';

const PROFILE_SAMPLES = 61;
const MAX_DIVERSITY_OFFSET_M = 25;
/** Figuras base del laboratorio LOS; cada escenario agrega las propias (p. ej. el TP). */
const RADIO_LINK_FIGURES = [
  'u1-zonas-fresnel',
  'u1-geometria-fresnel',
  'u1-delta-n',
  'u1-ge-perfil',
  'u1-rm-perfil',
  'u1-gases-atmosfericos',
  'u1-atenuacion-lluvia',
] as const;

function Criterion({ ok, label, detail }: { ok: boolean; label: string; detail: string }) {
  return (
    <li className="flex items-start gap-2">
      <span aria-hidden="true" className={`mt-1 inline-block h-3 w-3 shrink-0 rounded-full ${ok ? 'bg-emerald-400' : 'bg-rose-500'}`} />
      <span>
        <span className="font-medium text-slate-100">{label}: </span>
        <span className={ok ? 'text-emerald-300' : 'text-rose-300'}>{ok ? 'cumple' : 'no cumple'}</span>
        <span className="block text-xs text-slate-400">{detail}</span>
      </span>
    </li>
  );
}

function SignalBar({ label, deltaDb }: { label: string; deltaDb: number }) {
  // −40 dB (piso) … +6 dB (suma en fase) → 0 … 100 %
  const pct = Math.max(0, Math.min(100, ((deltaDb + 40) / 46) * 100));
  return (
    <div>
      <div className="flex justify-between text-xs text-slate-300">
        <span>{label}</span>
        <span className="font-mono">{fmt(deltaDb)} dB</span>
      </div>
      <div className="h-2 overflow-hidden rounded bg-c3-edge" role="meter" aria-label={label} aria-valuemin={-40} aria-valuemax={6} aria-valuenow={Number(deltaDb.toFixed(2))}>
        <div className={`h-full ${deltaDb < -10 ? 'bg-rose-500' : deltaDb < 0 ? 'bg-amber-400' : 'bg-emerald-400'}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function RadioLinkLab({ active = true }: { active?: boolean }) {
  const [state, setState] = useState<RadioLinkLabState>(() => initialRadioLinkState());
  const missionProgress = useMissionProgress();
  const [playing, setPlaying] = useState(shouldAutoplayAnimations);
  const elapsed = useAnimationClock(playing && active);
  const update = (patch: Partial<RadioLinkLabState>) => setState((s) => ({ ...s, ...patch }));

  const scenario = findRadioLinkScenario(state.scenarioId);
  const result = useMemo(() => evaluateRadioLinkState(state), [state]);
  const obstacleKm = obstacleDistanceKm(state);
  const terrain = useMemo(
    () => curvedTerrainProfile({ dTotalKm: state.distanceKm, kFactor: result.atmosphere.kFactor, samples: PROFILE_SAMPLES }),
    [state.distanceKm, result.atmosphere.kFactor],
  );
  const fresnel = useMemo(() => fresnelEllipseProfile({ dTotalKm: state.distanceKm, frequencyGHz: state.frequencyGHz, samples: PROFILE_SAMPLES }), [state.distanceKm, state.frequencyGHz]);

  const { clearance, budget, multipath, atmosphere } = result;
  const d1 = obstacleKm;
  const d2 = state.distanceKm - obstacleKm;
  const vigants = multipath?.vigantsRecommendedDeltaHM ?? null;
  // Con torres bajas el Δh óptimo puede superar el rango habitual: el slider se amplía para no recortarlo.
  const diversityMaxM = Math.max(MAX_DIVERSITY_OFFSET_M, Math.ceil(vigants ?? 0));

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Panel
          title="Lab U1-B — Radioenlace LOS"
          subtitle={scenario.description}
          actions={
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              aria-pressed={playing}
              aria-label={playing ? 'Pausar animación del radioenlace' : 'Reproducir animación del radioenlace'}
              className="inline-flex items-center gap-1 rounded-md border border-c3-edge px-3 py-1 text-sm text-slate-200 hover:border-cyan-500/60"
            >
              {playing ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
              {playing ? 'Pausa' : 'Play'}
            </button>
          }
        >
          <label htmlFor="rl-scenario" className="mb-1 block text-sm text-slate-300">
            Escenario
          </label>
          <select
            id="rl-scenario"
            value={state.scenarioId}
            onChange={(e) => {
              const id = RADIO_LINK_SCENARIOS.find((s) => s.id === e.target.value)?.id;
              if (id) setState(initialRadioLinkState(id));
            }}
            className="mb-3 w-full rounded-md border border-c3-edge bg-c3-bg px-2 py-1 text-sm text-slate-100"
          >
            {RADIO_LINK_SCENARIOS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
          <RadioLinkScene state={state} result={result} terrain={terrain} fresnel={fresnel} obstacleKm={obstacleKm} elapsedSec={elapsed} />
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1"><span className="h-2 w-4 bg-emerald-500/60" aria-hidden="true" /> 1.ª zona R₁</span>
            <span className="inline-flex items-center gap-1"><span className="h-0 w-4 border-t border-dashed border-emerald-300" aria-hidden="true" /> 2.ª zona R₂ (contrafase λ/2)</span>
            {state.waterReflection && <span className="inline-flex items-center gap-1"><span className="h-0 w-4 border-t border-dashed border-blue-400" aria-hidden="true" /> rayo reflejado (Γ = {fmt(scenario.gamma)})</span>}
          </div>
        </Panel>

        <Panel title="Telemetría" subtitle={`Atmósfera ${atmosphere.label} · ΔN = ${fmt(state.deltaNPerKm)} N/km`}>
          <p className="mb-2 text-sm">
            Despejamiento UIT:{' '}
            <span data-testid="clearance-status">
              <Badge tone={clearance.isClear ? 'emerald' : 'rose'}>{clearance.isClear ? 'Despejado' : 'Obstruido'}</Badge>
            </span>
          </p>
          <ul className="space-y-2 text-sm" aria-label="Semáforo UIT">
            <Criterion
              ok={result.meetsC1}
              label="C₁ (K = 4/3, 100 % R₁)"
              detail={`h_obs + Z(4/3) + R₁ = ${fmt(state.obstacleHeightM + clearance.c1M)} m`}
            />
            <Criterion
              ok={result.meetsC2}
              label="C₂ (K = 4/5, 30 % R₁)"
              detail={`h_obs + Z(4/5) + 0,3·R₁ = ${fmt(state.obstacleHeightM + clearance.c2M)} m`}
            />
          </ul>
          <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
            <div>
              <dt className="text-slate-400">Haz sobre el obstáculo</dt>
              <dd className="font-mono text-cyan-300">{fmt(clearance.beamHeightAtObstacleM)} m</dd>
            </div>
            <div>
              <dt className="text-slate-400">Despeje con K actual</dt>
              <dd className={`font-mono ${result.currentClearanceRatioR1 >= 1 ? 'text-emerald-300' : 'text-rose-300'}`} data-testid="current-clearance">
                {Math.round(result.currentClearanceRatioR1 * 100)} % R₁
              </dd>
            </div>
            <div>
              <dt className="text-slate-400">A₀ (espacio libre)</dt>
              <dd className="font-mono text-slate-100">{fmt(budget.aoDb)} dB</dd>
            </div>
            <div>
              <dt className="text-slate-400">P_r vs umbral {scenario.thresholdDbm} dBm</dt>
              <dd className={`font-mono ${budget.isFeasible ? 'text-emerald-300' : 'text-rose-300'}`} data-testid="received-power">
                {fmt(budget.prDbm)} dBm ({budget.isFeasible ? 'OK' : 'bajo umbral'})
              </dd>
            </div>
          </dl>
          {multipath && (
            <div className="mt-3 space-y-2 rounded-lg border border-blue-500/40 bg-blue-500/5 p-2" aria-label="Medidor de multitrayecto">
              <SignalBar label="Señal directa + reflejada (antena principal)" deltaDb={multipath.primarySignalDeltaDb} />
              {multipath.secondarySignalDeltaDb !== null && <SignalBar label="Antena de diversidad" deltaDb={multipath.secondarySignalDeltaDb} />}
              <SignalBar label="Combinada (selección)" deltaDb={multipath.combinedSignalDeltaDb} />
            </div>
          )}
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Panel title="Controles del enlace">
          <div className="grid gap-3 sm:grid-cols-2">
            <RangeField id="rl-frequency" label="Frecuencia" value={state.frequencyGHz} min={1} max={18} step={0.025} unit="GHz" format={(v) => fmt(v, 3)} onChange={(v) => update({ frequencyGHz: v })} />
            <RangeField id="rl-distance" label="Distancia" value={state.distanceKm} min={5} max={80} step={0.01} unit="km" onChange={(v) => update({ distanceKm: v })} />
            <RangeField id="rl-tower-a" label="Altura torre A (h_A)" value={state.towerAHeightM} min={5} max={350} step={0.01} unit="m" format={(v) => fmt(v)} onChange={(v) => update({ towerAHeightM: v })} />
            <RangeField id="rl-tower-b" label="Altura torre B (h_B)" value={state.towerBHeightM} min={5} max={350} step={0.01} unit="m" format={(v) => fmt(v)} onChange={(v) => update({ towerBHeightM: v })} />
            <RangeField id="rl-obstacle" label="Altura del obstáculo" value={state.obstacleHeightM} min={0} max={250} step={1} unit="m" onChange={(v) => update({ obstacleHeightM: v })} />
            <RangeField id="rl-delta-n" label="Gradiente ΔN" value={state.deltaNPerKm} min={-180} max={60} step={0.25} unit="N/km" format={(v) => fmt(v)} onChange={(v) => update({ deltaNPerKm: v })} />
          </div>
          <fieldset className="mt-4 space-y-2 rounded-lg border border-c3-edge p-3">
            <legend className="px-1 text-sm font-medium text-slate-200">Multitrayecto y diversidad de espacio</legend>
            <label className="flex items-center gap-2 text-sm text-slate-200">
              <input
                type="checkbox"
                checked={state.waterReflection}
                onChange={(e) => update({ waterReflection: e.target.checked, diversityEnabled: e.target.checked && state.diversityEnabled })}
                className="accent-cyan-400"
              />
              Superficie reflectante (agua)
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-200">
              <input
                type="checkbox"
                checked={state.diversityEnabled}
                disabled={!state.waterReflection}
                onChange={(e) => update({ diversityEnabled: e.target.checked })}
                className="accent-cyan-400"
              />
              Diversidad vertical (antena secundaria)
            </label>
            <RangeField
              id="rl-diversity"
              label="Separación Δh"
              value={state.diversityOffsetM}
              min={0}
              max={diversityMaxM}
              step={0.01}
              unit="m"
              format={(v) => fmt(v)}
              onChange={(v) => update({ diversityOffsetM: v })}
            />
            <button
              type="button"
              disabled={vigants === null}
              onClick={() => vigants !== null && update({ diversityEnabled: true, diversityOffsetM: vigants })}
              className="rounded-md bg-amber-500/20 px-3 py-1 text-sm font-medium text-amber-100 ring-1 ring-amber-400/60 hover:bg-amber-500/30 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Aplicar Δh óptima Vigants{vigants !== null ? ` (${fmt(vigants)} m)` : ''}
            </button>
          </fieldset>
        </Panel>

        <Panel title="Fórmulas en vivo">
          <MathFormula display tex={`A_o = 92{,}45 + 20\\log ${texNum(state.distanceKm)} + 20\\log ${texNum(state.frequencyGHz, 3)} = ${texNum(budget.aoDb)}\\ \\text{dB}`} label="Atenuación de espacio libre" />
          <MathFormula display tex={`R_1 = \\sqrt{\\frac{\\lambda\\, d_1 d_2}{d}} = \\sqrt{\\frac{${texNum(clearance.wavelengthM, 4)}\\cdot ${texNum(d1 * 1000, 0)}\\cdot ${texNum(d2 * 1000, 0)}}{${texNum(state.distanceKm * 1000, 0)}}} = ${texNum(clearance.r1M)}\\ \\text{m}`} label="Radio de la primera zona de Fresnel" />
          <MathFormula
            display
            tex={
              atmosphere.kFactor === null
                ? `K \\to \\infty \\Rightarrow Z(K) = 0\\ \\text{m (ducting)}`
                : `Z(K) = \\frac{d_1 d_2}{2 K a_0} = \\frac{${texNum(d1)}\\cdot ${texNum(d2)}}{2\\cdot ${texNum(atmosphere.kFactor, 3)}\\cdot ${EARTH_RADIUS_KM}}\\cdot 1000 = ${texNum(result.currentBulgeAtObstacleM)}\\ \\text{m}`
            }
            label="Abultamiento de la Tierra ficticia"
          />
          {vigants !== null && (
            <MathFormula display tex={`\\Delta h = \\frac{\\lambda\\, d}{4 h_A} = \\frac{${texNum(clearance.wavelengthM, 4)}\\cdot ${texNum(state.distanceKm * 1000, 0)}}{4\\cdot ${texNum(state.towerAHeightM)}} = ${texNum(vigants)}\\ \\text{m}`} label="Separación de Vigants" />
          )}
          <p className="text-xs text-slate-500">Fuente: {scenario.sourceDoc}</p>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <MissionPanel title="Misiones de radioenlace" missions={RADIO_LINK_MISSIONS} state={state} onLoad={setState} {...missionProgress} />
        <RelatedFigures assetIds={[...new Set([...RADIO_LINK_FIGURES, ...scenario.relatedAssetIds])]} />
      </div>
    </div>
  );
}
