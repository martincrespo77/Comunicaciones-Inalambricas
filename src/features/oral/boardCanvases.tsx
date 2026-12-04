/**
 * Dibujos de los pizarrones mudos: solo formas geométricas, sin ningún texto ni rótulo que revele
 * el nombre de las partes (los marcadores numerados los agrega `BlindBoardSvg`).
 */
export interface BoardCanvasProps {
  /** Prefijo único para los `id` internos del SVG (marcadores de flecha). */
  readonly idPrefix: string;
}

const INK = '#94a3b8';
const GROUND = '#3f3a2e';
const BEAM = '#22d3ee';

function Arrowhead({ id, color = INK }: { id: string; color?: string }) {
  return (
    <marker id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0 0 L10 5 L0 10 Z" fill={color} />
    </marker>
  );
}

function Mast({ x, yBase, yTop }: { x: number; yBase: number; yTop: number }) {
  return (
    <g stroke={INK} strokeWidth={2} fill="none">
      <line x1={x} y1={yBase} x2={x} y2={yTop} />
      <line x1={x - 8} y1={yBase} x2={x} y2={yTop + (yBase - yTop) * 0.4} />
      <line x1={x + 8} y1={yBase} x2={x} y2={yTop + (yBase - yTop) * 0.4} />
    </g>
  );
}

export function IonosphereCanvas({ idPrefix }: BoardCanvasProps) {
  const arrow = `${idPrefix}-arrow`;
  const layers = [
    { y: 70, h: 44, fill: '#7c3aed' },
    { y: 150, h: 24, fill: '#0d9488' },
    { y: 200, h: 24, fill: '#0284c7' },
    { y: 250, h: 24, fill: '#b45309' },
  ];
  return (
    <g>
      <defs>
        <Arrowhead id={arrow} />
      </defs>
      {layers.map((l) => (
        <rect key={l.y} x={62} y={l.y} width={568} height={l.h} rx={10} fill={l.fill} fillOpacity={0.28} stroke={l.fill} strokeOpacity={0.7} />
      ))}
      <path d="M0 330 Q320 300 640 330 L640 360 L0 360 Z" fill={GROUND} />
      <Mast x={90} yBase={322} yTop={296} />
      <Mast x={550} yBase={322} yTop={296} />
      <path d="M92 300 L320 96 L548 300" fill="none" stroke={BEAM} strokeWidth={2.5} />
      <path d="M92 300 L300 6" fill="none" stroke="#f472b6" strokeWidth={2} strokeDasharray="7 5" />
      <line x1={92} y1={300} x2={92} y2={238} stroke={INK} strokeDasharray="3 4" />
      <path d="M92 262 A38 38 0 0 1 120 274" fill="none" stroke="#fbbf24" strokeWidth={2} />
      <path d="M100 326 Q120 318 140 326 T180 326 T220 326" fill="none" stroke="#a3e635" strokeWidth={2} />
      <line x1={96} y1={346} x2={544} y2={346} stroke={INK} strokeWidth={1.5} markerStart={`url(#${arrow})`} markerEnd={`url(#${arrow})`} />
    </g>
  );
}

export function FresnelCanvas({ idPrefix }: BoardCanvasProps) {
  const arrow = `${idPrefix}-arrow`;
  return (
    <g>
      <defs>
        <Arrowhead id={arrow} color="#fbbf24" />
      </defs>
      <path d="M20 330 Q320 250 620 330 L620 360 L20 360 Z" fill={GROUND} />
      <line x1={20} y1={330} x2={620} y2={330} stroke={INK} strokeDasharray="5 5" />
      <line x1={200} y1={328} x2={200} y2={300} stroke="#fbbf24" strokeWidth={2} markerStart={`url(#${arrow})`} markerEnd={`url(#${arrow})`} />
      <path d="M250 300 L320 226 L390 300 Z" fill="#57534e" stroke="#a8a29e" />
      <Mast x={50} yBase={322} yTop={136} />
      <Mast x={590} yBase={318} yTop={156} />
      <path d="M48 124 Q62 130 48 138" fill="none" stroke={INK} strokeWidth={3} />
      <path d="M592 142 Q578 148 592 156" fill="none" stroke={INK} strokeWidth={3} />
      <ellipse cx={321} cy={140} rx={266} ry={46} transform="rotate(2.2 321 140)" fill={BEAM} fillOpacity={0.08} stroke={BEAM} strokeDasharray="6 4" />
      <line x1={56} y1={131} x2={586} y2={149} stroke={BEAM} strokeWidth={2.5} />
      <line x1={344} y1={228} x2={344} y2={188} stroke="#34d399" strokeWidth={2} markerStart={`url(#${arrow})`} markerEnd={`url(#${arrow})`} />
    </g>
  );
}

