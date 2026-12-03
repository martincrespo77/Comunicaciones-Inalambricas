import type { HandoverProfileResult } from '../../domain/physics';

export type MobileLinkState = 'bs1' | 'bs2' | 'dual' | 'cortada';

/** Estado del enlace del móvil a lo largo del recorrido (solo presenta el resultado del dominio). */
export function mobileLinkStateAt(positionM: number, handover: HandoverProfileResult): MobileLinkState {
  const trigger = handover.handoverTriggerPositionM;
  if (trigger === null || positionM < trigger) return 'bs1';
  const zone = handover.dualChannelZone;
  if (zone && positionM <= zone.endM) return 'dual';
  return handover.callDropRisk ? 'cortada' : 'bs2';
}

export const MOBILE_LINK_LABEL: Readonly<Record<MobileLinkState, string>> = {
  bs1: 'Conectado a BS1',
  bs2: 'Traspasado a BS2',
  dual: 'Doble enlace BS1 + BS2 (soft handover)',
  cortada: 'Llamada cortada: Δ insuficiente para completar el traspaso',
};
