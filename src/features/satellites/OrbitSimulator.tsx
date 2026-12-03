import {
  EARTH_RADIUS_LOOK_ANGLES_KM,
  EARTH_RADIUS_SATELLITE_KM,
  GEO_ORBIT_RADIUS_KM,
  geoMaxVisibleLatitudeDeg,
  orbitalPositionAtMeanAnomaly,
} from '../../domain/physics';
import { SATELLITES } from '../../data/satellitesCatalog';
import { SIDEREAL_DAY_SEC, TIME_WARP, type OrbitMetrics, type OrbitScenario } from './orbitModel';

const VIEW_RADIUS = 270;
const BASE_MAX_RADIUS_KM = 46_378;
const CAMPO_DE_MAYO_LON_DEG = -58.68;

const GEO_SATS = SATELLITES.filter((s) => s.orbit === 'GEO' && s.orbitalLongitudeDeg !== undefined);

function polar(radiusPx: number, angleRad: number): { x: number; y: number } {
  // ángulo matemático (antihorario visto desde el polo Norte); SVG tiene y hacia abajo
  return { x: radiusPx * Math.cos(angleRad), y: -radiusPx * Math.sin(angleRad) };
}

const deg = (d: number) => (d * Math.PI) / 180;

interface OrbitSimulatorProps {
  readonly scenario: OrbitScenario;
  readonly metrics: OrbitMetrics;
  /** Segundos reales de animación. */
  readonly elapsedSec: number;
}

export function OrbitSimulator({ scenario, metrics, elapsedSec }: OrbitSimulatorProps) {
  const { orbit } = metrics;
  const scale = VIEW_RADIUS / Math.max(BASE_MAX_RADIUS_KM, orbit.apogeeRadiusKm);
  const earthPx = EARTH_RADIUS_SATELLITE_KM * scale;
  const simSec = elapsedSec * TIME_WARP;
  const meanAnomaly = (2 * Math.PI * simSec) / orbit.periodSec;
  const pos = orbitalPositionAtMeanAnomaly(orbit.semiMajorAxisKm, orbit.eccentricity, meanAnomaly);
  const earthRotation = (2 * Math.PI * simSec) / SIDEREAL_DAY_SEC;
  const isGeo = scenario.orbitClass === 'GEO';
  const isHeo = scenario.orbitClass === 'HEO';

  const a = orbit.semiMajorAxisKm * scale;
  const b = a * Math.sqrt(1 - orbit.eccentricity ** 2);
  const centerX = -orbit.semiMajorAxisKm * orbit.eccentricity * scale;
  const clarkePx = GEO_ORBIT_RADIUS_KM * scale;
  const campo = polar(earthPx, deg(CAMPO_DE_MAYO_LON_DEG));

  return (
    <div className="space-y-3">
      <svg
        viewBox="-300 -300 600 600"
        role="img"
        aria-label={`Simulación orbital ${scenario.orbitClass}`}
        data-testid="orbit-svg"
        className="mx-auto aspect-square w-full max-w-[560px] rounded-xl bg-[#050914]"
      >
        <defs>
          <radialGradient id="earth-grad" cx="35%" cy="35%" r="75%">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="70%" stopColor="#1e3a8a" />
            <stop offset="100%" stopColor="#0f172a" />
          </radialGradient>
        </defs>

        {/* Cinturón de Clarke de referencia */}
        <circle r={clarkePx} fill="none" stroke="#f59e0b" strokeOpacity={isGeo ? 0.5 : 0.18} strokeDasharray="4 6" />
        <text x={clarkePx * 0.71 + 6} y={-clarkePx * 0.71} fill="#f59e0b" fillOpacity={isGeo ? 0.9 : 0.35} fontSize="11">
          Cinturón de Clarke
        </text>

        {/* Órbita */}
        <ellipse cx={centerX} cy={0} rx={a} ry={b} fill="none" stroke="#22d3ee" strokeOpacity={0.6} strokeWidth={1.5} data-testid="orbit-path" />

        {/* Tierra (rota con el día sidéreo) */}
        <g transform={`rotate(${(-earthRotation * 180) / Math.PI})`}>
          <circle r={earthPx} fill="url(#earth-grad)" />
          <line x1={0} y1={0} x2={campo.x} y2={campo.y} stroke="#10b981" strokeWidth={2} />
          <circle cx={campo.x} cy={campo.y} r={3} fill="#10b981" />
          <title>Meridiano de Campo de Mayo (58,7° O)</title>
        </g>
        <text x={0} y={earthPx + 14} textAnchor="middle" fill="#94a3b8" fontSize="10">
          Tierra (vista desde el polo N)
        </text>

        {isGeo &&
          GEO_SATS.map((s) => {
            const lon = deg(s.orbitalLongitudeDeg as number);
            const p = polar(orbit.semiMajorAxisKm * scale, lon + meanAnomaly);
            return (
              <g key={s.id} data-testid={`geo-sat-${s.id}`}>
                <rect x={p.x - 5} y={p.y - 5} width={10} height={10} fill="#f59e0b" transform={`rotate(45 ${p.x} ${p.y})`} />
                <text x={p.x + 9} y={p.y + 4} fill="#fde68a" fontSize="11">
                  {s.name}
                </text>
              </g>
            );
          })}

        {!isGeo && (
          <g data-testid="moving-satellite">
            <circle cx={pos.xKm * scale} cy={-pos.yKm * scale} r={6} fill="#22d3ee" />
            <circle cx={pos.xKm * scale} cy={-pos.yKm * scale} r={11} fill="none" stroke="#22d3ee" strokeOpacity={0.4} />
          </g>
        )}

        {isHeo && (
          <g fontSize="11">
            <circle cx={orbit.perigeeRadiusKm * scale} cy={0} r={3} fill="#10b981" />
            <text x={orbit.perigeeRadiusKm * scale + 6} y={-6} fill="#6ee7b7">
              Perigeo
            </text>
            <circle cx={-orbit.apogeeRadiusKm * scale} cy={0} r={3} fill="#f59e0b" />
            <text x={-orbit.apogeeRadiusKm * scale + 6} y={-8} fill="#fcd34d">
              Apogeo
            </text>
          </g>
        )}

        <text x={-290} y={285} fill="#64748b" fontSize="10">
          Escala real de radios · tiempo ×{TIME_WARP.toLocaleString('es-AR')}
        </text>
      </svg>

      {isHeo && (
        <p className="text-center font-mono text-sm text-cyan-300" data-testid="live-speed">
          Velocidad instantánea: {pos.speedKmS.toFixed(2)} km/s · r = {Math.round(pos.radiusKm).toLocaleString('es-AR')} km
        </p>
      )}
      {isGeo && <GeoCoverageInset />}
    </div>
  );
}