export function SatelliteCanvas({ idPrefix }: BoardCanvasProps) {
  const arrow = `${idPrefix}-arrow`;
  return (
    <g>
      <defs>
        <Arrowhead id={arrow} color={BEAM} />
      </defs>
      <path d="M0 340 Q320 300 640 340 L640 360 L0 360 Z" fill={GROUND} />
      <rect x={258} y={38} width={44} height={16} fill="#1e3a8a" stroke="#60a5fa" />
      <rect x={338} y={38} width={44} height={16} fill="#1e3a8a" stroke="#60a5fa" />
      <rect x={304} y={32} width={32} height={28} rx={3} fill="#475569" stroke="#cbd5e1" />
      <line x1={162} y1={236} x2={304} y2={64} stroke={BEAM} strokeWidth={2} markerEnd={`url(#${arrow})`} />
      <line x1={336} y1={64} x2={494} y2={250} stroke={BEAM} strokeWidth={2} strokeDasharray="8 5" markerEnd={`url(#${arrow})`} />
      <ellipse cx={204} cy={158} rx={34} ry={16} fill="#64748b" fillOpacity={0.6} />
      {[186, 198, 210, 222].map((x) => (
        <line key={x} x1={x} y1={178} x2={x - 6} y2={194} stroke="#93c5fd" strokeWidth={2} />
      ))}
      <rect x={44} y={306} width={40} height={24} rx={3} fill="#7f1d1d" stroke="#fca5a5" />
      <path d="M84 318 L132 318 L132 286" fill="none" stroke={INK} strokeWidth={3} />
      <path d="M124 262 Q150 220 186 236" fill="none" stroke="#e2e8f0" strokeWidth={4} />
      <line x1={132} y1={286} x2={150} y2={252} stroke={INK} strokeWidth={2} />
      <path d="M476 272 Q500 232 536 250" fill="none" stroke="#e2e8f0" strokeWidth={4} />
      <path d="M500 280 L500 318 L560 318" fill="none" stroke={INK} strokeWidth={3} />
      <rect x={560} y={306} width={40} height={24} rx={3} fill="#14532d" stroke="#86efac" />
      <g stroke="#facc15" fill="#422006">
        <rect x={420} y={322} width={24} height={16} rx={2} />
        <rect x={458} y={322} width={24} height={16} rx={2} />
        <rect x={496} y={322} width={24} height={16} rx={2} />
      </g>
      <path d="M444 330 L458 330 M482 330 L496 330" stroke="#facc15" />
    </g>
  );
}

const HEX_R = 30;
const CLUSTER_CENTER = { x: 210, y: 180 } as const;

