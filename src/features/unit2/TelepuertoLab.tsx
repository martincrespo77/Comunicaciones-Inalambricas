import { Pause, Play } from 'lucide-react';
import { useMemo, useState } from 'react';
import { fmt, texNum } from '../../components/format';
import { MathFormula } from '../../components/MathFormula';
import { MissionPanel } from '../../components/MissionPanel';
import { RelatedFigures } from '../../components/RelatedFigures';
import { Badge, Panel, RangeField, SegmentedControl } from '../../components/ui';
import { MANUAL_MODCOD_TABLE, dbToLinear } from '../../domain/physics';
import {
  ACCESS_MODES,
  TELEPUERTO_FIGURES,
  TELEPUERTO_MISSIONS,
  TELEPUERTO_PRESETS,
  evaluateTelepuertoState,
  initialTelepuertoState,
  telepuertoMaxMispointingDeg,
  type TelepuertoAccessMode,
  type TelepuertoLabState,
} from '../../data/unit2Scenarios';
import { useMissionProgress } from '../progress/useMissionProgress';
import { shouldAutoplayAnimations, useAnimationClock } from '../satellites/useAnimationClock';
import { HPA_REGIME_META, LINK_STATUS_META, formatBer } from './labels';
import { TelepuertoScene } from './TelepuertoScene';

const MAX_MISPOINTING_DEG = telepuertoMaxMispointingDeg();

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

const mbps = (bps: number) => `${fmt(bps / 1e6, 2)} Mbps`;

