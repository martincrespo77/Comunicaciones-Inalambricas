import { useState, type ReactNode } from 'react';
import { SegmentedControl } from '../../components/ui';
import {
  INTERFERERS_BY_SECTORIZATION,
  cellularSignalToInterferenceDb,
  nearFieldBoundaryMeters,
  type Sectorization,
} from '../../domain/physics';

const RAY = '#22d3ee';
const DISH = '#e2e8f0';
const BLOCK = '#f43f5e';
const FEED = '#f59e0b';

function Frame({ label, children }: { label: string; children: ReactNode }) {
  return (
    <svg viewBox="0 0 320 200" role="img" aria-label={label} className="w-full rounded-lg bg-[#050914]">
      {children}
    </svg>
  );
}

/** Rayos paralelos que llegan del satélite, se reflejan en la parábola y convergen al foco. */
export function PrimeFocusDiagram() {
  const ys = [-60, -40, -20, 20, 40, 60];
  return (
    <Frame label="Parabólica de foco centrado: el alimentador bloquea el centro del haz">
      <g transform="translate(70 100)">
        <path d="M 0 -80 Q -55 0 0 80" fill="none" stroke={DISH} strokeWidth={4} />
        {ys.map((y) => {
          const x = -55 * (1 - (y / 80) ** 2) * 0.5;
          return (
            <g key={y}>
              <line x1={250} y1={y} x2={x} y2={y} stroke={RAY} strokeOpacity={0.7} />
              <line x1={x} y1={y} x2={70} y2={0} stroke={RAY} strokeOpacity={0.7} />
            </g>
          );
        })}
        <rect x={150} y={-22} width={100} height={44} fill={BLOCK} fillOpacity={0.18} />
        <line x1={0} y1={-70} x2={70} y2={0} stroke="#94a3b8" strokeWidth={2} />
        <line x1={0} y1={70} x2={70} y2={0} stroke="#94a3b8" strokeWidth={2} />
        <rect x={64} y={-10} width={16} height={20} fill={FEED} />
        <text x={86} y={-14} fill="#fcd34d" fontSize="10">Feed en el foco</text>
        <text x={150} y={36} fill="#fda4af" fontSize="10">Sombra / bloqueo central</text>
      </g>
    </Frame>
  );
}

export function OffsetDiagram() {
  const ys = [-70, -55, -40, -25, -10];
  return (
    <Frame label="Parabólica offset: el feed queda fuera del haz, sin bloqueo">
      <g transform="translate(60 120)">
        <path d="M 0 -95 Q -30 -40 10 5" fill="none" stroke={DISH} strokeWidth={4} />
        {ys.map((y) => {
          const t = (y + 95) / 100;
          const x = -30 * 2 * t * (1 - t) + 10 * t * t;
          return (
            <g key={y}>
              <line x1={260} y1={y} x2={x} y2={y} stroke={RAY} strokeOpacity={0.75} />
              <line x1={x} y1={y} x2={60} y2={60} stroke={RAY} strokeOpacity={0.75} />
            </g>
          );
        })}
        <rect x={52} y={52} width={18} height={18} fill={FEED} />
        <text x={76} y={66} fill="#fcd34d" fontSize="10">Feed + LNB + HPA (fuera del haz)</text>
        <text x={110} y={-80} fill="#6ee7b7" fontSize="10">Haz despejado: η ≈ 0,85</text>
      </g>
    </Frame>
  );
}

