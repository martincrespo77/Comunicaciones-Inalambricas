import { Pause, Play } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { fmt, texNum } from '../../components/format';
import { MathFormula } from '../../components/MathFormula';
import { MissionPanel } from '../../components/MissionPanel';
import { RelatedFigures } from '../../components/RelatedFigures';
import { Badge, Panel, RangeField, SegmentedControl, type BadgeTone } from '../../components/ui';
import { HANDOVER_DELTA_LIMITS_DB, linearToDb, type HandoverMode, type Sectorization } from '../../domain/physics';
import {
  CDMA_DATA_RATES_BPS,
  CELLULAR_ACCESS,
  CELLULAR_FIGURES,
  CELLULAR_MISSIONS,
  CELLULAR_PRESETS,
  CLUSTER_SIZES,
  HANDOVER_CLASSES,
  HANDOVER_MODES,
  HANDOVER_THRESHOLD_RANGE_DBM,
  SECTORIZATIONS,
  evaluateCellularState,
  initialCellularState,
  withHandoverThresholds,
  type CellularAccessId,
  type CellularLabState,
  type ClusterCapacity,
  type HandoverClassId,
  type UniversalCapacity,
} from '../../data/unit3Scenarios';
import { useMissionProgress } from '../progress/useMissionProgress';
import { shouldAutoplayAnimations, useAnimationClock } from '../satellites/useAnimationClock';
import { GsmInspector } from './GsmInspector';
import { MOBILE_LINK_LABEL, mobileLinkStateAt } from './handoverLink';
import { HandoverScene } from './HandoverScene';
import { HexClusterScene } from './HexClusterScene';
import { CELL_CATEGORY_LABEL, HANDOVER_VERDICT_META, HANDOVER_VERDICT_ORDER } from './labels';

const CLUSTER_OPTIONS = CLUSTER_SIZES.map((n) => ({ id: String(n), label: `N = ${n}` }));
/** Fracción del trayecto BS1 → BS2 que recorre el móvil por segundo de animación. */
const MOBILE_SPEED_PER_SEC = 0.08;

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

type Capacity = ClusterCapacity | UniversalCapacity;
interface CapacityView<K extends Capacity['kind']> {
  readonly metrics: (c: Extract<Capacity, { kind: K }>, s: CellularLabState) => ReactNode;
  readonly formulas: (c: Extract<Capacity, { kind: K }>, s: CellularLabState) => ReactNode;
}

/** Modelo de C/I del apunte U3 por sectorización (TeX). */
const SECTOR_CI_TEX: Readonly<Record<Sectorization, string>> = {
  omni: '\\frac{Q^{n}}{6}',
  '120deg': '\\frac{1}{Q^{-n} + (Q+0{,}7)^{-n}}',
  '60deg': '(Q+0{,}7)^{n}',
};

function ciStatus(c: ClusterCapacity): { readonly tone: BadgeTone; readonly text: string; readonly color: string } {
  if (c.meetsCiRequirement) return { tone: 'emerald', text: 'Cumple el requisito de C/I', color: 'text-emerald-300' };
  if (c.ciMarginDb >= -0.5) return { tone: 'amber', text: 'Al límite (el apunte redondea C/I)', color: 'text-amber-300' };
  return { tone: 'rose', text: 'No cumple el requisito de C/I', color: 'text-rose-300' };
}

