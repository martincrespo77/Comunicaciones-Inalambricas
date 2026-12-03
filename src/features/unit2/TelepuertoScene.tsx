import { fmt } from '../../components/format';
import { ACM_MODCOD_TABLE, TARGET_BER, estimatedBerFromMargin, type Modcod } from '../../domain/physics';
import type { TelepuertoEvaluation } from '../../data/unit2Scenarios';
import { LINK_STATUS_META, formatBer } from './labels';

// ─── Cadena RF del Batallón 602 ─────────────────────────────────────────────

const CHAIN_BLOCKS = ['IP/MPLS', 'HUB iDirect', 'Modem L-Band', 'BUC/HPA', 'Antena', 'ARSAT-1', 'VSAT', 'LNB', 'Modem'] as const;
const CHAIN_W = 900;
const CHAIN_H = 170;
const BLOCK_W = 86;
const BLOCK_GAP = (CHAIN_W - 20 - CHAIN_BLOCKS.length * BLOCK_W) / (CHAIN_BLOCKS.length - 1);
const blockX = (i: number) => 10 + i * (BLOCK_W + BLOCK_GAP);
/** Índices de los bloques del tramo de RF (BUC/HPA → antena → satélite → VSAT). */
const RF_FROM = 3;
const RF_TO = 6;

function RfChain({ evaluation, elapsedSec }: { evaluation: TelepuertoEvaluation; elapsedSec: number }) {
  const status = LINK_STATUS_META[evaluation.modcodLink.status];
  const tdma = evaluation.acmActive;
  const x0 = blockX(0) + BLOCK_W;
  const x1 = blockX(CHAIN_BLOCKS.length - 1);
  const span = x1 - x0;
  // TDMA: bursts discretos que recorren la cadena; FDMA: portadoras continuas (trazo que fluye).
  const bursts = tdma ? [0, 0.33, 0.66].map((o) => x0 + (((elapsedSec * 0.25 + o) % 1) * span)) : [];
  const flowOffset = -(elapsedSec * 80) % 24;
  return (
    <svg
      viewBox={`0 0 ${CHAIN_W} ${CHAIN_H}`}
      role="img"
      aria-label={`Cadena RF del Telepuerto 602 en ${tdma ? 'TDMA iDirect con ACM (bursts)' : `FDMA con ${evaluation.effectiveCarrierCount} portadora(s) continua(s)`}; enlace ${status.label}.`}
      className="h-auto w-full rounded-lg bg-slate-900"
    >
      <title>Cadena RF completa del Batallón 602</title>
      <line x1={x0} x2={x1} y1={70} y2={70} stroke="#334155" strokeWidth="6" />
      {!tdma && (
        <line x1={x0} x2={x1} y1={70} y2={70} stroke={status.color} strokeWidth="4" strokeDasharray="14 10" strokeDashoffset={flowOffset} />
      )}
      {bursts.map((x, i) => (
        <rect key={i} x={x - 14} y={62} width={28} height={16} rx={4} fill={status.color} />
      ))}
      {CHAIN_BLOCKS.map((label, i) => {
        const rf = i >= RF_FROM && i <= RF_TO;
        const isSat = label === 'ARSAT-1';
        return (
          <g key={label}>
            <rect
              x={blockX(i)}
              y={isSat ? 18 : 46}
              width={BLOCK_W}
              height={48}
              rx={8}
              fill={isSat ? '#1e3a8a' : '#0f172a'}
              stroke={rf ? status.color : '#475569'}
              strokeWidth={rf ? 2.5 : 1.5}
            />
            <text x={blockX(i) + BLOCK_W / 2} y={(isSat ? 18 : 46) + 29} textAnchor="middle" fill="#e2e8f0" fontSize="12">
              {label}
            </text>
          </g>
        );
      })}
      <text x={blockX(RF_FROM)} y={128} fill="#94a3b8" fontSize="12">
        ↑ Ascendente 14 GHz · lluvia {fmt(evaluation.rainUpDb, 1)} dB · L_α {fmt(evaluation.mispointingLossDb)} dB
      </text>
      <text x={blockX(RF_FROM)} y={148} fill="#94a3b8" fontSize="12">
        ↓ Descendente 12 GHz · lluvia {fmt(evaluation.rainDownDb, 1)} dB · G/T VSAT {fmt(evaluation.vsat.gOverTDbK)} dB/K
      </text>
      <text x={10} y={128} fill={status.color} fontSize="13" fontWeight="bold">
        {tdma ? 'TDMA · bursts' : 'FDMA · continuas'}
      </text>
      <text x={10} y={148} fill={status.color} fontSize="12">
        {evaluation.carrier.modcod.label}
      </text>
    </svg>
  );
}