export function GregorianDiagram() {
  const ys = [-60, -35, 35, 60];
  return (
    <Frame label="Antena Gregoriana: subreflector elíptico más allá del foco">
      <g transform="translate(60 100)">
        <path d="M 0 -80 Q -55 0 0 80" fill="none" stroke={DISH} strokeWidth={4} />
        {ys.map((y) => {
          const x = -55 * (1 - (y / 80) ** 2) * 0.5;
          return (
            <g key={y}>
              <line x1={250} y1={y} x2={x} y2={y} stroke={RAY} strokeOpacity={0.6} />
              <line x1={x} y1={y} x2={150} y2={y * 0.25} stroke={RAY} strokeOpacity={0.6} />
              <line x1={150} y1={y * 0.25} x2={-10} y2={0} stroke={FEED} strokeOpacity={0.7} />
            </g>
          );
        })}
        <path d="M 150 -22 Q 162 0 150 22" fill="none" stroke="#a78bfa" strokeWidth={4} />
        <circle cx={110} cy={0} r={3} fill="#f8fafc" />
        <text x={92} y={-8} fill="#cbd5e1" fontSize="9">F</text>
        <rect x={-22} y={-7} width={14} height={14} fill={FEED} />
        <text x={160} y={-28} fill="#c4b5fd" fontSize="10">Subreflector elíptico</text>
        <text x={-20} y={95} fill="#fcd34d" fontSize="10">Feed detrás del reflector principal</text>
      </g>
    </Frame>
  );
}

export function TerrestrialDiagram() {
  return (
    <Frame label="Parabólica terrestre STD frente a HP: lóbulo trasero reducido">
      {(['STD', 'HP'] as const).map((kind, i) => {
        const back = kind === 'STD' ? 26 : 8;
        return (
          <g key={kind} transform={`translate(${80 + i * 160} 100)`}>
            <path d="M 0 0 L 70 -18 Q 85 0 70 18 Z" fill={RAY} fillOpacity={0.35} />
            <path d={`M 0 0 L ${-back} -10 Q ${-back - 6} 0 ${-back} 10 Z`} fill={BLOCK} fillOpacity={0.5} />
            <path d="M -4 -30 Q -16 0 -4 30" fill="none" stroke={DISH} strokeWidth={3} />
            {kind === 'HP' && <rect x={-6} y={-32} width={22} height={64} fill="none" stroke="#a78bfa" strokeWidth={2} />}
            <text x={-20} y={60} fill="#e2e8f0" fontSize="11">
              {kind}: F/B {kind === 'STD' ? 36 : 62} dB
            </text>
          </g>
        );
      })}
    </Frame>
  );
}

export function PassiveReflectorDiagram() {
  return (
    <Frame label="Reflector pasivo plano que desvía el haz alrededor de un cerro">
      <path d="M 120 190 L 175 90 L 230 190 Z" fill="#334155" />
      <rect x={20} y={130} width={10} height={60} fill="#64748b" />
      <rect x={290} y={130} width={10} height={60} fill="#64748b" />
      <line x1={174} y1={30} x2={196} y2={52} stroke={DISH} strokeWidth={5} />
      <line x1={30} y1={130} x2={185} y2={41} stroke={RAY} />
      <line x1={185} y1={41} x2={290} y2={130} stroke={RAY} />
      <text x={200} y={36} fill="#e2e8f0" fontSize="10">Espejo plano (a·cos ψ)</text>
      <text x={8} y={122} fill="#94a3b8" fontSize="10">Sitio A</text>
      <text x={272} y={122} fill="#94a3b8" fontSize="10">Sitio B</text>
      <text x={140} y={180} fill="#cbd5e1" fontSize="10">Obstáculo</text>
    </Frame>
  );
}

export function SpaceDiversityDiagram() {
  return (
    <Frame label="Diversidad espacial vertical: dos antenas separadas Δh">
      <rect x={260} y={40} width={8} height={150} fill="#64748b" />
      <rect x={30} y={60} width={8} height={130} fill="#64748b" />
      <rect x={250} y={60} width={14} height={14} fill={FEED} />
      <rect x={250} y={110} width={14} height={14} fill={FEED} />
      <line x1={38} y1={66} x2={250} y2={67} stroke={RAY} />
      <line x1={38} y1={66} x2={150} y2={190} stroke="#a78bfa" strokeDasharray="4 3" />
      <line x1={150} y1={190} x2={250} y2={117} stroke="#a78bfa" strokeDasharray="4 3" />
      <rect x={0} y={190} width={320} height={10} fill="#1e3a8a" />
      <line x1={280} y1={67} x2={280} y2={117} stroke="#10b981" />
      <text x={285} y={96} fill="#6ee7b7" fontSize="11">Δh</text>
      <text x={60} y={186} fill="#c4b5fd" fontSize="10">Rayo reflejado (agua)</text>
    </Frame>
  );
}