/** Vista meridiana: límites de cobertura polar de un GEO (tangentes al limbo terrestre). */
function GeoCoverageInset() {
  const horizonLat = geoMaxVisibleLatitudeDeg(0);
  const usefulLat = geoMaxVisibleLatitudeDeg(5);
  const re = 40;
  const satX = (GEO_ORBIT_RADIUS_KM / EARTH_RADIUS_LOOK_ANGLES_KM) * re;
  const tangent = (latDeg: number, sign: 1 | -1) => ({ x: re * Math.cos(deg(latDeg)), y: -sign * re * Math.sin(deg(latDeg)) });
  const capPath = (sign: 1 | -1) => {
    const start = tangent(horizonLat, sign);
    const end = { x: -start.x, y: start.y };
    return `M ${start.x} ${start.y} A ${re} ${re} 0 0 ${sign === 1 ? 0 : 1} ${end.x} ${end.y} Z`;
  };
  return (
    <figure className="rounded-lg border border-c3-edge bg-c3-bg/60 p-3" data-testid="geo-coverage">
      <svg viewBox="-60 -60 360 120" role="img" aria-label="Cobertura polar de un satélite geoestacionario" className="w-full">
        <circle r={re} fill="#1e3a8a" />
        <path d={capPath(1)} fill="#f43f5e" fillOpacity={0.55} />
        <path d={capPath(-1)} fill="#f43f5e" fillOpacity={0.55} />
        <line x1={-re - 10} y1={0} x2={satX + 10} y2={0} stroke="#334155" strokeDasharray="3 4" />
        {([1, -1] as const).map((s) => {
          const t = tangent(horizonLat, s);
          return <line key={s} x1={satX} y1={0} x2={t.x} y2={t.y} stroke="#f59e0b" />;
        })}
        <rect x={satX - 4} y={-4} width={8} height={8} fill="#f59e0b" />
        <text x={satX - 30} y={-12} fill="#fde68a" fontSize="10">
          GEO (42 164 km)
        </text>
        <text x={-55} y={-48} fill="#fda4af" fontSize="10">
          Sin cobertura &gt; {horizonLat.toFixed(1)}°
        </text>
      </svg>
      <figcaption className="text-xs text-slate-400">
        Horizonte geométrico: {horizonLat.toFixed(1)}° de latitud · Cobertura útil (θ ≥ 5°): ≈ {usefulLat.toFixed(1)}°. Los casquetes
        polares quedan sin servicio (por eso se usan órbitas HEO o LEO polares).
      </figcaption>
    </figure>
  );
}