// ─── Analizador espectral del HPA ───────────────────────────────────────────

const SPEC_W = 440;
const SPEC_H = 220;
const SPEC_BASE = 190;
const SPEC_TOP = 30;
/** Rango vertical del analizador: 0 dBc arriba, −50 dBc abajo. */
const SPEC_RANGE_DB = 50;

function SpectrumAnalyzer({ evaluation }: { evaluation: TelepuertoEvaluation }) {
  const n = evaluation.effectiveCarrierCount;
  const im = evaluation.hpa.imProductRelativeDb;
  const hasIm = Number.isFinite(im);
  const slots = n + 2;
  const slotW = (SPEC_W - 40) / slots;
  const xOf = (k: number) => 20 + (k + 1.5) * slotW;
  const yOf = (dbc: number) => SPEC_TOP + (Math.min(SPEC_RANGE_DB, Math.max(0, -dbc)) / SPEC_RANGE_DB) * (SPEC_BASE - SPEC_TOP);
  const imY = hasIm ? yOf(im) : SPEC_BASE;
  return (
    <svg
      viewBox={`0 0 ${SPEC_W} ${SPEC_H}`}
      role="img"
      aria-label={
        hasIm
          ? `Analizador espectral: ${n} portadoras y productos de 3.er orden 2f₁ − f₂ y 2f₂ − f₁ a ${fmt(im, 1)} dBc.`
          : `Analizador espectral: ${n === 1 ? 'una sola portadora' : `${n} portadoras`} sin productos de intermodulación multiportadora.`
      }
      className="h-auto w-full rounded-lg bg-slate-950"
    >
      <title>Analizador espectral HPA / intermodulación</title>
      {[0, 10, 20, 30, 40, 50].map((d) => (
        <g key={d}>
          <line x1={20} x2={SPEC_W - 20} y1={yOf(-d)} y2={yOf(-d)} stroke="#1e293b" />
          <text x={SPEC_W - 18} y={yOf(-d) + 4} fill="#64748b" fontSize="9">
            −{d}
          </text>
        </g>
      ))}
      {Array.from({ length: n }, (_, k) => (
        <rect key={k} x={xOf(k) - slotW * 0.3} y={yOf(0)} width={slotW * 0.6} height={SPEC_BASE - yOf(0)} fill="#22d3ee" fillOpacity="0.75" />
      ))}
      {hasIm && (
        <g>
          <rect x={xOf(-1) - slotW * 0.2} y={imY} width={slotW * 0.4} height={SPEC_BASE - imY} fill="#f43f5e" fillOpacity="0.8" />
          <rect x={xOf(n) - slotW * 0.2} y={imY} width={slotW * 0.4} height={SPEC_BASE - imY} fill="#f43f5e" fillOpacity="0.8" />
          {/* IM en banda: cae sobre las propias portadoras */}
          <line x1={xOf(0) - slotW * 0.5} x2={xOf(n - 1) + slotW * 0.5} y1={imY} y2={imY} stroke="#f43f5e" strokeDasharray="4 3" />
          <text x={xOf(-1)} y={imY - 6} textAnchor="middle" fill="#fda4af" fontSize="10">
            2f₁−f₂
          </text>
          <text x={xOf(n)} y={imY - 6} textAnchor="middle" fill="#fda4af" fontSize="10">
            2f₂−f₁
          </text>
        </g>
      )}
      <line x1={20} x2={SPEC_W - 20} y1={SPEC_BASE} y2={SPEC_BASE} stroke="#475569" />
      <text x={22} y={18} fill="#cbd5e1" fontSize="11">
        dBc · OBO = {fmt(evaluation.saturatedEirpDbw - evaluation.hpa.effectiveEirpDbw, 1)} dB ·{' '}
        {hasIm ? `IM₃ ${fmt(im, 1)} dBc` : 'sin IM multiportadora'}
      </text>
      <text x={SPEC_W / 2} y={SPEC_H - 8} textAnchor="middle" fill="#64748b" fontSize="10">
        frecuencia →
      </text>
    </svg>
  );
}

// ─── Curva BER vs Eb/N0 ─────────────────────────────────────────────────────

const BER_W = 440;
const BER_H = 240;
const PLOT = { x0: 46, x1: 425, y0: 18, y1: 205 } as const;
const EBNO_RANGE = { min: 0, max: 20 } as const;
const LOG_BER_RANGE = { top: 0, bottom: -12 } as const;
/** Una curva por modulación (con el FEC más representativo de la tabla ACM). */
const CURVE_IDS = ['bpsk-1-2', 'qpsk-1-2', 'qpsk-3-4', '8psk-5-6', '16apsk-7-8'] as const;
const CURVE_COLORS: Readonly<Record<string, string>> = {
  BPSK: '#a78bfa',
  QPSK: '#38bdf8',
  '8PSK': '#fbbf24',
  '16APSK': '#f472b6',
  '16QAM': '#fb7185',
};

