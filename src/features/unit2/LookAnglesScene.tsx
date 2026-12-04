import type { LookAnglesEvaluation, LookAnglesLabState } from '../../data/unit2Scenarios';
import { fmt } from '../../components/format';
import { quadrantLabel } from './labels';

const CARDINALS = [
  { label: 'N', angle: 0 },
  { label: 'E', angle: 90 },
  { label: 'S', angle: 180 },
  { label: 'O', angle: 270 },
] as const;

/** Punto sobre una circunferencia con 0° al Norte (arriba) y sentido horario. */
function compassPoint(cx: number, cy: number, r: number, deg: number) {
  const a = (deg * Math.PI) / 180;
  return { x: cx + r * Math.sin(a), y: cy - r * Math.cos(a) };
}

/** Brújula de azimut φ: rumbo de la antena medido desde el Norte geográfico en sentido horario. */
function AzimuthCompass({ evaluation }: { evaluation: LookAnglesEvaluation }) {
  const { look } = evaluation;
  const cx = 150;
  const cy = 150;
  const r = 110;
  const tip = compassPoint(cx, cy, r - 12, look.azimuthDeg);
  const visible = look.isVisible;
  return (
    <svg
      viewBox="0 0 300 300"
      role="img"
      aria-label={`Brújula de azimut: φ = ${fmt(look.azimuthDeg, 1)}° (${quadrantLabel(look.quadrant)}); satélite ${visible ? 'visible' : 'bajo el horizonte'}.`}
      className="h-auto w-full max-w-[280px] rounded-lg bg-slate-900"
    >
      <title>Brújula de azimut</title>
      <circle cx={cx} cy={cy} r={r} fill="#0f172a" stroke="#334155" strokeWidth="2" />
      {Array.from({ length: 36 }, (_, i) => {
        const outer = compassPoint(cx, cy, r, i * 10);
        const inner = compassPoint(cx, cy, r - (i % 9 === 0 ? 14 : 6), i * 10);
        return <line key={i} x1={outer.x} y1={outer.y} x2={inner.x} y2={inner.y} stroke="#475569" strokeWidth={i % 9 === 0 ? 2 : 1} />;
      })}
      {CARDINALS.map((c) => {
        const p = compassPoint(cx, cy, r + 18, c.angle);
        return (
          <text key={c.label} x={p.x} y={p.y + 5} textAnchor="middle" fill={c.label === 'N' ? '#f87171' : '#cbd5e1'} fontSize="16" fontWeight="bold">
            {c.label}
          </text>
        );
      })}
      <line
        x1={cx}
        y1={cy}
        x2={tip.x}
        y2={tip.y}
        stroke={visible ? '#22d3ee' : '#f43f5e'}
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray={visible ? undefined : '8 6'}
      />
      <circle cx={tip.x} cy={tip.y} r="6" fill={visible ? '#22d3ee' : '#f43f5e'} />
      <circle cx={cx} cy={cy} r="5" fill="#e2e8f0" />
      <text x={cx} y={cy + 40} textAnchor="middle" fill="#e2e8f0" fontSize="15" fontFamily="monospace">
        φ = {fmt(look.azimuthDeg, 1)}°
      </text>
      <text x={cx} y={cy + 58} textAnchor="middle" fill={visible ? '#6ee7b7' : '#fda4af'} fontSize="11">
        {visible ? 'Satélite visible' : 'Bajo el horizonte'}
      </text>
    </svg>
  );
}

const PROFILE_W = 520;
const PROFILE_H = 300;
const GROUND_Y = 250;
const DISH_X = 90;
/** Altura en px por km para dibujar la capa de lluvia (exagerada). */
const PX_PER_KM = 38;
/** Exageración visual del cono de haz (los haces reales son de décimas de grado). */
const BEAM_EXAGGERATION = 10;

