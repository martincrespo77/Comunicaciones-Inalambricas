import { Pause, Play } from 'lucide-react';
import { useMemo, useState } from 'react';
import { MathFormula } from '../../components/MathFormula';
import { Badge, Panel, RangeField, SegmentedControl, type BadgeTone } from '../../components/ui';
import { ionosphericSkipZone, radioBandForFrequencyMHz, type IonosphericRegime } from '../../domain/physics';
import {
  HF_STATION_HEIGHTS_M,
  IONOSPHERE_MISSIONS,
  IONOSPHERE_PRESETS,
  evaluateIonosphereState,
  findIonospherePreset,
  initialIonosphereState,
  type IonosphereLabState,
  type IonospherePresetId,
} from '../../data/unit1Scenarios';
import { shouldAutoplayAnimations, useAnimationClock } from '../satellites/useAnimationClock';
import { fmt, texNum } from '../../components/format';
import { IonosphereScene } from './IonosphereScene';
import { MissionPanel } from '../../components/MissionPanel';
import { RelatedFigures } from '../../components/RelatedFigures';
import { useMissionProgress } from '../progress/useMissionProgress';

const REGIME_META: Readonly<Record<IonosphericRegime, { readonly label: string; readonly tone: BadgeTone }>> = {
  'ground-wave': { label: 'Onda de superficie (LF/MF)', tone: 'cyan' },
  'space-wave-los': { label: 'Onda espacial LOS (perfora la ionosfera)', tone: 'slate' },
  'absorbed-d-layer': { label: 'Absorbida en la capa D', tone: 'rose' },
  'penetrates-ionosphere': { label: 'Atraviesa la ionosfera (f > MUF)', tone: 'rose' },
  'reflected-optimal': { label: 'Reflexión óptima (f ≤ FOT)', tone: 'emerald' },
  'reflected-marginal': { label: 'Reflexión marginal (FOT < f ≤ MUF)', tone: 'amber' },
};

const IONOSPHERE_FIGURES = ['u1-enacom-bandas', 'u1-gases-atmosfericos'] as const;

