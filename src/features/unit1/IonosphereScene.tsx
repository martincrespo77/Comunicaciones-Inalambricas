import type { IonosphericRegime, SkipZone } from '../../domain/physics';
import type { IonosphereLabEvaluation, IonosphericLayerId } from '../../data/unit1Scenarios';

/** Geometría de la escena (px). La curvatura está exagerada para que se lea en pantalla. */
const VIEW_W = 800;
const VIEW_H = 400;
const CX = VIEW_W / 2;
const EARTH_R = 1180;
const CY = 320 + EARTH_R;
const PX_PER_KM_ALT = 0.5;
/** Escala horizontal: km de superficie por radián de la escena. */
const KM_PER_RAD = 4000;
const TX_ANGLE = -0.3;
const MAX_ANGLE = 0.34;
const BAND_SPAN = 0.4;

interface Pt {
  readonly x: number;
  readonly y: number;
}

function polar(r: number, a: number): Pt {
  return { x: CX + r * Math.sin(a), y: CY - r * Math.cos(a) };
}

const altR = (km: number) => EARTH_R + km * PX_PER_KM_ALT;
const groundAngle = (km: number) => Math.min(MAX_ANGLE, TX_ANGLE + km / KM_PER_RAD);

function bandPath(bottomKm: number, topKm: number): string {
  const r1 = altR(bottomKm);
  const r2 = altR(topKm);
  const a = polar(r2, -BAND_SPAN);
  const b = polar(r2, BAND_SPAN);
  const c = polar(r1, BAND_SPAN);
  const d = polar(r1, -BAND_SPAN);
  return `M${a.x},${a.y} A${r2},${r2} 0 0 1 ${b.x},${b.y} L${c.x},${c.y} A${r1},${r1} 0 0 0 ${d.x},${d.y} Z`;
}

function surfaceArc(a0: number, a1: number, lift = 0): string {
  const r = EARTH_R + lift;
  const p0 = polar(r, a0);
  const p1 = polar(r, a1);
  return `M${p0.x},${p0.y} A${r},${r} 0 0 1 ${p1.x},${p1.y}`;
}

function arcPoints(a0: number, a1: number, lift: number, n = 16): Pt[] {
  return Array.from({ length: n + 1 }, (_, i) => polar(EARTH_R + lift, a0 + ((a1 - a0) * i) / n));
}

/** Punto a una fracción t ∈ [0, 1] de la longitud de una polilínea. */
function pointAlong(points: readonly Pt[], t: number): Pt {
  const segs = points.slice(1).map((p, i) => {
    const prev = points[i] as Pt;
    return { from: prev, to: p, len: Math.hypot(p.x - prev.x, p.y - prev.y) };
  });
  const total = segs.reduce((acc, s) => acc + s.len, 0);
  let target = t * total;
  for (const s of segs) {
    if (target <= s.len || s === segs[segs.length - 1]) {
      const k = s.len > 0 ? Math.min(1, target / s.len) : 0;
      return { x: s.from.x + (s.to.x - s.from.x) * k, y: s.from.y + (s.to.y - s.from.y) * k };
    }
    target -= s.len;
  }
  return points[0] as Pt;
}

interface RayDrawing {
  readonly points: readonly Pt[];
  readonly color: string;
  readonly endMarker?: 'absorbed' | 'escape';
}

const TX = polar(EARTH_R, TX_ANGLE);

/** Trayectoria visual por régimen (mapa régimen → constructor, sin cadenas de if en el render). */
const RAY_BUILDERS: Readonly<Record<IonosphericRegime, (e: IonosphereLabEvaluation) => RayDrawing>> = {
  'ground-wave': () => ({ points: arcPoints(TX_ANGLE, TX_ANGLE + 0.16, 3), color: '#38bdf8' }),
  'space-wave-los': () => ({ points: [TX, polar(altR(560), TX_ANGLE + 0.26)], color: '#a78bfa', endMarker: 'escape' }),
  'penetrates-ionosphere': (e) => ({
    points: [TX, polar(altR(e.outcome.virtualHeightKm), TX_ANGLE + 0.12), polar(altR(560), TX_ANGLE + 0.22)],
    color: '#f472b6',
    endMarker: 'escape',
  }),
  'absorbed-d-layer': () => ({ points: [TX, polar(altR(70), TX_ANGLE + 0.03)], color: '#f43f5e', endMarker: 'absorbed' }),
  'reflected-optimal': (e) => reflectedRay(e, '#34d399'),
  'reflected-marginal': (e) => reflectedRay(e, '#fbbf24'),
};

function reflectedRay(e: IonosphereLabEvaluation, color: string): RayDrawing {
  const skipKm = e.outcome.skipDistanceKm ?? 0;
  // NVIS: separación mínima visual para que el rebote se distinga.
  const land = Math.max(groundAngle(skipKm), TX_ANGLE + 0.03);
  return { points: [TX, polar(altR(e.outcome.virtualHeightKm), (TX_ANGLE + land) / 2), polar(EARTH_R, land)], color };
}