function hexPoints(cx: number, cy: number, r = HEX_R): string {
  return Array.from({ length: 6 }, (_, k) => {
    const a = (Math.PI / 3) * k;
    return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
}

/** Centro a distancia `dist` y ángulo `deg` (sentido antihorario, eje y hacia arriba). */
function polar(dist: number, deg: number) {
  const a = (deg * Math.PI) / 180;
  return { x: CLUSTER_CENTER.x + dist * Math.cos(a), y: CLUSTER_CENTER.y - dist * Math.sin(a) };
}

// Clúster N = 7 (i = 2, j = 1): vecinos a √3·R y cocanales a √21·R rotados 19,1°.
const NEIGHBORS = [30, 90, 150, 210, 270, 330].map((deg) => polar(Math.sqrt(3) * HEX_R, deg));
const CO_CHANNEL = [49.1, 109.1, 169.1, 229.1, 289.1, 349.1].map((deg) => polar(Math.sqrt(21) * HEX_R, deg));

export function CellularCanvas({ idPrefix }: BoardCanvasProps) {
  const arrow = `${idPrefix}-arrow`;
  const far = CO_CHANNEL[5] ?? CLUSTER_CENTER;
  const { x: cx, y: cy } = CLUSTER_CENTER;
  const sector = `M${cx} ${cy} L${(cx + HEX_R * Math.cos(Math.PI / 6)).toFixed(1)} ${(cy - HEX_R * Math.sin(Math.PI / 6)).toFixed(1)} A${HEX_R} ${HEX_R} 0 0 0 ${(cx - HEX_R * Math.cos(Math.PI / 6)).toFixed(1)} ${(cy - HEX_R * Math.sin(Math.PI / 6)).toFixed(1)} Z`;
  return (
    <g>
      <defs>
        <Arrowhead id={arrow} color="#fbbf24" />
      </defs>
      {NEIGHBORS.map((c) => (
        <polygon key={`n-${c.x.toFixed(0)}-${c.y.toFixed(0)}`} points={hexPoints(c.x, c.y)} fill="#1e293b" stroke="#475569" />
      ))}
      {CO_CHANNEL.map((c) => (
        <polygon key={`c-${c.x.toFixed(0)}-${c.y.toFixed(0)}`} points={hexPoints(c.x, c.y)} fill="#be123c" fillOpacity={0.35} stroke="#fb7185" />
      ))}
      <polygon points={hexPoints(cx, cy)} fill="#0e7490" fillOpacity={0.45} stroke="#22d3ee" strokeWidth={2} />
      <path d={sector} fill="#fbbf24" fillOpacity={0.35} stroke="#fbbf24" />
      <line x1={cx} y1={cy} x2={far.x} y2={far.y} stroke="#fbbf24" strokeWidth={2} markerEnd={`url(#${arrow})`} />
      {CO_CHANNEL.slice(0, 2).map((c) => (
        <line key={`i-${c.x.toFixed(0)}`} x1={c.x} y1={c.y} x2={cx} y2={cy - 8} stroke="#fb7185" strokeDasharray="4 4" />
      ))}
      <rect x={505} y={70} width={30} height={230} fill="#a78bfa" fillOpacity={0.18} />
      <line x1={505} y1={70} x2={505} y2={300} stroke="#a78bfa" strokeDasharray="5 4" />
      <line x1={535} y1={70} x2={535} y2={300} stroke="#a78bfa" strokeDasharray="5 4" />
      <path d="M440 112 C480 150 540 230 600 290" fill="none" stroke={BEAM} strokeWidth={2} />
      <path d="M600 112 C560 150 500 230 440 290" fill="none" stroke="#34d399" strokeWidth={2} />
      <Mast x={440} yBase={300} yTop={262} />
      <Mast x={600} yBase={300} yTop={262} />
      <rect x={470} y={318} width={10} height={18} rx={2} fill="#e2e8f0" />
      <line x1={486} y1={327} x2={520} y2={327} stroke="#e2e8f0" strokeWidth={1.5} markerEnd={`url(#${arrow})`} />
    </g>
  );
}

export function CabfraCanvas({ idPrefix }: BoardCanvasProps) {
  const arrow = `${idPrefix}-arrow`;
  const rows = [96, 140, 184, 228, 272];
  return (
    <g>
      <defs>
        <Arrowhead id={arrow} />
      </defs>
      <rect x={30} y={30} width={300} height={300} rx={6} fill="#f8fafc" fillOpacity={0.08} stroke="#cbd5e1" />
      <rect x={42} y={44} width={124} height={24} rx={3} fill="#475569" />
      <rect x={184} y={44} width={124} height={24} rx={3} fill="#0e7490" />
      <line x1={175} y1={40} x2={175} y2={320} stroke="#64748b" />
      {rows.map((y) => (
        <line key={y} x1={36} y1={y} x2={324} y2={y} stroke="#334155" />
      ))}
      <rect x={52} y={108} width={92} height={20} rx={2} fill="#94a3b8" />
      <rect x={52} y={152} width={92} height={20} rx={2} fill="#94a3b8" />
      <rect x={52} y={198} width={66} height={8} rx={2} fill="#94a3b8" />
      <rect x={52} y={242} width={92} height={20} rx={2} fill="#94a3b8" />
      <rect x={194} y={108} width={92} height={20} rx={2} fill="#e2e8f0" />
      <rect x={194} y={166} width={70} height={8} rx={2} fill="#e2e8f0" />
      <rect x={194} y={242} width={92} height={20} rx={2} fill="#e2e8f0" />
      <rect x={194} y={284} width={60} height={8} rx={2} fill="#e2e8f0" />
      <path d="M318 290 L352 290 L362 302 L352 314 L318 314 Z" fill="#b45309" stroke="#fbbf24" />
      <path d="M364 302 Q378 302 386 280" fill="none" stroke={INK} strokeWidth={1.5} markerEnd={`url(#${arrow})`} />
      <rect x={380} y={40} width={240} height={290} rx={6} fill="#f8fafc" fillOpacity={0.05} stroke="#94a3b8" strokeDasharray="6 4" />
      {[70, 96, 122, 148, 236, 262, 288].map((y, i) => (
        <rect key={y} x={398} y={y} width={i % 3 === 2 ? 150 : 200} height={7} rx={2} fill="#64748b" />
      ))}
      <rect x={398} y={172} width={150} height={48} rx={4} fill="#1d4ed8" fillOpacity={0.25} stroke="#60a5fa" />
      <circle cx={584} cy={196} r={20} fill="none" stroke="#f472b6" strokeWidth={2} />
      <circle cx={584} cy={196} r={13} fill="none" stroke="#f472b6" strokeDasharray="3 3" />
    </g>
  );
}
