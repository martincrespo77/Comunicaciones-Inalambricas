import { Pause, Play } from 'lucide-react';
import { useMemo, useState } from 'react';
import { fmt, texNum } from '../../components/format';
import { MathFormula } from '../../components/MathFormula';
import { MissionPanel } from '../../components/MissionPanel';
import { RelatedFigures } from '../../components/RelatedFigures';
import { Badge, Panel, RangeField, SegmentedControl } from '../../components/ui';
import { FREE_SPACE_IMPEDANCE_OHMS, type NearFieldSourceType } from '../../domain/physics';
import {
  DISTANCE_STEPS_M,
  NEAR_FIELD_FIGURES,
  NEAR_FIELD_FREQUENCIES,
  NEAR_FIELD_MISSIONS,
  NEAR_FIELD_SOURCE_DOC,
  SOURCE_TYPES,
  evaluateNearFieldState,
  initialNearFieldState,
  nearestDistanceStepIndex,
  type NearFieldFrequencyId,
  type NearFieldLabState,
} from '../../data/unit3Scenarios';
import { useMissionProgress } from '../progress/useMissionProgress';
import { shouldAutoplayAnimations, useAnimationClock } from '../satellites/useAnimationClock';
import { FIELD_REGION_META, formatDistance } from './labels';
import { NearFieldScene } from './NearFieldScene';
import { TechComparator, TechSelectionChallenge } from './ShortRangeTechPanel';

/** Z(kr) de cada emisor en TeX (mapa `sourceType → fórmula`). */
const IMPEDANCE_TEX: Readonly<Record<NearFieldSourceType, string>> = {
  'magnetic-loop': 'Z_{lazo} = Z_0\\frac{kr}{\\sqrt{1+(kr)^2}}',
  'electric-dipole': 'Z_{dipolo} = Z_0\\frac{\\sqrt{1+(kr)^2}}{kr}',
};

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

