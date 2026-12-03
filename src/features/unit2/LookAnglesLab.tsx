import { useMemo, useState } from 'react';
import { fmt, texNum } from '../../components/format';
import { MathFormula } from '../../components/MathFormula';
import { MissionPanel } from '../../components/MissionPanel';
import { RelatedFigures } from '../../components/RelatedFigures';
import { Badge, Panel, RangeField, SegmentedControl } from '../../components/ui';
import { EARTH_RADIUS_LOOK_ANGLES_KM, GEO_ORBIT_RADIUS_KM } from '../../domain/physics';
import {
  ANTENNA_TYPES,
  LOOK_ANGLES_FIGURES,
  LOOK_ANGLES_FREQUENCIES_GHZ,
  LOOK_ANGLES_MISSIONS,
  LOOK_ANGLES_PRESETS,
  clampLookAnglesMispointing,
  evaluateLookAnglesState,
  findLookAnglesPreset,
  initialLookAnglesState,
  parcial2017GtReference,
  type AntennaKind,
  type LookAnglesLabState,
} from '../../data/unit2Scenarios';
import { useMissionProgress } from '../progress/useMissionProgress';
import { quadrantLabel } from './labels';
import { LookAnglesScene } from './LookAnglesScene';

const FREQUENCY_OPTIONS = LOOK_ANGLES_FREQUENCIES_GHZ.map((f) => ({ id: String(f), label: `${f} GHz` }));
const PARCIAL_REFERENCE = parcial2017GtReference();

function Metric({ label, value, testId, tone = 'text-slate-100' }: { label: string; value: string; testId?: string; tone?: string }) {
  return (
    <div>
      <dt className="text-xs text-slate-400">{label}</dt>
      <dd className={`font-mono text-sm ${tone}`} data-testid={testId}>
        {value}
      </dd>
    </div>
  );
}

function NoiseShareBar({ label, pct, kelvin, color }: { label: string; pct: number; kelvin: number; color: string }) {
  return (
    <li>
      <div className="flex justify-between text-xs text-slate-300">
        <span>{label}</span>
        <span className="font-mono">
          {fmt(kelvin, 1)} K · {fmt(pct, 1)} %
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded bg-c3-edge" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Number(pct.toFixed(1))}>
        <div className={`h-full ${color}`} style={{ width: `${Math.min(100, pct)}%` }} />
      </div>
    </li>
  );
}