export function IonosphereLab({ active = true }: { active?: boolean }) {
  const [state, setState] = useState<IonosphereLabState>(() => initialIonosphereState());
  const missionProgress = useMissionProgress();
  const [playing, setPlaying] = useState(shouldAutoplayAnimations);
  const elapsed = useAnimationClock(playing && active);

  const evaluation = useMemo(() => evaluateIonosphereState(state), [state]);
  const { outcome, preset, groundRangeKm } = evaluation;
  const skipZone = ionosphericSkipZone(groundRangeKm, outcome.skipDistanceKm);
  const band = radioBandForFrequencyMHz(state.frequencyMHz);
  const meta = REGIME_META[outcome.regime];
  const update = (patch: Partial<IonosphereLabState>) => setState((s) => ({ ...s, ...patch }));

  const selectPreset = (id: IonospherePresetId) => update({ presetId: id, criticalFreqMHz: findIonospherePreset(id).criticalFreqMHz });

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Panel
          title="Lab U1-A — Ionosfera HF"
          subtitle={preset.description}
          actions={
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              aria-pressed={playing}
              aria-label={playing ? 'Pausar animación de la ionosfera' : 'Reproducir animación de la ionosfera'}
              className="inline-flex items-center gap-1 rounded-md border border-c3-edge px-3 py-1 text-sm text-slate-200 hover:border-cyan-500/60"
            >
              {playing ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
              {playing ? 'Pausa' : 'Play'}
            </button>
          }
        >
          <div className="mb-3">
            <SegmentedControl label="Preset horario y estacional" options={IONOSPHERE_PRESETS.map((p) => ({ id: p.id, label: p.label }))} value={state.presetId} onChange={selectPreset} />
          </div>
          <IonosphereScene evaluation={evaluation} skipZone={skipZone} elapsedSec={elapsed} regimeLabel={meta.label} />
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-sm text-slate-400">Régimen:</span>
            <span data-testid="ionosphere-regime">
              <Badge tone={meta.tone}>{meta.label}</Badge>
            </span>
            <Badge tone={preset.isDaytime ? 'amber' : 'slate'}>{preset.isDaytime ? '☀ Día' : '☾ Noche'}</Badge>
            <Badge>LUF {fmt(preset.lufMHz, 1)} MHz</Badge>
          </div>
          <p className="mt-2 rounded-lg border border-c3-edge bg-c3-bg/60 p-2 text-sm text-slate-200" aria-label="Explicación para el oral">
            {outcome.explanation}
          </p>
        </Panel>

        <div className="space-y-4">
          <Panel title="Controles" subtitle="Mové f, θᵢ y f_c y mirá cómo cambian MUF, FOT y el régimen">
            <div className="space-y-3">
              <RangeField
                id="iono-frequency"
                label={`Frecuencia (${band})`}
                value={state.frequencyMHz}
                min={0.5}
                max={100}
                step={0.1}
                unit="MHz"
                format={(v) => fmt(v, 1)}
                onChange={(v) => update({ frequencyMHz: v })}
              />
              <RangeField
                id="iono-angle"
                label="Ángulo de incidencia θᵢ (0° = NVIS)"
                value={state.incidenceAngleDeg}
                min={0}
                max={75}
                step={1}
                unit="°"
                onChange={(v) => update({ incidenceAngleDeg: v })}
              />
              <RangeField
                id="iono-fc"
                label="Frecuencia crítica f_c"
                value={state.criticalFreqMHz}
                min={3}
                max={12}
                step={0.1}
                unit="MHz"
                format={(v) => fmt(v, 1)}
                onChange={(v) => update({ criticalFreqMHz: v })}
              />
            </div>
          </Panel>

          <Panel title="Fórmulas en vivo">
            <dl className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <dt className="text-slate-400">MUF</dt>
                <dd className="font-mono text-cyan-300" data-testid="muf-value">
                  {fmt(outcome.mufMHz)} MHz
                </dd>
              </div>
              <div>
                <dt className="text-slate-400">FOT</dt>
                <dd className="font-mono text-emerald-300" data-testid="fot-value">
                  {fmt(outcome.fotMHz)} MHz
                </dd>
              </div>
            </dl>
            <MathFormula display tex={`\\text{MUF} = \\frac{f_c}{\\cos\\theta_i} = \\frac{${texNum(state.criticalFreqMHz, 1)}}{\\cos ${state.incidenceAngleDeg}^\\circ} = ${texNum(outcome.mufMHz)}\\ \\text{MHz}`} label="MUF igual a f c sobre coseno de theta i" />
            <MathFormula display tex={`\\text{FOT} = 0{,}85\\cdot\\text{MUF} = ${texNum(outcome.fotMHz)}\\ \\text{MHz}`} label="FOT igual a 0,85 por MUF" />
            <MathFormula
              display
              tex={`d_{\\text{horiz}} = 4{,}12\\left(\\sqrt{h_e}+\\sqrt{h_r}\\right) = 4{,}12\\left(\\sqrt{${HF_STATION_HEIGHTS_M.tx}}+\\sqrt{${HF_STATION_HEIGHTS_M.rx}}\\right) = ${texNum(groundRangeKm, 1)}\\ \\text{km}`}
              label="Horizonte radioeléctrico"
            />
            <p className="text-sm text-slate-300">
              {outcome.skipDistanceKm === null ? (
                'Sin retorno ionosférico: no hay salto.'
              ) : (
                <>
                  Salto <span className="font-mono">2·h_v·tan θᵢ</span> con h_v = {outcome.virtualHeightKm} km:{' '}
                  <span className="font-mono text-cyan-300" data-testid="skip-distance">{Math.round(outcome.skipDistanceKm)} km</span>.{' '}
                  {skipZone ? `Zona de silencio entre ${Math.round(skipZone.startKm)} y ${Math.round(skipZone.endKm)} km.` : 'Sin zona de silencio (NVIS).'}
                </>
              )}
            </p>
          </Panel>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <MissionPanel title="Misiones HF" missions={IONOSPHERE_MISSIONS} state={state} onLoad={setState} {...missionProgress} />
        <RelatedFigures assetIds={IONOSPHERE_FIGURES} />
      </div>
    </div>
  );
}