// Vista de capacidad por técnica de reuso: mapa `kind → vista` (sin `if` por tipo de acceso).
const CAPACITY_VIEWS: { readonly [K in Capacity['kind']]: CapacityView<K> } = {
  cluster: {
    metrics: (c, s) => {
      const status = ciStatus(c);
      return (
        <>
          <Metric label="C/I (primer anillo)" value={`${fmt(c.ciDb)} dB`} testId="cel-ci" tone={`text-lg ${status.color}`} />
          <Metric label="Requisito (C/I)min" value={`${fmt(s.requiredCiDb, 1)} dB`} />
          <Metric label="Interferentes activos" value={`${c.interferers} de 6`} testId="cel-interferers" />
          <Metric label="Canales por celda m" value={`${c.channelsPerCell}`} testId="cel-channels" tone="text-cyan-300" />
          <Metric label="Canales por sector" value={`${c.channelsPerSector}`} />
          <div className="col-span-2" data-testid="cel-ci-status">
            <Badge tone={status.tone}>{status.text}</Badge>
          </div>
        </>
      );
    },
    formulas: (c, s) => (
      <>
        <MathFormula display tex={`\\frac{C}{I} = ${SECTOR_CI_TEX[s.sectorization]} \\Rightarrow ${texNum(c.ciDb)}\\ \\text{dB}`} label="Relación portadora a interferencia" />
        <MathFormula
          display
          tex={`m = \\frac{B_t/B_c}{N}\\cdot k_{TDMA} = \\frac{${texNum(s.totalBandwidthMHz * 1000, 0)}/${texNum(s.channelBandwidthKHz, 0)}}{${s.clusterSizeN}}\\cdot ${s.timeSlotsPerCarrier} = ${c.channelsPerCell}`}
          label="Canales por celda"
        />
      </>
    ),
  },
  cdma: {
    metrics: (c) => (
      <>
        <Metric label="G_p = B_ss/B_d" value={`${fmt(c.cdma.processingGainDb)} dB`} testId="cel-gp" tone="text-lg text-cyan-300" />
        <Metric label="(C/I) requerida" value={`${fmt(linearToDb(c.cdma.requiredCiLinear))} dB`} />
        <Metric label="Usuarios base M" value={`${c.cdma.baseUsersM}`} testId="cel-cdma-m" />
        <Metric label="Canales por celda m" value={`${c.channelsPerCell}`} testId="cel-channels" tone="text-cyan-300" />
      </>
    ),
    formulas: (c, s) => (
      <>
        <MathFormula display tex={`G_p = \\frac{B_{ss}}{B_d} = \\frac{${texNum(s.spreadBandwidthMHz)}\\ \\text{MHz}}{${s.dataRateBps}\\ \\text{bps}} \\Rightarrow ${texNum(c.cdma.processingGainDb)}\\ \\text{dB}`} label="Ganancia de procesamiento CDMA" />
        <MathFormula display tex={`M = \\left\\lfloor\\frac{1/(C/I)}{1{,}5}\\right\\rfloor + 1 = ${c.cdma.baseUsersM},\\quad m = M\\cdot 2\\cdot 2{,}55 = ${c.channelsPerCell}`} label="Capacidad CDMA por celda" />
      </>
    ),
  },
};

function capacityView<K extends Capacity['kind']>(c: Extract<Capacity, { kind: K }>): CapacityView<K> {
  return CAPACITY_VIEWS[c.kind as K] as CapacityView<K>;
}

