import { fmt } from '../../components/format';
import type { Sectorization } from '../../domain/physics';
import { SECTORIZATIONS } from '../../data/unit3Scenarios';
import { buildHexGrid, hexPolygonPoints } from './hexGeometry';

const VIEW = 420;

/**
 * Mapa hexagonal del patrón de reuso: colores por paquete de frecuencias, celda central, las 6
 * co-canal del primer anillo a D = R·√(3N) y el lóbulo sectorial con los interferentes activos.
 */
export function HexClusterScene({
  reuseN,
  sectorization,
  reuseDistanceKm,
  universalReuse,
}: {
  reuseN: number;
  sectorization: Sectorization;
  reuseDistanceKm: number;
  universalReuse: boolean;
}) {
  const grid = buildHexGrid(reuseN, sectorization, 1);
  const scale = (VIEW / 2 - 8) / grid.extent;
  const size = scale; // la grilla se construye con radio 1: el radio en píxeles es la escala
  const c = VIEW / 2;
  const active = grid.cells.filter((cell) => cell.interferes).length;
  const dPx = grid.reuseDistanceR * size;
  const sectorPath = grid.sector
    ? (() => {
        const r = dPx * 1.08;
        const a1 = grid.sector.centerRad - grid.sector.halfWidthRad;
        const a2 = grid.sector.centerRad + grid.sector.halfWidthRad;
        const large = grid.sector.halfWidthRad * 2 > Math.PI ? 1 : 0;
        return `M ${c} ${c} L ${c + r * Math.cos(a1)} ${c + r * Math.sin(a1)} A ${r} ${r} 0 ${large} 1 ${c + r * Math.cos(a2)} ${c + r * Math.sin(a2)} Z`;
      })()
    : null;
  const sectorLabel = SECTORIZATIONS.find((s) => s.id === sectorization)?.label ?? sectorization;
  const label = universalReuse
    ? `Reuso universal CDMA (N = 1): todas las celdas usan la misma frecuencia; antena ${sectorLabel}.`
    : `Clúster N = ${reuseN} (i = ${grid.shift.i}, j = ${grid.shift.j}): celda central y 6 celdas co-canal de primer anillo a D = ${fmt(reuseDistanceKm)} km; ${active} interferentes activos de 6 (${sectorLabel}).`;
  return (
    <svg viewBox={`0 0 ${VIEW} ${VIEW}`} role="img" aria-label={label} className="h-auto w-full max-w-[460px] rounded-lg bg-slate-950" data-testid="hex-scene">
      <title>Mapa hexagonal de reuso de frecuencias</title>
      {grid.cells.map((cell) => {
        const hue = universalReuse ? 190 : (cell.colorIndex * 360) / reuseN;
        const dim = cell.isFirstRingCoChannel && !cell.interferes;
        return (
          <polygon
            key={`${cell.q},${cell.r}`}
            points={hexPolygonPoints(c + cell.x * scale, c + cell.y * scale, size * 0.97)}
            fill={`hsl(${hue} 55% ${cell.colorIndex === 0 && !universalReuse ? 42 : 26}%)`}
            fillOpacity={dim ? 0.35 : 0.9}
            stroke={cell.isCenter ? '#f8fafc' : cell.interferes && !universalReuse ? '#f43f5e' : '#0f172a'}
            strokeWidth={cell.isCenter ? 2.5 : cell.interferes && !universalReuse ? 2.2 : 1}
            strokeDasharray={dim ? '3 3' : undefined}
          />
        );
      })}
      {sectorPath && <path d={sectorPath} fill="#fbbf24" fillOpacity="0.14" stroke="#fbbf24" strokeWidth="1.5" />}
      {!universalReuse && (
        <>
          <circle cx={c} cy={c} r={dPx} fill="none" stroke="#94a3b8" strokeDasharray="4 4" />
          {grid.cells
            .filter((cell) => cell.interferes)
            .map((cell) => (
              <line key={`i-${cell.q},${cell.r}`} x1={c + cell.x * scale} y1={c + cell.y * scale} x2={c} y2={c} stroke="#f43f5e" strokeWidth="1.5" />
            ))}
          <text x={8} y={16} fill="#e2e8f0" fontSize="12">
            N = {reuseN} · D = R√(3N) = {fmt(reuseDistanceKm)} km
          </text>
          <text x={8} y={VIEW - 8} fill="#f43f5e" fontSize="12">
            Interferentes activos: {active}/6
          </text>
        </>
      )}
      {universalReuse && (
        <text x={8} y={16} fill="#e2e8f0" fontSize="12">
          CDMA · reuso 1 (misma frecuencia en todas las celdas)
        </text>
      )}
    </svg>
  );
}
