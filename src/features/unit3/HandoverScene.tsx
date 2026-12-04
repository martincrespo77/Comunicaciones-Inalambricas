import { fmt } from '../../components/format';
import type { HandoverProfileResult } from '../../domain/physics';
import { MOBILE_LINK_LABEL, mobileLinkStateAt, type MobileLinkState } from './handoverLink';
import { HANDOVER_VERDICT_META } from './labels';

const W = 640;
const H = 300;
const X0 = 56;
const X1 = W - 24;
const Y_TOP_DBM = -50;
const Y_BOTTOM_DBM = -115;
const Y0 = 24;
const Y1 = H - 44;

const LINK_COLOR: Readonly<Record<MobileLinkState, string>> = { bs1: '#22d3ee', bs2: '#a78bfa', dual: '#34d399', cortada: '#f43f5e' };

/**
 * Curvas RSSI de BS1 y BS2 con los umbrales de HO y RX, la banda Δ, el punto de disparo,
 * la zona de doble canal (soft handover) y un móvil que recorre el trayecto (`progress` ∈ [0, 1]).
 */
export function HandoverScene({
  handover,
  distanceM,
  umbralHoDbm,
  umbralRxDbm,
  progress,
}: {
  handover: HandoverProfileResult;
  distanceM: number;
  umbralHoDbm: number;
  umbralRxDbm: number;
  progress: number;
}) {
  const xOf = (m: number) => X0 + (m / distanceM) * (X1 - X0);
  const yOf = (dbm: number) => Y0 + ((Y_TOP_DBM - Math.max(Y_BOTTOM_DBM, Math.min(Y_TOP_DBM, dbm))) / (Y_TOP_DBM - Y_BOTTOM_DBM)) * (Y1 - Y0);
  const path = (key: 'rssiBs1Dbm' | 'rssiBs2Dbm') =>
    handover.profile.map((p, k) => `${k === 0 ? 'M' : 'L'} ${xOf(p.positionM).toFixed(1)} ${yOf(p[key]).toFixed(1)}`).join(' ');
  const verdict = HANDOVER_VERDICT_META[handover.diagnosis.verdict];
  const zone = handover.dualChannelZone;
  const trigger = handover.handoverTriggerPositionM;
  const mobileM = Math.min(1, Math.max(0, progress)) * distanceM;
  const state = mobileLinkStateAt(mobileM, handover);
  const mx = xOf(mobileM);
  const my = Y1 + 22;
  const hoY = yOf(umbralHoDbm);
  const rxY = yOf(umbralRxDbm);
  const linkTo = (bsX: number) => <line x1={mx} y1={my} x2={bsX} y2={Y1 + 22} stroke={LINK_COLOR[state]} strokeWidth="2" strokeDasharray="5 4" />;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={`Handover ${zone ? 'soft' : 'hard'}: Δ = ${fmt(handover.diagnosis.deltaDb, 0)} dB (${verdict.label}); ${
        trigger === null ? 'BS1 nunca cae bajo el umbral de HO' : `disparo a ${fmt(trigger, 0)} m`
      }${zone ? `; zona de doble enlace de ${fmt(zone.startM, 0)} a ${fmt(zone.endM, 0)} m` : ''}. Móvil: ${MOBILE_LINK_LABEL[state]}.`}
      className="h-auto w-full rounded-lg bg-slate-950"
      data-testid="handover-scene"
    >
      <title>Perfil RSSI y handover entre BS1 y BS2</title>
      {[-50, -60, -70, -80, -90, -100, -110].map((d) => (
        <g key={d}>
          <line x1={X0} x2={X1} y1={yOf(d)} y2={yOf(d)} stroke="#1e293b" />
          <text x={X0 - 6} y={yOf(d) + 4} fill="#64748b" fontSize="10" textAnchor="end">
            {d}
          </text>
        </g>
      ))}
      <text x={8} y={14} fill="#94a3b8" fontSize="10">
        dBm
      </text>
      {zone && (
        <rect x={xOf(zone.startM)} y={Y0} width={Math.max(1, xOf(zone.endM) - xOf(zone.startM))} height={Y1 - Y0} fill="#34d399" fillOpacity="0.12" data-testid="handover-dual-zone" />
      )}
      <rect x={X0} y={hoY} width={X1 - X0} height={Math.max(1, rxY - hoY)} fill={verdict.color} fillOpacity="0.16" />
      <line x1={X0} x2={X1} y1={hoY} y2={hoY} stroke="#fbbf24" strokeDasharray="6 4" />
      <line x1={X0} x2={X1} y1={rxY} y2={rxY} stroke="#f43f5e" strokeDasharray="6 4" />
      <text x={X1 - 4} y={hoY - 4} fill="#fbbf24" fontSize="11" textAnchor="end">
        Umbral HO {umbralHoDbm} dBm
      </text>
      <text x={X1 - 4} y={rxY + 13} fill="#f43f5e" fontSize="11" textAnchor="end">
        Umbral RX {umbralRxDbm} dBm
      </text>
      <text x={X0 + 6} y={(hoY + rxY) / 2 + 4} fill={verdict.color} fontSize="12" fontWeight="bold">
        Δ = {fmt(handover.diagnosis.deltaDb, 0)} dB
      </text>
      <path d={path('rssiBs1Dbm')} fill="none" stroke="#22d3ee" strokeWidth="2.5" />
      <path d={path('rssiBs2Dbm')} fill="none" stroke="#a78bfa" strokeWidth="2.5" />
      {trigger !== null && <line x1={xOf(trigger)} x2={xOf(trigger)} y1={Y0} y2={Y1} stroke="#fbbf24" strokeWidth="1.5" />}
      {zone && (
        <text x={(xOf(zone.startM) + xOf(zone.endM)) / 2} y={Y0 + 12} fill="#34d399" fontSize="11" textAnchor="middle">
          Doble enlace
        </text>
      )}
      <text x={X0} y={Y1 + 14} fill="#22d3ee" fontSize="11">
        BS1
      </text>
      <text x={X1} y={Y1 + 14} fill="#a78bfa" fontSize="11" textAnchor="end">
        BS2
      </text>
      {(state === 'bs1' || state === 'dual') && linkTo(X0)}
      {(state === 'bs2' || state === 'dual') && linkTo(X1)}
      <circle cx={mx} cy={my} r={7} fill={LINK_COLOR[state]} stroke="#0f172a" strokeWidth="2" />
      {state === 'cortada' && (
        <text x={mx} y={my - 10} fill="#f43f5e" fontSize="12" textAnchor="middle" fontWeight="bold">
          ✕
        </text>
      )}
    </svg>
  );
}