/** Lab U3-A: reuso por clúster, sectorización, capacidad FDMA/TDMA/CDMA, handover y arquitectura GSM. */
export function CellularLab({ active = true }: { active?: boolean }) {
  const [state, setState] = useState<CellularLabState>(() => initialCellularState());
  const [playing, setPlaying] = useState(shouldAutoplayAnimations);
  const elapsed = useAnimationClock(playing && active);
  const missionProgress = useMissionProgress();
  const evaluation = useMemo(() => evaluateCellularState(state), [state]);
  const update = (patch: Partial<CellularLabState>) => setState((s) => ({ ...s, ...patch }));
  const universal = evaluation.access.reuse === 'universal';
  const { handover } = evaluation;
  const verdict = HANDOVER_VERDICT_META[handover.diagnosis.verdict];
  const progress = (elapsed * MOBILE_SPEED_PER_SEC) % 1;
  const mobileState = mobileLinkStateAt(progress * evaluation.handoverDistanceM, handover);
  const hoClass = HANDOVER_CLASSES.find((c) => c.id === state.handoverClass);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Panel title="Lab U3-A — Redes celulares" subtitle={evaluation.preset.description}>
          <label htmlFor="cel-preset" className="mb-1 block text-sm text-slate-300">
            Preset celular
          </label>
          <select
            id="cel-preset"
            value={state.presetId}
            onChange={(e) => {
              const p = CELLULAR_PRESETS.find((x) => x.id === e.target.value);
              if (p) setState(initialCellularState(p.id));
            }}
            className="mb-3 w-full rounded-md border border-c3-edge bg-c3-bg px-2 py-1 text-sm text-slate-100"
          >
            {CELLULAR_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
          <div className="flex justify-center">
            <HexClusterScene reuseN={evaluation.sceneReuseN} sectorization={state.sectorization} reuseDistanceKm={evaluation.reuseDistanceKm} universalReuse={universal} />
          </div>
        </Panel>

        <Panel title="Telemetría celular" subtitle={evaluation.access.description}>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
            <Metric label="Q = D/R = √(3N)" value={fmt(evaluation.q)} testId="cel-q" />
            <Metric label="Distancia de reuso D" value={`${fmt(evaluation.reuseDistanceKm)} km`} testId="cel-d" />
            <div className="col-span-2">
              <Metric label="Tipo de celda" value={CELL_CATEGORY_LABEL[evaluation.cellCategory]} testId="cel-category" />
            </div>
            {capacityView(evaluation.capacity).metrics(evaluation.capacity, state)}
          </dl>
          <p className="mt-3 text-xs text-slate-500">Fuente: {evaluation.preset.sourceDoc}</p>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Panel title="Controles del sistema celular">
          <div className="space-y-2">
            <SegmentedControl<CellularAccessId> label="Técnica de acceso" options={CELLULAR_ACCESS} value={state.accessId} onChange={(id) => update({ accessId: id })} />
            {!universal && (
              <div>
                <SegmentedControl label="Tamaño de clúster N" options={CLUSTER_OPTIONS} value={String(state.clusterSizeN)} onChange={(id) => update({ clusterSizeN: Number(id) })} />
              </div>
            )}
            <div>
              <SegmentedControl<Sectorization> label="Sectorización" options={SECTORIZATIONS} value={state.sectorization} onChange={(id) => update({ sectorization: id })} />
              {universal && <p className="text-xs text-slate-500">En CDMA la capacidad usa la ganancia de sectorización 2,55 del apunte.</p>}
            </div>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <RangeField
              id="cel-radius"
              label="Radio de celda R"
              value={state.cellRadiusKm}
              min={0.1}
              max={20}
              step={0.1}
              unit="km"
              format={(v) => fmt(v, 1)}
              hint={CELL_CATEGORY_LABEL[evaluation.cellCategory]}
              onChange={(v) => update({ cellRadiusKm: v })}
            />
            {!universal && (
              <RangeField id="cel-exponent" label="Exponente de pérdidas n" value={state.pathLossExponent} min={2} max={5} step={0.1} unit="" format={(v) => fmt(v, 1)} onChange={(v) => update({ pathLossExponent: v })} />
            )}
            {universal && (
              <>
                <RangeField id="cel-bss" label="Ancho de banda expandido B_ss" value={state.spreadBandwidthMHz} min={1.25} max={20} step={0.25} unit="MHz" format={(v) => fmt(v, 2)} onChange={(v) => update({ spreadBandwidthMHz: v })} />
                <RangeField id="cel-ebio" label="E_b/I_0 requerida" value={state.ebIoDb} min={3} max={12} step={0.5} unit="dB" format={(v) => fmt(v, 1)} onChange={(v) => update({ ebIoDb: v })} />
                <div className="space-y-1">
                  <label htmlFor="cel-bd" className="block text-sm text-slate-300">
                    Tasa de datos B_d
                  </label>
                  <select
                    id="cel-bd"
                    value={state.dataRateBps}
                    onChange={(e) => {
                      const rate = CDMA_DATA_RATES_BPS.find((r) => String(r) === e.target.value);
                      if (rate !== undefined) update({ dataRateBps: rate });
                    }}
                    className="w-full rounded-md border border-c3-edge bg-c3-bg px-2 py-1 text-sm text-slate-100"
                  >
                    {CDMA_DATA_RATES_BPS.map((r) => (
                      <option key={r} value={r}>
                        {r.toLocaleString('es-AR')} bps
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}
          </div>
        </Panel>

        <Panel title="Fórmulas en vivo">
          <MathFormula display tex={`Q = \\frac{D}{R} = \\sqrt{3N} = \\sqrt{3\\cdot ${state.clusterSizeN}} = ${texNum(evaluation.q)},\\quad D = ${texNum(evaluation.reuseDistanceKm)}\\ \\text{km}`} label="Factor de reuso co-canal" />
          {capacityView(evaluation.capacity).formulas(evaluation.capacity, state)}
          <MathFormula display tex={`\\Delta = \\text{Umbral}_{HO} - \\text{Umbral}_{RX} = ${state.umbralHoDbm} - (${state.umbralRxDbm}) = ${texNum(handover.diagnosis.deltaDb, 0)}\\ \\text{dB}`} label="Margen de handover" />
        </Panel>
      </div>

      <Panel
        title="Simulador de handover"
        subtitle={`Recorrido BS1 → BS2 de √3·R = ${fmt(evaluation.handoverDistanceM / 1000)} km · rango óptimo ${HANDOVER_DELTA_LIMITS_DB.min}–${HANDOVER_DELTA_LIMITS_DB.max} dB`}
        actions={
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-pressed={playing}
            aria-label={playing ? 'Pausar animación del handover' : 'Reproducir animación del handover'}
            className="inline-flex items-center gap-1 rounded-md border border-c3-edge px-2 py-1 text-xs text-slate-200 hover:border-cyan-500/60"
          >
            {playing ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
            {playing ? 'Pausa' : 'Play'}
          </button>
        }
      >
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <div>
            <HandoverScene handover={handover} distanceM={evaluation.handoverDistanceM} umbralHoDbm={state.umbralHoDbm} umbralRxDbm={state.umbralRxDbm} progress={progress} />
            <p className="mt-1 text-xs text-slate-400" aria-live="off">
              Móvil: {MOBILE_LINK_LABEL[mobileState]}
            </p>
          </div>
          <div className="space-y-3">
            <div className="flex items-center gap-3" aria-label={`Semáforo de handover: ${verdict.label}`} role="img">
              {HANDOVER_VERDICT_ORDER.map((v) => (
                <span
                  key={v}
                  className="h-5 w-5 rounded-full border border-slate-600"
                  style={{ backgroundColor: v === handover.diagnosis.verdict ? HANDOVER_VERDICT_META[v].color : '#1e293b' }}
                />
              ))}
            </div>
            <p data-testid="ho-verdict">
              <Badge tone={verdict.tone}>
                {verdict.label} · Δ = {fmt(handover.diagnosis.deltaDb, 0)} dB
              </Badge>
            </p>
            <p className="text-xs text-slate-300">{handover.diagnosis.explanation}</p>
            <RangeField
              id="cel-umbral-ho"
              label="Umbral HO"
              value={state.umbralHoDbm}
              min={HANDOVER_THRESHOLD_RANGE_DBM.ho.min}
              max={HANDOVER_THRESHOLD_RANGE_DBM.ho.max}
              step={1}
              unit="dBm"
              onChange={(v) => setState((s) => withHandoverThresholds(s, { umbralHoDbm: v }))}
            />
            <RangeField
              id="cel-umbral-rx"
              label="Umbral RX"
              value={state.umbralRxDbm}
              min={HANDOVER_THRESHOLD_RANGE_DBM.rx.min}
              max={HANDOVER_THRESHOLD_RANGE_DBM.rx.max}
              step={1}
              unit="dBm"
              hint="Si cruzás los umbrales, el otro se ajusta para mantener HO > RX."
              onChange={(v) => setState((s) => withHandoverThresholds(s, { umbralRxDbm: v }))}
            />
            <SegmentedControl<HandoverMode> label="Modo de handover" options={HANDOVER_MODES} value={state.handoverMode} onChange={(id) => update({ handoverMode: id })} />
            <p data-testid="ho-dual-zone" className="text-xs text-slate-300">
              {handover.dualChannelZone
                ? `Zona de doble enlace: ${fmt(handover.dualChannelZone.startM, 0)}–${fmt(handover.dualChannelZone.endM, 0)} m (el móvil mantiene BS1 y BS2 a la vez).`
                : handover.callDropRisk
                  ? 'Hard handover con Δ insuficiente: la llamada puede cortarse antes de completar el traspaso.'
                  : 'Hard handover: se libera BS1 al conmutar a BS2 (sin doble enlace).'}
            </p>
            <div>
              <SegmentedControl<HandoverClassId> label="Clasificación del handover" options={HANDOVER_CLASSES} value={state.handoverClass} onChange={(id) => update({ handoverClass: id })} />
              {hoClass && (
                <p className="mt-1 text-xs text-slate-300" data-testid="ho-class">
                  Controla: <span className="text-cyan-300">{hoClass.controller}</span>. {hoClass.description}
                </p>
              )}
            </div>
          </div>
        </div>
      </Panel>

      <GsmInspector />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <MissionPanel title="Misiones de redes celulares" missions={CELLULAR_MISSIONS} state={state} onLoad={setState} {...missionProgress} />
        <RelatedFigures assetIds={CELLULAR_FIGURES} />
      </div>
    </div>
  );
}