/** Perfil de elevación: antena inclinada a θ, cono θ₋₃dB, α, capa de lluvia y zona de suelo. */
function ElevationProfile({ state, evaluation }: { state: LookAnglesLabState; evaluation: LookAnglesEvaluation }) {
  const { look, receive, rain } = evaluation;
  const visible = look.isVisible;
  const thetaDeg = Math.max(-10, look.elevationDeg);
  const theta = (thetaDeg * Math.PI) / 180;
  const dir = (deg: number, len: number) => {
    const a = (deg * Math.PI) / 180;
    return { x: DISH_X + len * Math.cos(a), y: GROUND_Y - 20 - len * Math.sin(a) };
  };
  const half = Math.max(1.5, (evaluation.beamwidth3dBDeg / 2) * BEAM_EXAGGERATION);
  const alpha = Math.min(state.mispointingDeg, evaluation.maxMispointingDeg) * BEAM_EXAGGERATION;
  const pointingDeg = thetaDeg + alpha;
  const coneA = dir(pointingDeg + half, 420);
  const coneB = dir(pointingDeg - half, 420);
  const axis = dir(pointingDeg, 430);
  const satLine = dir(thetaDeg, 430);
  const hrPx = rain ? rain.hrKm * PX_PER_KM : 0;
  const rainTopY = GROUND_Y - hrPx;
  const raining = rain !== null && rain.rainLossDb > 0;
  const slantEnd = visible && rain && rain.slantPathKm > 0 ? dir(thetaDeg, Math.min(420, rain.slantPathKm * PX_PER_KM)) : null;
  const lowElevation = visible && look.elevationDeg < 10;
  const dish = { x: DISH_X, y: GROUND_Y - 20 };

  return (
    <svg
      viewBox={`0 0 ${PROFILE_W} ${PROFILE_H}`}
      role="img"
      aria-label={
        visible
          ? `Perfil de elevación: θ = ${fmt(look.elevationDeg, 2)}°, cono θ₋₃dB = ${fmt(evaluation.beamwidth3dBDeg, 3)}° (exagerado ×${BEAM_EXAGGERATION}), α = ${fmt(state.mispointingDeg, 3)}°${raining ? `, lluvia con trayecto oblicuo d = ${fmt(rain.slantPathKm, 2)} km` : ''}. Suelo: ${receive?.clearSky.groundTempK ?? 0} K.`
          : `Perfil de elevación: θ = ${fmt(look.elevationDeg, 2)}°, el satélite está bajo el horizonte.`
      }
      className="h-auto w-full rounded-lg bg-gradient-to-b from-sky-950 via-slate-900 to-slate-900"
    >
      <title>Perfil de elevación y lluvia oblicua</title>
      {raining && (
        <g aria-hidden="true">
          <rect x={0} y={rainTopY} width={PROFILE_W} height={GROUND_Y - rainTopY} fill="#3b82f6" fillOpacity="0.12" />
          <line x1={0} x2={PROFILE_W} y1={rainTopY} y2={rainTopY} stroke="#60a5fa" strokeDasharray="6 4" />
          <text x={PROFILE_W - 8} y={rainTopY - 6} textAnchor="end" fill="#93c5fd" fontSize="11">
            h_r = {fmt(rain.hrKm, 2)} km (capa de lluvia)
          </text>
          {Array.from({ length: 28 }, (_, i) => (
            <line key={i} x1={20 + i * 18} x2={14 + i * 18} y1={rainTopY + 12 + (i % 4) * 14} y2={rainTopY + 22 + (i % 4) * 14} stroke="#93c5fd" strokeOpacity="0.5" />
          ))}
        </g>
      )}
      {lowElevation && (
        <g aria-hidden="true">
          <rect x={DISH_X} y={GROUND_Y - 30} width={PROFILE_W - DISH_X} height={30} fill="#f59e0b" fillOpacity="0.15" />
          <text x={PROFILE_W - 8} y={GROUND_Y - 10} textAnchor="end" fill="#fcd34d" fontSize="11">
            θ &lt; 10°: el suelo aporta 50 K (vs 10 K)
          </text>
        </g>
      )}
      <rect x={0} y={GROUND_Y} width={PROFILE_W} height={PROFILE_H - GROUND_Y} fill="#3f2d1d" />
      <line x1={0} x2={PROFILE_W} y1={GROUND_Y} y2={GROUND_Y} stroke="#a16207" strokeWidth="2" />
      <text x={8} y={PROFILE_H - 12} fill="#cbd5e1" fontSize="11">
        Horizonte local · suelo {receive ? `${receive.clearSky.groundTempK} K` : '—'}
      </text>

      {visible ? (
        <>
          <polygon points={`${dish.x},${dish.y} ${coneA.x},${coneA.y} ${coneB.x},${coneB.y}`} fill="#22d3ee" fillOpacity="0.15" stroke="#22d3ee" strokeOpacity="0.6" />
          <line x1={dish.x} y1={dish.y} x2={satLine.x} y2={satLine.y} stroke="#e2e8f0" strokeDasharray="3 5" />
          <line x1={dish.x} y1={dish.y} x2={axis.x} y2={axis.y} stroke="#22d3ee" strokeWidth="1.5" />
          {slantEnd && <line x1={dish.x} y1={dish.y} x2={slantEnd.x} y2={slantEnd.y} stroke="#3b82f6" strokeWidth="5" strokeOpacity="0.8" />}
          {slantEnd && (
            <text x={slantEnd.x + 6} y={slantEnd.y + 14} fill="#93c5fd" fontSize="11">
              d = {fmt(rain?.slantPathKm ?? 0, 2)} km
            </text>
          )}
          <text x={satLine.x - 4} y={Math.max(14, satLine.y - 4)} textAnchor="end" fill="#e2e8f0" fontSize="11">
            → GEO
          </text>
        </>
      ) : (
        <text x={PROFILE_W / 2} y={GROUND_Y + 30} textAnchor="middle" fill="#fda4af" fontSize="13">
          GEO bajo el horizonte (θ ≤ 0°)
        </text>
      )}

      {/* Antena parabólica girada al ángulo de apuntamiento */}
      <g transform={`rotate(${-pointingDeg} ${dish.x} ${dish.y})`}>
        <path d={`M${dish.x - 6},${dish.y - 34} Q${dish.x + 22},${dish.y} ${dish.x - 6},${dish.y + 34}`} fill="none" stroke="#e2e8f0" strokeWidth="4" />
        <line x1={dish.x - 4} y1={dish.y} x2={dish.x + 26} y2={dish.y} stroke="#94a3b8" strokeWidth="2" />
        <circle cx={dish.x + 26} cy={dish.y} r="3" fill="#fbbf24" />
      </g>
      <line x1={dish.x} y1={dish.y + 4} x2={dish.x} y2={GROUND_Y} stroke="#94a3b8" strokeWidth="4" />

      <text x={DISH_X + 70} y={GROUND_Y - 34 - 60 * Math.sin(Math.max(0, theta))} fill="#67e8f9" fontSize="13" fontFamily="monospace">
        θ = {fmt(look.elevationDeg, 2)}°
      </text>
      {visible && (
        <text x={12} y={20} fill="#cbd5e1" fontSize="11">
          Cono θ₋₃dB = {fmt(evaluation.beamwidth3dBDeg, 3)}° · α = {fmt(state.mispointingDeg, 3)}° (exagerados ×{BEAM_EXAGGERATION})
        </text>
      )}
    </svg>
  );
}

export function LookAnglesScene({ state, evaluation }: { state: LookAnglesLabState; evaluation: LookAnglesEvaluation }) {
  return (
    <div className="grid items-center gap-3 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.6fr)]">
      <div className="flex justify-center">
        <AzimuthCompass evaluation={evaluation} />
      </div>
      <ElevationProfile state={state} evaluation={evaluation} />
    </div>
  );
}