/** Lab U2-B: Telepuerto del Batallón 602 — TDMA iDirect con ACM vs FDMA manual, back-off e IM. */
export function TelepuertoLab({ active = true }: { active?: boolean }) {
  const [state, setState] = useState<TelepuertoLabState>(() => initialTelepuertoState());
  const missionProgress = useMissionProgress();
  const [playing, setPlaying] = useState(shouldAutoplayAnimations);
  const elapsed = useAnimationClock(playing && active);
  const update = (patch: Partial<TelepuertoLabState>) => setState((s) => ({ ...s, ...patch }));
  const evaluation = useMemo(() => evaluateTelepuertoState(state), [state]);
  const { link, hpa, carrier, cn, modcodLink, preset } = evaluation;
  const status = LINK_STATUS_META[modcodLink.status];
  const regime = HPA_REGIME_META[hpa.operatingRegime];
  const acm = evaluation.acmActive;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Panel
          title="Lab U2-B — Telepuerto Batallón 602"
          subtitle={preset.description}
          actions={
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              aria-pressed={playing}
              aria-label={playing ? 'Pausar animación del telepuerto' : 'Reproducir animación del telepuerto'}
              className="inline-flex items-center gap-1 rounded-md border border-c3-edge px-3 py-1 text-sm text-slate-200 hover:border-cyan-500/60"
            >
              {playing ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
              {playing ? 'Pausa' : 'Play'}
            </button>
          }
        >
          <label htmlFor="tp-preset" className="mb-1 block text-sm text-slate-300">
            Escenario del telepuerto
          </label>
          <select
            id="tp-preset"
            value={state.presetId}
            onChange={(e) => {
              const p = TELEPUERTO_PRESETS.find((x) => x.id === e.target.value);
              if (p) setState(initialTelepuertoState(p.id));
            }}
            className="mb-3 w-full rounded-md border border-c3-edge bg-c3-bg px-2 py-1 text-sm text-slate-100"
          >
            {TELEPUERTO_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
          <div className="mb-3">
            <SegmentedControl<TelepuertoAccessMode> label="Modo de acceso" options={ACCESS_MODES} value={state.accessMode} onChange={(id) => update({ accessMode: id })} />
          </div>
          <TelepuertoScene evaluation={evaluation} elapsedSec={elapsed} />
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-slate-400">Enlace:</span>
            <span data-testid="tp-link-status">
              <Badge tone={status.tone}>{status.label}</Badge>
            </span>
            <span data-testid="tp-hpa-regime">
              <Badge tone={regime.tone}>{regime.label}</Badge>
            </span>
          </div>
        </Panel>

        <Panel title="Telemetría del enlace" subtitle={`θ hub = ${fmt(evaluation.elevationDeg, 2)}° · d = ${fmt(evaluation.slantRangeKm, 0)} km`}>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
            <Metric label="PIRE de saturación" value={`${fmt(evaluation.saturatedEirpDbw)} dBW`} />
            <Metric label="PIRE efectiva / portadora" value={`${fmt(hpa.eirpPerCarrierDbw)} dBW`} testId="tp-eirp" />
            <Metric label="(C/N₀)_up" value={`${fmt(link.cNoUpDbHz)} dB-Hz`} testId="tp-cno-up" />
            <Metric label="(C/N₀)_dn" value={`${fmt(link.cNoDownDbHz)} dB-Hz`} testId="tp-cno-down" />
            <Metric label="(C/N₀)_IM" value={link.cNoIntermodDbHz === undefined ? 'sin IM' : `${fmt(link.cNoIntermodDbHz)} dB-Hz`} testId="tp-cno-im" />
            <Metric label="(C/N₀)_T" value={`${fmt(link.cNoTotalDbHz)} dB-Hz`} testId="tp-cno-total" tone="text-cyan-300" />
            <Metric label="C/N" value={`${fmt(cn.cnDb)} dB`} />
            <Metric label="Eb/N₀" value={`${fmt(cn.ebNoDb)} dB`} testId="tp-ebno" tone="text-cyan-300" />
            <Metric label="BER estimada" value={formatBer(modcodLink.estimatedBer)} testId="tp-ber" tone={modcodLink.linkHealthy ? 'text-emerald-300' : 'text-rose-300'} />
            <Metric label="Margen" value={`${fmt(modcodLink.marginDb)} dB`} />
            <Metric label={acm ? 'ModCod activo (ACM)' : 'ModCod activo (manual)'} value={carrier.modcod.label} testId="tp-modcod" tone="text-amber-300" />
            <Metric label="Tasa útil" value={mbps(carrier.throughputBps)} testId="tp-throughput" />
            <Metric label="R_b (con FEC)" value={mbps(carrier.bitRateBps)} />
            <Metric label="R_s" value={`${fmt(carrier.symbolRateBaud / 1e6, 3)} Mbaud`} />
            <Metric label="B_w de RF" value={`${fmt(carrier.bandwidthHz / 1e6)} MHz`} testId="tp-bandwidth" tone="text-cyan-300" />
            <Metric label="Portadoras en el HPA" value={String(evaluation.effectiveCarrierCount)} />
          </dl>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Panel title="Controles del telepuerto">
          <div className="grid gap-3 sm:grid-cols-2">
            <RangeField
              id="tp-hpa"
              label="Potencia HPA (saturación)"
              value={state.hpaPowerDbw}
              min={10}
              max={30}
              step={0.5}
              unit="dBW"
              format={(v) => `${fmt(v, 1)} (${fmt(dbToLinear(v), 0)} W)`}
              onChange={(v) => update({ hpaPowerDbw: v })}
            />
            <RangeField id="tp-obo" label="Output Back-Off (OBO)" value={state.outputBackoffDb} min={0} max={20} step={0.5} unit="dB" format={(v) => fmt(v, 1)} onChange={(v) => update({ outputBackoffDb: v })} />
            <RangeField
              id="tp-mispointing"
              label="Desapuntamiento α del hub"
              value={state.mispointingDeg}
              min={0}
              max={Number(MAX_MISPOINTING_DEG.toFixed(4))}
              step={0.001}
              unit="°"
              format={(v) => fmt(v, 3)}
              hint={`θ₋₃dB/2 = ${fmt(MAX_MISPOINTING_DEG, 3)}° a 14 GHz`}
              onChange={(v) => update({ mispointingDeg: v })}
            />
            <RangeField id="tp-rain" label="Lluvia sobre Campo de Mayo (14 GHz)" value={state.rainFadeDb} min={0} max={15} step={0.5} unit="dB" format={(v) => fmt(v, 1)} onChange={(v) => update({ rainFadeDb: v })} />
            <RangeField
              id="tp-carriers"
              label="Portadoras FDMA"
              value={state.carrierCount}
              min={1}
              max={12}
              step={1}
              unit=""
              disabled={acm}
              hint={acm ? 'En TDMA se transmite un burst por vez: sin intermodulación multiportadora.' : undefined}
              onChange={(v) => update({ carrierCount: Math.round(v) })}
            />
            <RangeField id="tp-rinfo" label="R_info de la portadora" value={state.infoRateMbps} min={0.5} max={120} step={0.5} unit="Mbps" format={(v) => fmt(v, 1)} onChange={(v) => update({ infoRateMbps: v })} />
            <RangeField id="tp-rolloff" label="Roll-off α_Nyquist" value={state.rollOff} min={0.05} max={0.5} step={0.05} unit="" format={(v) => fmt(v)} onChange={(v) => update({ rollOff: v })} />
            <div className="space-y-1">
              <label htmlFor="tp-modcod-select" className="block text-sm text-slate-300">
                ModCod manual
              </label>
              <select
                id="tp-modcod-select"
                value={state.manualModcodId}
                disabled={acm}
                aria-describedby="tp-modcod-hint"
                onChange={(e) => {
                  const m = MANUAL_MODCOD_TABLE.find((x) => x.id === e.target.value);
                  if (m) update({ manualModcodId: m.id });
                }}
                className="w-full rounded-md border border-c3-edge bg-c3-bg px-2 py-1 text-sm text-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {MANUAL_MODCOD_TABLE.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label} (Eb/N₀ req. {fmt(m.requiredEbNoDb, 1)} dB)
                  </option>
                ))}
              </select>
              <p id="tp-modcod-hint" className={`text-xs ${acm ? 'text-amber-300' : 'text-slate-500'}`} role={acm ? 'note' : undefined}>
                {acm
                  ? `ACM automático activo: iDirect elige el ModCod. El configurado solo dimensiona la portadora (R_s = ${fmt(carrier.symbolRateBaud / 1e6, 2)} Mbaud fija).`
                  : 'FDMA: el operador debe reconfigurar el ModCod a mano ante cada degradación.'}
              </p>
            </div>
          </div>
        </Panel>

        <Panel title="Fórmulas en vivo">
          <MathFormula display tex={`\\left(\\frac{C}{N_0}\\right) = \\text{PIRE} - L_{prop} + \\frac{G}{T} + 228{,}6`} label="Relación portadora a densidad de ruido" />
          <MathFormula
            display
            tex={`\\frac{1}{(C/N_0)_T} = \\frac{1}{(C/N_0)_{up}} + \\frac{1}{(C/N_0)_{dn}}${link.cNoIntermodDbHz === undefined ? '' : ' + \\frac{1}{(C/N_0)_{IM}}'} \\Rightarrow (C/N_0)_T = ${texNum(link.cNoTotalDbHz)}\\ \\text{dB-Hz}`}
            label="C/N0 total"
          />
          <MathFormula display tex={`\\frac{E_b}{N_0} = \\left(\\frac{C}{N_0}\\right)_T - 10\\log f_b = ${texNum(link.cNoTotalDbHz)} - 10\\log(${texNum(carrier.bitRateBps / 1e6, 3)}\\cdot 10^6) = ${texNum(cn.ebNoDb)}\\ \\text{dB}`} label="Eb/N0" />
          <MathFormula display tex={`B_w = R_s(1+\\alpha) = ${texNum(carrier.symbolRateBaud / 1e6, 3)}\\cdot(1+${texNum(state.rollOff)}) = ${texNum(carrier.bandwidthHz / 1e6)}\\ \\text{MHz}`} label="Ancho de banda de RF" />
          <p className="text-xs text-slate-500">Fuente: {preset.sourceDoc}</p>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <MissionPanel title="Misiones del Telepuerto 602" missions={TELEPUERTO_MISSIONS} state={state} onLoad={setState} {...missionProgress} />
        <RelatedFigures assetIds={TELEPUERTO_FIGURES} />
      </div>
    </div>
  );
}