const SECTOR_OPTIONS = [
  { id: 'omni', label: 'Omni' },
  { id: '120deg', label: '120°' },
  { id: '60deg', label: '60°' },
] as const satisfies readonly { id: Sectorization; label: string }[];

const SECTOR_LOBES: Readonly<Record<Sectorization, number>> = { omni: 1, '120deg': 3, '60deg': 6 };

export function CellularSectorDiagram() {
  const [sector, setSector] = useState<Sectorization>('120deg');
  const lobes = SECTOR_LOBES[sector];
  const ci = cellularSignalToInterferenceDb(7, sector);
  const width = 360 / lobes;
  return (
    <div className="space-y-2">
      <SegmentedControl label="Sectorización" options={SECTOR_OPTIONS} value={sector} onChange={setSector} />
      <Frame label={`Celda con sectorización ${sector}`}>
        <g transform="translate(160 100)">
          <polygon points="80,0 40,69 -40,69 -80,0 -40,-69 40,-69" fill="none" stroke="#475569" />
          {lobes === 1 ? (
            <circle r={62} fill={RAY} fillOpacity={0.25} stroke={RAY} />
          ) : (
            Array.from({ length: lobes }, (_, i) => {
              const start = ((i * width - width / 2 + 2) * Math.PI) / 180;
              const end = (((i + 1) * width - width / 2 - 2) * Math.PI) / 180;
              const r = 70;
              return (
                <path
                  key={i}
                  d={`M 0 0 L ${r * Math.cos(start)} ${-r * Math.sin(start)} A ${r} ${r} 0 0 0 ${r * Math.cos(end)} ${-r * Math.sin(end)} Z`}
                  fill={i % 2 ? FEED : RAY}
                  fillOpacity={0.3}
                  stroke={i % 2 ? FEED : RAY}
                />
              );
            })
          )}
          <circle r={4} fill="#f8fafc" />
        </g>
      </Frame>
      <p className="font-mono text-sm text-cyan-300" data-testid="sector-ci">
        N = 7 · interferentes: {INTERFERERS_BY_SECTORIZATION[sector]} · C/I ≈ {ci.toFixed(2)} dB
      </p>
    </div>
  );
}

export function NfcLoopDiagram() {
  const boundary = nearFieldBoundaryMeters(13.56e6);
  return (
    <div className="space-y-2">
      <Frame label="Acoplamiento inductivo entre lector y tag NFC">
        <g transform="translate(90 100)">
          {[0, 8, 16].map((d) => (
            <rect key={d} x={-30 + d / 2} y={-45 + d} width={20 - d} height={90 - 2 * d} rx={4} fill="none" stroke={FEED} strokeWidth={2} />
          ))}
          <text x={-45} y={70} fill="#fcd34d" fontSize="10">Lector</text>
        </g>
        <g transform="translate(220 100)">
          {[0, 8].map((d) => (
            <rect key={d} x={-10 + d / 2} y={-35 + d} width={20 - d} height={70 - 2 * d} rx={4} fill="none" stroke="#10b981" strokeWidth={2} />
          ))}
          <rect x={-4} y={-4} width={8} height={8} fill="#10b981" />
          <text x={-30} y={60} fill="#6ee7b7" fontSize="10">Tag pasivo</text>
        </g>
        {[22, 38, 54].map((r) => (
          <ellipse key={r} cx={155} cy={100} rx={r * 1.6} ry={r} fill="none" stroke={RAY} strokeOpacity={0.5} strokeDasharray="3 3" />
        ))}
        <text x={110} y={22} fill="#a5f3fc" fontSize="10">Campo magnético H (≈ 10 cm)</text>
      </Frame>
      <p className="font-mono text-sm text-cyan-300" data-testid="nfc-boundary">
        13,56 MHz → λ/2π ≈ {boundary.toFixed(2)} m ≫ 0,10 m: régimen de campo cercano
      </p>
    </div>
  );
}