/** Lab U3-B: campo cercano vs lejano, impedancia de onda y tecnologías de corto alcance. */
export function NearFieldLab({ active = true }: { active?: boolean }) {
  const [state, setState] = useState<NearFieldLabState>(() => initialNearFieldState());
  const [playing, setPlaying] = useState(shouldAutoplayAnimations);
  const elapsed = useAnimationClock(playing && active);
  const missionProgress = useMissionProgress();
  const evaluation = useMemo(() => evaluateNearFieldState(state), [state]);
  const { wave } = evaluation;
  const region = FIELD_REGION_META[wave.region];
  const update = (patch: Partial<NearFieldLabState>) => setState((s) => ({ ...s, ...patch }));
  const distanceIndex = nearestDistanceStepIndex(state.distanceM);
  const zRelation = wave.waveImpedanceOhms < FREE_SPACE_IMPEDANCE_OHMS ? '<' : '>';

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Panel
          title="Lab U3-B — Campo cercano y corto alcance"
          subtitle="El límite radiánico r₀ = λ/2π separa el campo reactivo (acoplamiento) de la onda plana radiada"
          actions={
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              aria-pressed={playing}
              aria-label={playing ? 'Pausar animación de campo cercano' : 'Reproducir animación de campo cercano'}
              className="inline-flex items-center gap-1 rounded-md border border-c3-edge px-2 py-1 text-xs text-slate-200 hover:border-cyan-500/60"
            >
              {playing ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
              {playing ? 'Pausa' : 'Play'}
            </button>
          }
        >
          <NearFieldScene state={state} evaluation={evaluation} elapsedSec={elapsed} />
        </Panel>

        <Panel title="Telemetría de campo" subtitle={`f = ${fmt(evaluation.frequencyHz / 1e6, 3)} MHz`}>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
            <Metric label="Longitud de onda λ" value={formatDistance(wave.wavelengthM)} testId="nf-lambda" />
            <Metric label="Límite r₀ = λ/2π" value={formatDistance(wave.boundaryMeters)} testId="nf-boundary" tone="text-cyan-300" />
            <Metric label="Distancia r" value={formatDistance(state.distanceM)} testId="nf-distance" />
            <Metric label="kr = r/r₀" value={fmt(wave.kr, 3)} testId="nf-kr" />
            <div className="col-span-2">
              <dt className="text-xs text-slate-400">Región</dt>
              <dd data-testid="nf-region">
                <Badge tone={region.tone}>{region.label}</Badge>
              </dd>
            </div>
            <div className="col-span-2">
              <Metric label="Impedancia de onda Z = E/H" value={`${fmt(wave.waveImpedanceOhms, 1)} Ω (${zRelation} 377 Ω)`} testId="nf-impedance" tone="text-lg text-cyan-300" />
            </div>
            <Metric label="Atenuación de E" value={wave.electricDecayLaw} testId="nf-e-decay" />
            <Metric label="Atenuación de H" value={wave.magneticDecayLaw} testId="nf-h-decay" />
            <div className="col-span-2" data-testid="nf-coupling">
              <Badge tone={wave.inductiveCouplingViable ? 'emerald' : 'slate'}>
                {wave.inductiveCouplingViable ? 'Acoplamiento inductivo viable' : 'Sin acoplamiento inductivo'}
              </Badge>
            </div>
          </dl>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Panel title="Controles del emisor">
          <div className="space-y-2">
            <SegmentedControl<NearFieldFrequencyId> label="Frecuencia" options={NEAR_FIELD_FREQUENCIES} value={state.frequencyId} onChange={(id) => update({ frequencyId: id })} />
            <div>
              <SegmentedControl<NearFieldSourceType> label="Tipo de fuente" options={SOURCE_TYPES} value={state.sourceType} onChange={(id) => update({ sourceType: id })} />
            </div>
          </div>
          <div className="mt-3">
            <RangeField
              id="nf-distance-slider"
              label="Distancia al receptor r"
              value={distanceIndex}
              min={0}
              max={DISTANCE_STEPS_M.length - 1}
              step={1}
              unit=""
              format={(i) => formatDistance(DISTANCE_STEPS_M[i] ?? state.distanceM)}
              valueText={formatDistance(state.distanceM)}
              hint="Escala progresiva de 1 cm a 100 m"
              onChange={(i) => update({ distanceM: DISTANCE_STEPS_M[Math.round(i)] ?? state.distanceM })}
            />
          </div>
        </Panel>

        <Panel title="Fórmulas en vivo">
          <MathFormula display tex={`r_0 = \\frac{\\lambda}{2\\pi} = \\frac{${texNum(wave.wavelengthM, 3)}\\ \\text{m}}{2\\pi} = ${texNum(wave.boundaryMeters, 3)}\\ \\text{m}`} label="Límite de campo cercano" />
          <MathFormula display tex={`Z_0 = 120\\pi \\approx ${FREE_SPACE_IMPEDANCE_OHMS}\\ \\Omega,\\quad kr = \\frac{r}{r_0} = ${texNum(wave.kr, 3)}`} label="Impedancia del espacio libre" />
          <MathFormula display tex={`${IMPEDANCE_TEX[state.sourceType]} = ${texNum(wave.waveImpedanceOhms, 1)}\\ \\Omega`} label="Impedancia de onda del emisor" />
          <MathFormula display tex={`\\text{Cercano: } E \\propto \\frac{1}{r^3},\\ H \\propto \\frac{1}{r^2};\\quad \\text{Lejano: } E, H \\propto \\frac{1}{r}`} label="Leyes de atenuación" />
          <p className="text-xs text-slate-500">Fuente: {NEAR_FIELD_SOURCE_DOC}</p>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <TechComparator />
        <TechSelectionChallenge state={state} onAnswer={(caseId, tech) => setState((s) => ({ ...s, techAnswers: { ...s.techAnswers, [caseId]: tech } }))} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <MissionPanel title="Misiones de campo cercano" missions={NEAR_FIELD_MISSIONS} state={state} onLoad={setState} {...missionProgress} />
        <RelatedFigures assetIds={NEAR_FIELD_FIGURES} />
      </div>
    </div>
  );
}