const LAYER_COLORS: Readonly<Record<IonosphericLayerId, string>> = {
  D: '#f43f5e',
  E: '#f59e0b',
  F1: '#22d3ee',
  F2: '#6366f1',
  F: '#818cf8',
};

export function IonosphereScene({
  evaluation,
  skipZone,
  elapsedSec,
  regimeLabel,
}: {
  evaluation: IonosphereLabEvaluation;
  skipZone: SkipZone | null;
  elapsedSec: number;
  regimeLabel: string;
}) {
  const { preset, outcome } = evaluation;
  const ray = RAY_BUILDERS[outcome.regime](evaluation);
  const t = (elapsedSec * 0.35) % 1;
  const pulse = pointAlong(ray.points, t);
  const last = ray.points[ray.points.length - 1] as Pt;
  const polyline = ray.points.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <svg
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      role="img"
      aria-label={`Escena ionosférica: ${preset.label}, ${preset.isDaytime ? 'de día' : 'de noche'}. Régimen: ${regimeLabel}.${
        skipZone ? ` Zona de silencio de ${Math.round(skipZone.startKm)} a ${Math.round(skipZone.endKm)} km.` : ''
      }`}
      className="h-auto w-full rounded-lg bg-gradient-to-b from-slate-950 via-slate-900 to-slate-800"
    >
      <title>Propagación ionosférica</title>
      {preset.layers.map((l) => (
        <g key={l.id}>
          <path d={bandPath(l.bottomKm, l.topKm)} fill={LAYER_COLORS[l.id]} fillOpacity={0.12 + 0.25 * l.intensity} stroke={LAYER_COLORS[l.id]} strokeOpacity={0.4} />
          <text x={polar(altR((l.bottomKm + l.topKm) / 2), BAND_SPAN - 0.06).x} y={polar(altR((l.bottomKm + l.topKm) / 2), BAND_SPAN - 0.06).y} fill="#e2e8f0" fontSize="12" textAnchor="end">
            {l.label} ({l.bottomKm}–{l.topKm} km)
          </text>
        </g>
      ))}

      <path d={`${surfaceArc(-0.5, 0.5)} L${VIEW_W},${VIEW_H} L0,${VIEW_H} Z`} fill="#14532d" stroke="#4ade80" strokeWidth="1.5" />

      {skipZone && (
        <g>
          <path d={surfaceArc(groundAngle(skipZone.startKm), groundAngle(skipZone.endKm), 2)} stroke="#f43f5e" strokeWidth="7" strokeOpacity="0.7" fill="none" />
          <text x={polar(EARTH_R, (groundAngle(skipZone.startKm) + groundAngle(skipZone.endKm)) / 2).x} y={polar(EARTH_R, 0).y + 50} fill="#fda4af" fontSize="12" textAnchor="middle">
            Zona de silencio ({Math.round(skipZone.startKm)}–{Math.round(skipZone.endKm)} km)
          </text>
        </g>
      )}

      <polyline points={polyline} fill="none" stroke={ray.color} strokeWidth="3" strokeLinejoin="round" strokeDasharray={ray.endMarker === 'absorbed' ? '6 4' : undefined} />
      <circle cx={pulse.x} cy={pulse.y} r="5" fill={ray.color} />
      {ray.endMarker === 'absorbed' && (
        <text x={last.x} y={last.y + 5} fill="#f43f5e" fontSize="18" fontWeight="bold" textAnchor="middle">
          ✕
        </text>
      )}
      {ray.endMarker === 'escape' && (
        <text x={last.x + 6} y={Math.max(14, last.y + 14)} fill={ray.color} fontSize="12">
          → espacio
        </text>
      )}

      <g>
        <line x1={TX.x} y1={TX.y} x2={TX.x} y2={TX.y - 22} stroke="#e2e8f0" strokeWidth="2" />
        <circle cx={TX.x} cy={TX.y - 24} r="4" fill="#22d3ee" />
        <text x={TX.x - 8} y={TX.y + 18} fill="#e2e8f0" fontSize="12">
          TX
        </text>
      </g>

      {preset.isDaytime ? (
        <g aria-hidden="true">
          <circle cx={VIEW_W - 40} cy={36} r={18} fill="#fbbf24" />
          <text x={VIEW_W - 40} y={70} fill="#fde68a" fontSize="11" textAnchor="middle">
            Sol
          </text>
        </g>
      ) : (
        <g aria-hidden="true">
          <circle cx={VIEW_W - 40} cy={36} r={16} fill="#e2e8f0" />
          <circle cx={VIEW_W - 33} cy={31} r={14} fill="#0f172a" />
          <text x={VIEW_W - 40} y={70} fill="#cbd5e1" fontSize="11" textAnchor="middle">
            Luna
          </text>
        </g>
      )}
    </svg>
  );
}
