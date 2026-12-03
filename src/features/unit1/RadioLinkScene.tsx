import type { FresnelProfilePoint, RadioLinkScenarioResult, TerrainProfilePoint } from '../../domain/physics';
import type { RadioLinkLabState } from '../../data/unit1Scenarios';

const VIEW_W = 800;
const VIEW_H = 360;
const X0 = 60;
const X1 = 740;
const BASE_Y = 320;
const PLOT_H = 280;

interface SceneProps {
  readonly state: RadioLinkLabState;
  readonly result: RadioLinkScenarioResult;
  readonly terrain: readonly TerrainProfilePoint[];
  readonly fresnel: readonly FresnelProfilePoint[];
  readonly obstacleKm: number;
  readonly elapsedSec: number;
}

export function RadioLinkScene({ state, result, terrain, fresnel, obstacleKm, elapsedSec }: SceneProps) {
  const { distanceKm: d, towerAHeightM: hA, towerBHeightM: hB, obstacleHeightM } = state;
  const beamAt = (xKm: number) => hA + ((hB - hA) * xKm) / d;
  const maxR2 = Math.max(...fresnel.map((p) => p.r2M));
  const obstacleTop = obstacleHeightM + result.currentBulgeAtObstacleM;
  const secondaryHeightM = result.multipath?.secondaryHeightM ?? null;
  const maxH = Math.max(hA, hB, obstacleTop, ...terrain.map((t) => t.bulgeM), beamAt(d / 2) + maxR2, secondaryHeightM ?? 0) * 1.12;

  const sx = (xKm: number) => X0 + (xKm / d) * (X1 - X0);
  const sy = (hM: number) => BASE_Y - (hM / maxH) * PLOT_H;

  const terrainPath = `M${sx(0)},${VIEW_H} ${terrain.map((t) => `L${sx(t.xKm)},${sy(t.bulgeM)}`).join(' ')} L${sx(d)},${VIEW_H} Z`;
  const upper1 = fresnel.map((p) => `${sx(p.xKm)},${sy(beamAt(p.xKm) + p.r1M)}`);
  const lower1 = fresnel.map((p) => `${sx(p.xKm)},${sy(beamAt(p.xKm) - p.r1M)}`).reverse();
  const upper2 = fresnel.map((p) => `${sx(p.xKm)},${sy(beamAt(p.xKm) + p.r2M)}`).join(' ');
  const lower2 = fresnel.map((p) => `${sx(p.xKm)},${sy(beamAt(p.xKm) - p.r2M)}`).join(' ');

  const ox = sx(obstacleKm);
  const obstacleBaseY = sy(result.currentBulgeAtObstacleM);
  const reflectionPointM = result.multipath?.reflectionPointFromTxM ?? null;
  const beamOffset = -(elapsedSec * 60) % 40;
  const pulseT = (elapsedSec * 0.3) % 1;

  const clear = result.clearance.isClear;
  return (
    <svg
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      role="img"
      aria-label={`Perfil del radioenlace de ${d} km a ${state.frequencyGHz} GHz: ${clear ? 'despejado' : 'obstruido'} según UIT. Atmósfera ${result.atmosphere.label}.`}
      className="h-auto w-full rounded-lg bg-gradient-to-b from-sky-950 via-slate-900 to-slate-900"
    >
      <title>Perfil topográfico con zonas de Fresnel</title>
      <path d={terrainPath} fill={state.waterReflection ? '#1e3a8a' : '#3f2d1d'} stroke={state.waterReflection ? '#60a5fa' : '#a16207'} strokeWidth="1.5" />
      <text x={X0 + 8} y={VIEW_H - 8} fill="#cbd5e1" fontSize="11">
        Tierra ficticia {result.atmosphere.kFactor === null ? '(ducting: plana, K → ∞)' : `(K = ${result.atmosphere.kFactor.toFixed(2)})`}
      </text>

      <polygon points={[...upper1, ...lower1].join(' ')} fill="#22c55e" fillOpacity="0.18" stroke="#22c55e" strokeWidth="1.2" />
      <polyline points={upper2} fill="none" stroke="#86efac" strokeDasharray="4 4" strokeWidth="1" />
      <polyline points={lower2} fill="none" stroke="#86efac" strokeDasharray="4 4" strokeWidth="1" />

      <polygon
        points={`${ox - 18},${obstacleBaseY} ${ox},${sy(obstacleTop)} ${ox + 18},${obstacleBaseY}`}
        fill={clear ? '#78716c' : '#ef4444'}
        fillOpacity="0.85"
        stroke="#fca5a5"
        strokeWidth={clear ? 0 : 1.5}
      />
      <text x={ox} y={sy(obstacleTop) - 6} fill="#fecaca" fontSize="11" textAnchor="middle">
        obstáculo {obstacleHeightM} m
      </text>

      {reflectionPointM !== null && (
        <polyline points={`${sx(0)},${sy(hA)} ${sx(reflectionPointM / 1000)},${sy(0)} ${sx(d)},${sy(hB)}`} fill="none" stroke="#60a5fa" strokeWidth="1.5" strokeDasharray="6 5" />
      )}

      <line x1={sx(0)} y1={sy(hA)} x2={sx(d)} y2={sy(hB)} stroke={clear ? '#22d3ee' : '#f97316'} strokeWidth="2.5" strokeDasharray="14 6" strokeDashoffset={beamOffset} />
      <circle cx={sx(0) + (sx(d) - sx(0)) * pulseT} cy={sy(hA) + (sy(hB) - sy(hA)) * pulseT} r="4" fill="#e0f2fe" />

      <line x1={sx(0)} y1={sy(0)} x2={sx(0)} y2={sy(hA)} stroke="#e2e8f0" strokeWidth="3" />
      <line x1={sx(d)} y1={sy(0)} x2={sx(d)} y2={sy(hB)} stroke="#e2e8f0" strokeWidth="3" />
      <circle cx={sx(0)} cy={sy(hA)} r="5" fill="#22d3ee" />
      <circle cx={sx(d)} cy={sy(hB)} r="5" fill="#22d3ee" />
      <text x={sx(0) - 6} y={sy(hA) - 8} fill="#e2e8f0" fontSize="12" textAnchor="end">
        A {hA.toFixed(1)} m
      </text>
      <text x={sx(d) + 6} y={sy(hB) - 8} fill="#e2e8f0" fontSize="12">
        B {hB.toFixed(1)} m
      </text>
      {secondaryHeightM !== null && (
        <g>
          <rect x={sx(d) - 5} y={sy(secondaryHeightM) - 5} width="10" height="10" fill="#fbbf24" />
          <text x={sx(d) + 8} y={sy(secondaryHeightM) + 4} fill="#fde68a" fontSize="11">
            diversidad {secondaryHeightM.toFixed(2)} m
          </text>
        </g>
      )}
    </svg>
  );
}