const bx = (ebNo: number) => PLOT.x0 + ((ebNo - EBNO_RANGE.min) / (EBNO_RANGE.max - EBNO_RANGE.min)) * (PLOT.x1 - PLOT.x0);
const by = (ber: number) => PLOT.y0 + ((LOG_BER_RANGE.top - Math.log10(ber)) / (LOG_BER_RANGE.top - LOG_BER_RANGE.bottom)) * (PLOT.y1 - PLOT.y0);

function curvePoints(m: Modcod): string {
  const pts: string[] = [];
  for (let e = EBNO_RANGE.min; e <= EBNO_RANGE.max + 1e-9; e += 0.25) {
    pts.push(`${bx(e).toFixed(1)},${by(estimatedBerFromMargin(e - m.requiredEbNoDb)).toFixed(1)}`);
  }
  return pts.join(' ');
}

function BerCurve({ evaluation }: { evaluation: TelepuertoEvaluation }) {
  const active = evaluation.carrier.modcod;
  const curves = ACM_MODCOD_TABLE.filter((m) => (CURVE_IDS as readonly string[]).includes(m.id));
  if (!curves.some((m) => m.id === active.id)) curves.push(active);
  const ebNo = evaluation.cn.ebNoDb;
  const ber = evaluation.modcodLink.estimatedBer;
  const px = bx(Math.min(EBNO_RANGE.max, Math.max(EBNO_RANGE.min, ebNo)));
  const py = by(ber);
  const status = LINK_STATUS_META[evaluation.modcodLink.status];
  return (
    <svg
      viewBox={`0 0 ${BER_W} ${BER_H}`}
      role="img"
      aria-label={`Curva BER vs Eb/N₀: punto operativo en ${fmt(ebNo)} dB con ${active.label}, BER ${formatBer(ber)}; umbral objetivo 10⁻⁷.`}
      className="h-auto w-full rounded-lg bg-slate-950"
    >
      <title>BER vs Eb/N₀</title>
      {[0, -3, -6, -9, -12].map((d) => (
        <g key={d}>
          <line x1={PLOT.x0} x2={PLOT.x1} y1={by(10 ** d)} y2={by(10 ** d)} stroke="#1e293b" />
          <text x={PLOT.x0 - 4} y={by(10 ** d) + 4} textAnchor="end" fill="#64748b" fontSize="9">
            10^{d}
          </text>
        </g>
      ))}
      {[0, 5, 10, 15, 20].map((e) => (
        <text key={e} x={bx(e)} y={PLOT.y1 + 14} textAnchor="middle" fill="#64748b" fontSize="9">
          {e}
        </text>
      ))}
      <text x={(PLOT.x0 + PLOT.x1) / 2} y={BER_H - 4} textAnchor="middle" fill="#94a3b8" fontSize="10">
        Eb/N₀ [dB]
      </text>
      <line x1={PLOT.x0} x2={PLOT.x1} y1={by(TARGET_BER)} y2={by(TARGET_BER)} stroke="#34d399" strokeDasharray="6 4" />
      <text x={PLOT.x1} y={by(TARGET_BER) - 4} textAnchor="end" fill="#6ee7b7" fontSize="10">
        objetivo BER = 10⁻⁷
      </text>
      {curves.map((m) => (
        <polyline
          key={m.id}
          points={curvePoints(m)}
          fill="none"
          stroke={CURVE_COLORS[m.modulation]}
          strokeWidth={m.id === active.id ? 3 : 1.5}
          strokeOpacity={m.id === active.id ? 1 : 0.6}
        />
      ))}
      {curves.map((m, i) => (
        <text key={`l-${m.id}`} x={PLOT.x0 + 6} y={PLOT.y1 - 8 - i * 12} fill={CURVE_COLORS[m.modulation]} fontSize="9" fontWeight={m.id === active.id ? 'bold' : 'normal'}>
          {m.label}
        </text>
      ))}
      <circle cx={px} cy={py} r="7" fill={status.color} stroke="#f8fafc" strokeWidth="2" />
    </svg>
  );
}

export function TelepuertoScene({ evaluation, elapsedSec }: { evaluation: TelepuertoEvaluation; elapsedSec: number }) {
  return (
    <div className="space-y-3">
      <RfChain evaluation={evaluation} elapsedSec={elapsedSec} />
      <div className="grid gap-3 md:grid-cols-2">
        <SpectrumAnalyzer evaluation={evaluation} />
        <BerCurve evaluation={evaluation} />
      </div>
    </div>
  );
}
