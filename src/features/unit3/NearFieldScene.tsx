import { fmt } from '../../components/format';
import type { ReactNode } from 'react';
import { FIELD_REGION_LIMITS_KR, FREE_SPACE_IMPEDANCE_OHMS, type NearFieldSourceType } from '../../domain/physics';
import { NEAR_FIELD_AXIS_M, nearFieldImpedanceCurve, type NearFieldEvaluation, type NearFieldLabState } from '../../data/unit3Scenarios';
import { FIELD_REGION_META, formatDistance } from './labels';

const W = 640;
const X0 = 40;
const X1 = W - 16;
const LOG_MIN = Math.log10(NEAR_FIELD_AXIS_M.min);
const LOG_MAX = Math.log10(NEAR_FIELD_AXIS_M.max);
const clampAxis = (m: number) => Math.min(NEAR_FIELD_AXIS_M.max, Math.max(NEAR_FIELD_AXIS_M.min, m));
const xOf = (m: number) => X0 + ((Math.log10(clampAxis(m)) - LOG_MIN) / (LOG_MAX - LOG_MIN)) * (X1 - X0);
const DECADES = [0.01, 0.1, 1, 10, 100, 1000];

// ─── Escena espacial ────────────────────────────────────────────────────────

/** Estilo y glifo de cada emisor (mapa `sourceType → dibujo`, sin `if` por tipo). */
const SOURCE_STYLE: Readonly<Record<NearFieldSourceType, { readonly label: string; readonly color: string; readonly glyph: (x: number, y: number) => ReactNode }>> = {
  'magnetic-loop': {
    label: 'Lazo magnético',
    color: '#22d3ee',
    glyph: (x, y) => <ellipse cx={x} cy={y} rx={6} ry={16} fill="none" stroke="#22d3ee" strokeWidth="3" />,
  },
  'electric-dipole': {
    label: 'Dipolo eléctrico',
    color: '#f472b6',
    glyph: (x, y) => (
      <g stroke="#f472b6" strokeWidth="3">
        <line x1={x} x2={x} y1={y - 22} y2={y - 3} />
        <line x1={x} x2={x} y1={y + 3} y2={y + 22} />
      </g>
    ),
  },
};

const SCENE_H = 190;
const AXIS_Y = 150;
const MID_Y = 85;

function SpaceScene({ state, evaluation, elapsedSec }: { state: NearFieldLabState; evaluation: NearFieldEvaluation; elapsedSec: number }) {
  const { wave } = evaluation;
  const r0 = wave.boundaryMeters;
  const nearEnd = xOf(FIELD_REGION_LIMITS_KR.nearMax * r0);
  const farStart = xOf(FIELD_REGION_LIMITS_KR.transitionMax * r0);
  const tagX = xOf(state.distanceM);
  const region = FIELD_REGION_META[wave.region];
  const source = SOURCE_STYLE[state.sourceType];
  const phase = (elapsedSec * 0.6) % 1;
  // Líneas de campo reactivo: arcos que llegan hasta el borde del campo cercano/transición.
  const reactiveReach = Math.max(X0 + 12, Math.min(farStart, X1) - X0);
  const arcs = [0.25, 0.5, 0.75, 1].map((f) => ((f + phase) % 1) * reactiveReach);
  // Frentes de onda plana en el campo lejano, desplazándose hacia la derecha.
  const spacing = 36;
  const fronts = farStart < X1 ? Array.from({ length: Math.ceil((X1 - farStart) / spacing) + 1 }, (_, k) => farStart + ((k + phase) * spacing)).filter((x) => x <= X1) : [];
  return (
    <svg
      viewBox={`0 0 ${W} ${SCENE_H}`}
      role="img"
      aria-label={`${source.label} a ${fmt(evaluation.frequencyHz / 1e6, 3)} MHz: r₀ = λ/2π = ${formatDistance(r0)}; receptor a ${formatDistance(state.distanceM)} en ${region.label.toLowerCase()}${
        wave.inductiveCouplingViable ? ', acoplamiento inductivo viable' : ''
      }.`}
      className="h-auto w-full rounded-lg bg-slate-950"
      data-testid="near-field-scene"
    >
      <title>Regiones de campo del emisor</title>
      <rect x={X0} y={10} width={Math.max(0, Math.min(nearEnd, X1) - X0)} height={AXIS_Y - 10} fill={FIELD_REGION_META['near-field'].color} fillOpacity="0.1" />
      {nearEnd < X1 && <rect x={nearEnd} y={10} width={Math.max(0, Math.min(farStart, X1) - nearEnd)} height={AXIS_Y - 10} fill={FIELD_REGION_META.transition.color} fillOpacity="0.1" />}
      {farStart < X1 && <rect x={farStart} y={10} width={X1 - farStart} height={AXIS_Y - 10} fill={FIELD_REGION_META['far-field'].color} fillOpacity="0.08" />}
      {arcs.map((r, k) => (
        <path
          key={`arc-${k}`}
          d={`M ${X0} ${MID_Y - r * 0.45} A ${r} ${r * 0.45} 0 0 1 ${X0} ${MID_Y + r * 0.45}`}
          fill="none"
          stroke={source.color}
          strokeOpacity={0.55}
          strokeWidth="1.5"
        />
      ))}
      {fronts.map((x, k) => (
        <line key={`front-${k}`} x1={x} x2={x} y1={30} y2={AXIS_Y - 10} stroke="#34d399" strokeOpacity="0.6" />
      ))}
      {source.glyph(X0, MID_Y)}
      <g>
        <rect x={tagX - 7} y={MID_Y - 10} width={14} height={20} rx={3} fill="#0f172a" stroke={region.color} strokeWidth="2.5" />
        <text x={tagX} y={MID_Y - 16} fill={region.color} fontSize="11" textAnchor="middle">
          Tag/RX
        </text>
      </g>
      {[FIELD_REGION_LIMITS_KR.nearMax * r0, r0, FIELD_REGION_LIMITS_KR.transitionMax * r0].map((m, k) =>
        m >= NEAR_FIELD_AXIS_M.min && m <= NEAR_FIELD_AXIS_M.max ? (
          <g key={`lim-${k}`}>
            <line x1={xOf(m)} x2={xOf(m)} y1={14} y2={AXIS_Y} stroke="#e2e8f0" strokeOpacity={k === 1 ? 0.8 : 0.35} strokeDasharray="4 3" />
            <text x={xOf(m) + 3} y={22} fill="#e2e8f0" fontSize="10">
              {['0,5 r₀', 'r₀ = λ/2π', '2 r₀'][k]}
            </text>
          </g>
        ) : null,
      )}
      <line x1={X0} x2={X1} y1={AXIS_Y} y2={AXIS_Y} stroke="#475569" />
      {DECADES.map((d) => (
        <text key={d} x={xOf(d)} y={AXIS_Y + 14} fill="#64748b" fontSize="10" textAnchor="middle">
          {formatDistance(d)}
        </text>
      ))}
      <text x={X1} y={SCENE_H - 6} fill="#94a3b8" fontSize="10" textAnchor="end">
        Distancia r (escala logarítmica)
      </text>
    </svg>
  );
}