/** Lab U2-A: ángulos de apuntamiento a un GEO, lluvia oblicua, temperatura de ruido y G/T. */
export function LookAnglesLab() {
  const [state, setState] = useState<LookAnglesLabState>(() => initialLookAnglesState());
  const missionProgress = useMissionProgress();
  const update = (patch: Partial<LookAnglesLabState>) => setState((s) => clampLookAnglesMispointing({ ...s, ...patch }));
  const evaluation = useMemo(() => evaluateLookAnglesState(state), [state]);
  const { look, receive, rain, noiseShares, preset } = evaluation;
  const isParcialCase = state.presetId === 'parcial-2017-gt';
  const gtTone = receive === null ? 'text-rose-300' : receive.gOverTDbK >= 20 ? 'text-emerald-300' : receive.gOverTDbK >= 16 ? 'text-amber-300' : 'text-rose-300';

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Panel title="Lab U2-A — Apuntamiento y G/T" subtitle={preset.description}>
          <label htmlFor="la-preset" className="mb-1 block text-sm text-slate-300">
            Preset geográfico
          </label>
          <select
            id="la-preset"
            value={state.presetId}
            onChange={(e) => {
              const p = LOOK_ANGLES_PRESETS.find((x) => x.id === e.target.value);
              if (p) setState(initialLookAnglesState(p.id));
            }}
            className="mb-3 w-full rounded-md border border-c3-edge bg-c3-bg px-2 py-1 text-sm text-slate-100"
          >
            {LOOK_ANGLES_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
          <LookAnglesScene state={state} evaluation={evaluation} />
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-slate-400">Visibilidad GEO:</span>
            <span data-testid="la-visibility">
              <Badge tone={look.isVisible ? 'emerald' : 'rose'}>{look.isVisible ? 'Visible sobre el horizonte' : 'Bajo el horizonte (θ ≤ 0°)'}</Badge>
            </span>
            <Badge>{findLookAnglesPreset(state.presetId).satelliteLabel}</Badge>
          </div>
        </Panel>

        <Panel title="Telemetría" subtitle={`Estación ${fmt(state.stationLatDeg, 2)}°, ${fmt(state.stationLonDeg, 2)}° → GEO ${fmt(state.satLonDeg, 1)}°`}>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
            <Metric label="Elevación θ" value={`${fmt(look.elevationDeg, 2)}°`} testId="la-elevation" tone={look.isVisible ? 'text-cyan-300' : 'text-rose-300'} />
            <Metric label="Azimut φ" value={`${fmt(look.azimuthDeg, 2)}°`} testId="la-azimuth" tone="text-cyan-300" />
            <div className="col-span-2">
              <Metric label="Cuadrante" value={quadrantLabel(look.quadrant)} testId="la-quadrant" />
            </div>
            <Metric label="Ganancia G" value={`${fmt(evaluation.gainDbi)} dBi`} />
            <Metric label="θ₋₃dB" value={`${fmt(evaluation.beamwidth3dBDeg, 3)}°`} />
            <Metric label="L_α (desapuntamiento)" value={receive ? `${fmt(receive.mispointingLossDb)} dB` : '—'} testId="la-mispointing-loss" />
            <Metric label="L_ll (lluvia 0,01 %)" value={rain ? `${fmt(rain.rainLossDb)} dB` : '—'} testId="la-rain-loss" />
            <Metric label={state.rainRateMmH > 0 ? 'T_All (antena con lluvia)' : 'T_A (cielo + suelo)'} value={receive ? `${fmt(receive.antennaTempK, 1)} K` : '—'} />
            <Metric label="T_s del sistema" value={receive ? `${fmt(receive.noise.systemTempK, 1)} K` : '—'} testId="la-system-temp" />
            <div className="col-span-2">
              <Metric label="Factor de mérito G/T" value={receive ? `${fmt(receive.gOverTDbK)} dB/K` : 'Sin enlace'} testId="la-gt" tone={`text-lg ${gtTone}`} />
            </div>
          </dl>
          {receive && noiseShares && (
            <div className="mt-3">
              <p className="mb-1 text-sm font-medium text-slate-200">Contribuciones al ruido T_s</p>
              <ul className="space-y-2" aria-label="Desglose de ruido del sistema">
                <NoiseShareBar label="Antena T_A/L" pct={noiseShares.antennaPct} kelvin={receive.noise.antennaContributionK} color="bg-sky-400" />
                <NoiseShareBar label="Guía/atenuador 290·(1 − 1/L)" pct={noiseShares.linePct} kelvin={receive.noise.lineContributionK} color="bg-amber-400" />
                <NoiseShareBar label="LNA T_e = 290·(F − 1)" pct={noiseShares.receiverPct} kelvin={receive.noise.receiverContributionK} color="bg-violet-400" />
              </ul>
            </div>
          )}
          {isParcialCase && (
            <div className="mt-3 rounded-lg border border-amber-500/40 bg-amber-500/5 p-2 text-sm" aria-label="Referencia del parcial">
              <p className="font-medium text-amber-200">Parcial 2017 Ej. 5 / 2022 Ej. 4 (satélite: T_A = 290 K, G = 38 dBi)</p>
              <p className="font-mono text-xs text-slate-200" data-testid="la-parcial-reference">
                T_s = {fmt(PARCIAL_REFERENCE.systemTempK, 1)} K · G/T = {fmt(PARCIAL_REFERENCE.gOverTDbK)} dB/K · C/N₀ = {fmt(PARCIAL_REFERENCE.cNoDbHz, 1)} dB-Hz
              </p>
            </div>
          )}
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Panel title="Controles de la estación terrena">
          <div className="grid gap-3 sm:grid-cols-2">
            <RangeField id="la-lat" label="Latitud de la estación" value={state.stationLatDeg} min={-90} max={90} step={0.01} unit="°" format={(v) => fmt(v)} onChange={(v) => update({ stationLatDeg: v })} />
            <RangeField id="la-lon" label="Longitud de la estación" value={state.stationLonDeg} min={-180} max={180} step={0.01} unit="°" format={(v) => fmt(v)} onChange={(v) => update({ stationLonDeg: v })} />
            <RangeField id="la-sat-lon" label="Longitud del satélite GEO" value={state.satLonDeg} min={-180} max={180} step={0.1} unit="°" format={(v) => fmt(v, 1)} onChange={(v) => update({ satLonDeg: v })} />
            <RangeField id="la-diameter" label="Diámetro D" value={state.diameterM} min={0.6} max={6} step={0.1} unit="m" format={(v) => fmt(v, 1)} onChange={(v) => update({ diameterM: v })} />
            <RangeField
              id="la-mispointing"
              label="Desapuntamiento α"
              value={state.mispointingDeg}
              min={0}
              max={Number(evaluation.maxMispointingDeg.toFixed(4))}
              step={0.001}
              unit="°"
              format={(v) => fmt(v, 3)}
              hint={`Acotado a θ₋₃dB/2 = ${fmt(evaluation.maxMispointingDeg, 3)}°`}
              onChange={(v) => update({ mispointingDeg: v })}
            />
            <RangeField id="la-line-loss" label="Pérdida de guía L" value={state.lineLossDb} min={0.2} max={3} step={0.1} unit="dB" format={(v) => fmt(v, 1)} onChange={(v) => update({ lineLossDb: v })} />
            <RangeField id="la-nf" label="Figura de ruido del LNA F" value={state.lnaNoiseFigureDb} min={0.5} max={4} step={0.1} unit="dB" format={(v) => fmt(v, 1)} onChange={(v) => update({ lnaNoiseFigureDb: v })} />
            <RangeField id="la-rain" label="Lluvia R₀,₀₁" value={state.rainRateMmH} min={0} max={100} step={1} unit="mm/h" onChange={(v) => update({ rainRateMmH: v })} />
          </div>
          <div className="mt-3 space-y-2">
            <SegmentedControl<AntennaKind> label="Tipo de antena" options={ANTENNA_TYPES} value={state.antennaKind} onChange={(id) => update({ antennaKind: id })} />
            <div>
              <SegmentedControl label="Frecuencia" options={FREQUENCY_OPTIONS} value={String(state.frequencyGHz)} onChange={(id) => update({ frequencyGHz: Number(id) })} />
            </div>
          </div>
        </Panel>

        <Panel title="Fórmulas en vivo">
          <MathFormula
            display
            tex={`\\theta = \\arctan\\frac{\\cos L_a\\cos\\Delta L - R_e/h}{\\sin[\\arccos(\\cos L_a\\cos\\Delta L)]},\\ \\frac{R_e}{h} = \\frac{${EARTH_RADIUS_LOOK_ANGLES_KM}}{${GEO_ORBIT_RADIUS_KM}} \\Rightarrow \\theta = ${texNum(look.elevationDeg)}^\\circ`}
            label="Elevación hacia el satélite geoestacionario"
          />
          <MathFormula display tex={`G = 10\\log\\left[\\eta\\left(\\frac{\\pi D f}{c}\\right)^2\\right] = ${texNum(evaluation.gainDbi)}\\ \\text{dBi},\\ \\theta_{-3dB} = 75\\frac{\\lambda}{D} = ${texNum(evaluation.beamwidth3dBDeg, 3)}^\\circ`} label="Ganancia y ancho de haz" />
          {receive && (
            <>
              <MathFormula display tex={`L_\\alpha = 12\\left(\\frac{\\alpha}{\\theta_{-3dB}}\\right)^2 = 12\\left(\\frac{${texNum(state.mispointingDeg, 3)}}{${texNum(evaluation.beamwidth3dBDeg, 3)}}\\right)^2 = ${texNum(receive.mispointingLossDb)}\\ \\text{dB}`} label="Pérdida por desapuntamiento" />
              {rain && rain.rainLossDb > 0 && (
                <MathFormula display tex={`L_{ll} = \\gamma\\, d\\, r_{0,01} = ${texNum(rain.specificAttenuationDbPerKm, 3)}\\cdot ${texNum(rain.slantPathKm)}\\cdot ${texNum(rain.reductionFactor, 3)} = ${texNum(rain.rainLossDb)}\\ \\text{dB}`} label="Atenuación por lluvia en trayecto oblicuo" />
              )}
              <MathFormula display tex={`T_s = \\frac{T_A}{L} + 290\\left(1-\\frac{1}{L}\\right) + T_e = ${texNum(receive.noise.systemTempK, 1)}\\ \\text{K}`} label="Temperatura de ruido del sistema" />
              <MathFormula display tex={`\\frac{G}{T} = G - L_\\alpha - 10\\log T_s = ${texNum(receive.gOverTDbK)}\\ \\text{dB/K}`} label="Factor de mérito" />
            </>
          )}
          <p className="text-xs text-slate-500">Fuente: {preset.sourceDoc}</p>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <MissionPanel title="Misiones de apuntamiento y G/T" missions={LOOK_ANGLES_MISSIONS} state={state} onLoad={setState} {...missionProgress} />
        <RelatedFigures assetIds={LOOK_ANGLES_FIGURES} />
      </div>
    </div>
  );
}