// ─── Gráfica Z(r) = E/H ─────────────────────────────────────────────────────

const PLOT_H = 220;
const PY0 = 14;
const PY1 = PLOT_H - 30;
const Z_MIN = 10;
const Z_MAX = 10000;
const yOfZ = (z: number) => PY0 + ((Math.log10(Z_MAX) - Math.log10(Math.min(Z_MAX, Math.max(Z_MIN, z)))) / (Math.log10(Z_MAX) - Math.log10(Z_MIN))) * (PY1 - PY0);

function ImpedancePlot({ state, evaluation }: { state: NearFieldLabState; evaluation: NearFieldEvaluation }) {
  const curve = nearFieldImpedanceCurve(state);
  const path = curve.map((p, k) => `${k === 0 ? 'M' : 'L'} ${xOf(p.distanceM).toFixed(1)} ${yOfZ(p.impedanceOhms).toFixed(1)}`).join(' ');
  const z = evaluation.wave.waveImpedanceOhms;
  const { color } = SOURCE_STYLE[state.sourceType];
  return (
    <svg
      viewBox={`0 0 ${W} ${PLOT_H}`}
      role="img"
      aria-label={`Impedancia de onda Z = E/H = ${fmt(z, 1)} Ω a ${formatDistance(state.distanceM)}; referencia de onda plana ${FREE_SPACE_IMPEDANCE_OHMS} Ω.`}
      className="h-auto w-full rounded-lg bg-slate-950"
      data-testid="impedance-plot"
    >
      <title>Impedancia de onda Z(r) frente a 377 Ω</title>
      {[10, 100, 1000, 10000].map((v) => (
        <g key={v}>
          <line x1={X0} x2={X1} y1={yOfZ(v)} y2={yOfZ(v)} stroke="#1e293b" />
          <text x={X0 - 4} y={yOfZ(v) + 4} fill="#64748b" fontSize="10" textAnchor="end">
            {v >= 1000 ? `${v / 1000}k` : v}
          </text>
        </g>
      ))}
      <line x1={X0} x2={X1} y1={yOfZ(FREE_SPACE_IMPEDANCE_OHMS)} y2={yOfZ(FREE_SPACE_IMPEDANCE_OHMS)} stroke="#34d399" strokeDasharray="6 4" />
      <text x={X1 - 4} y={yOfZ(FREE_SPACE_IMPEDANCE_OHMS) - 5} fill="#34d399" fontSize="11" textAnchor="end">
        Z₀ = 377 Ω (onda plana)
      </text>
      <path d={path} fill="none" stroke={color} strokeWidth="2.5" />
      <circle cx={xOf(state.distanceM)} cy={yOfZ(z)} r={6} fill={color} stroke="#0f172a" strokeWidth="2" />
      {DECADES.map((d) => (
        <text key={d} x={xOf(d)} y={PLOT_H - 12} fill="#64748b" fontSize="10" textAnchor="middle">
          {formatDistance(d)}
        </text>
      ))}
      <text x={6} y={12} fill="#94a3b8" fontSize="10">
        Ω
      </text>
    </svg>
  );
}

/** Escena de campo cercano/lejano animada + gráfica de impedancia de onda. */
export function NearFieldScene({ state, evaluation, elapsedSec }: { state: NearFieldLabState; evaluation: NearFieldEvaluation; elapsedSec: number }) {
  return (
    <div className="space-y-2">
      <SpaceScene state={state} evaluation={evaluation} elapsedSec={elapsedSec} />
      <ImpedancePlot state={state} evaluation={evaluation} />
    </div>
  );
}
