import { ACM_MODCOD_TABLE, geoLookAngles } from '../../domain/physics';
import { findCourseAsset } from '../courseAssets';
import type { Mission } from '../missions';
import { U1_MISSION_IDS } from '../unit1Scenarios';
import {
  ANTENNA_TYPES,
  LOOK_ANGLES_FIGURES,
  LOOK_ANGLES_MISSIONS,
  LOOK_ANGLES_PRESETS,
  MISSION_DVB_BANDWIDTH_HZ,
  TELEPUERTO_FIGURES,
  TELEPUERTO_MISSIONS,
  TELEPUERTO_PRESETS,
  U2_MISSION_IDS,
  clampLookAnglesMispointing,
  evaluateLookAnglesState,
  evaluateTelepuertoState,
  initialLookAnglesState,
  initialTelepuertoState,
  maxMispointingDeg,
  parcial2017GtReference,
  telepuertoMaxMispointingDeg,
  type LookAnglesLabState,
  type TelepuertoLabState,
} from '../unit2Scenarios';

function mission<T>(list: readonly Mission<T>[], id: string): Mission<T> {
  const m = list.find((x) => x.id === id);
  if (!m) throw new Error(`misión ${id} inexistente`);
  return m;
}

describe('Lab U2-A — presets de apuntamiento', () => {
  it('eficiencias de antena de cátedra', () => {
    expect(ANTENNA_TYPES.map((a) => [a.id, a.efficiency])).toEqual([
      ['prime-focus', 0.55],
      ['offset', 0.85],
      ['gregorian', 0.75],
    ]);
  });

  it('Campo de Mayo → ARSAT-1: visible, θ ≈ 47,5°, φ ≈ 337,6° (NNO, estación al este del satélite)', () => {
    const e = evaluateLookAnglesState(initialLookAnglesState('campo-mayo-arsat1'));
    expect(e.look.isVisible).toBe(true);
    expect(e.look.elevationDeg).toBeCloseTo(47.47, 2);
    expect(e.look.azimuthDeg).toBeCloseTo(337.6, 1);
    expect(e.look.quadrant).toBe('S-este-del-satelite');
    expect(e.receive?.gOverTDbK).toBeGreaterThan(20);
  });

  it('ARSAT-2 (81° O) exige más giro al oeste que ARSAT-1', () => {
    const a1 = evaluateLookAnglesState(initialLookAnglesState('campo-mayo-arsat1')).look;
    const a2 = evaluateLookAnglesState(initialLookAnglesState('campo-mayo-arsat2')).look;
    expect(a2.azimuthDeg).toBeLessThan(a1.azimuthDeg);
    expect(a2.elevationDeg).toBeLessThan(a1.elevationDeg);
  });

  it('al sur baja la elevación y crece el trayecto de lluvia: Campo de Mayo > Ushuaia > Marambio', () => {
    const el = (id: Parameters<typeof initialLookAnglesState>[0]) => evaluateLookAnglesState(initialLookAnglesState(id)).look.elevationDeg;
    expect(el('campo-mayo-arsat1')).toBeGreaterThan(el('ushuaia-arsat1'));
    expect(el('ushuaia-arsat1')).toBeGreaterThan(el('marambio-arsat1'));
    const rainPath = (id: Parameters<typeof initialLookAnglesState>[0]) =>
      evaluateLookAnglesState({ ...initialLookAnglesState(id), rainRateMmH: 40 }).rain?.slantPathKm ?? 0;
    expect(rainPath('marambio-arsat1')).toBeGreaterThan(0);
  });

  it('meseta polar 79° S: θ < 0°, sin trayecto ni G/T', () => {
    const e = evaluateLookAnglesState(initialLookAnglesState('polar-79s'));
    expect(e.look.elevationDeg).toBeLessThan(0);
    expect(e.look.isVisible).toBe(false);
    expect(e.receive).toBeNull();
    expect(e.rain).toBeNull();
    expect(e.slantRangeKm).toBeNull();
  });

  it('referencia Parcial 2017 Ej. 5 / 2022 Ej. 4: T_s ≈ 578,6 K, G/T ≈ 8,87 dB/K, C/N₀ ≈ 103,5 dB-Hz', () => {
    const r = parcial2017GtReference();
    expect(r.systemTempK).toBeCloseTo(578.6, 1);
    expect(r.gOverTDbK).toBeCloseTo(8.87, 1);
    expect(r.eirpDbw).toBeCloseTo(72.5, 10);
    expect(r.cNoDbHz).toBeCloseTo(103.5, 1);
  });

  it('la lluvia y el desapuntamiento degradan G/T; el reparto de ruido suma 100 %', () => {
    const s = initialLookAnglesState('campo-mayo-arsat1');
    const clear = evaluateLookAnglesState(s);
    const rainy = evaluateLookAnglesState({ ...s, rainRateMmH: 60 });
    const off = evaluateLookAnglesState({ ...s, mispointingDeg: clear.maxMispointingDeg });
    expect(rainy.receive!.gOverTDbK).toBeLessThan(clear.receive!.gOverTDbK);
    expect(off.receive!.gOverTDbK).toBeCloseTo(clear.receive!.gOverTDbK - 3, 10);
    const sh = rainy.noiseShares!;
    expect(sh.antennaPct + sh.linePct + sh.receiverPct).toBeCloseTo(100, 10);
  });

  it('α se acota a θ₋₃dB/2 al angostar el haz', () => {
    const s: LookAnglesLabState = { ...initialLookAnglesState('campo-mayo-arsat1'), diameterM: 0.6, mispointingDeg: 1 };
    const wider = clampLookAnglesMispointing(s);
    expect(wider.mispointingDeg).toBe(1);
    const narrowed = clampLookAnglesMispointing({ ...s, diameterM: 6 });
    expect(narrowed.mispointingDeg).toBeCloseTo(maxMispointingDeg(6, 12), 12);
    // El evaluador también es robusto ante un α fuera de rango
    expect(() => evaluateLookAnglesState({ ...s, diameterM: 6 })).not.toThrow();
  });

  it('cada preset cita su fuente', () => {
    for (const p of LOOK_ANGLES_PRESETS) expect(p.sourceDoc.length).toBeGreaterThan(5);
    for (const p of TELEPUERTO_PRESETS) expect(p.sourceDoc.length).toBeGreaterThan(5);
  });
});

describe('Lab U2-B — Telepuerto 602', () => {
  const ev = (s: TelepuertoLabState) => evaluateTelepuertoState(s);

  it('operación normal: ACM en 16APSK 7/8 u 8PSK 5/6 con BER < 10⁻⁷', () => {
    const e = ev(initialTelepuertoState('tp-normal'));
    expect(e.acmActive).toBe(true);
    expect(['16apsk-7-8', '8psk-5-6']).toContain(e.carrier.modcod.id);
    expect(e.modcodLink.estimatedBer).toBeLessThan(1e-7);
    expect(e.hpa.cNoIntermodDbHz).toBeUndefined();
    expect(e.carrier.symbolRateBaud).toBeCloseTo(28e6, 0);
    expect(e.carrier.bandwidthHz).toBeCloseTo(33.6e6, 0);
  });

  it('tormenta Ku: FDMA manual cae; TDMA ACM conmuta a QPSK 1/2 o BPSK 1/2 y sostiene BER ≤ 10⁻⁷', () => {
    const storm = initialTelepuertoState('tp-storm');
    const fdma = ev(storm);
    expect(fdma.rainDownDb).toBeGreaterThan(0);
    expect(fdma.rainDownDb).toBeLessThan(fdma.rainUpDb);
    expect(['degraded', 'down']).toContain(fdma.modcodLink.status);
    const acm = ev({ ...storm, accessMode: 'tdma-acm' });
    expect(['qpsk-1-2', 'bpsk-1-2']).toContain(acm.carrier.modcod.id);
    expect(acm.modcodLink.estimatedBer).toBeLessThanOrEqual(1e-7);
    expect(acm.carrier.bandwidthHz).toBeCloseTo(fdma.carrier.bandwidthHz, 6);
    expect(acm.carrier.throughputBps).toBeLessThan(fdma.carrier.throughputBps);
  });

  it('saturación FDMA: OBO 1 dB cae por IM; OBO 4–9 dB sano; OBO ≥ 12 dB queda sin potencia', () => {
    const s = initialTelepuertoState('tp-fdma-saturation');
    const at = (obo: number) => ev({ ...s, outputBackoffDb: obo });
    expect(at(1).hpa.operatingRegime).toBe('saturated-intermod');
    expect(at(1).modcodLink.linkHealthy).toBe(false);
    expect(at(1).link.cNoIntermodDbHz!).toBeLessThan(at(1).link.cNoUpDbHz);
    for (const obo of [4, 5, 6, 7, 8, 9]) expect(at(obo).modcodLink.linkHealthy).toBe(true);
    expect(at(12).hpa.operatingRegime).toBe('power-starved');
    expect(at(12).modcodLink.linkHealthy).toBe(false);
    // Compromiso: la PIRE por portadora baja 1 dB por dB de OBO
    expect(at(4).hpa.eirpPerCarrierDbw - at(5).hpa.eirpPerCarrierDbw).toBeCloseTo(1, 12);
  });

  it('desapuntamiento creciente: L_α sube hasta 3 dB en θ₋₃dB/2 y ACM baja de ModCod', () => {
    const s = initialTelepuertoState('tp-mispointing');
    const max = telepuertoMaxMispointingDeg();
    const centered = ev({ ...s, mispointingDeg: 0 });
    const edge = ev({ ...s, mispointingDeg: max });
    expect(edge.mispointingLossDb).toBeCloseTo(3, 10);
    expect(edge.link.cNoUpDbHz).toBeCloseTo(centered.link.cNoUpDbHz - 3, 10);
    const order = ACM_MODCOD_TABLE.map((m) => m.id);
    expect(order.indexOf(edge.carrier.modcod.id)).toBeGreaterThan(order.indexOf(centered.carrier.modcod.id));
  });

  it('presets DVB: Parcial 2022 → 2,7 MHz y Parcial 2025 → 3,2 MHz', () => {
    expect(ev(initialTelepuertoState('dvb-2022')).carrier.bandwidthHz / 1e6).toBeCloseTo(2.7, 9);
    expect(ev(initialTelepuertoState('dvb-2025')).carrier.bandwidthHz / 1e6).toBeCloseTo(3.2, 9);
  });

  it('TDMA ignora la cantidad de portadoras FDMA (un burst por vez)', () => {
    const s = { ...initialTelepuertoState('tp-normal'), carrierCount: 8 };
    expect(ev(s).effectiveCarrierCount).toBe(1);
    expect(ev(s).hpa.cNoIntermodDbHz).toBeUndefined();
  });
});

describe('Misiones U2', () => {
  it('6 misiones con IDs únicos y sin colisión con U1', () => {
    expect(U2_MISSION_IDS).toEqual([
      'u2-gt-campo-mayo',
      'u2-gt-rain-recovery',
      'u2-geo-polar-limit',
      'u2-tp602-acm-storm',
      'u2-tp602-fdma-backoff',
      'u2-dvb-bandwidth',
    ]);
    expect(new Set([...U1_MISSION_IDS, ...U2_MISSION_IDS]).size).toBe(U1_MISSION_IDS.length + U2_MISSION_IDS.length);
  });

  it('ningún escenario de partida viene resuelto', () => {
    for (const m of LOOK_ANGLES_MISSIONS) expect(m.isAccomplished(m.startState())).toBe(false);
    for (const m of TELEPUERTO_MISSIONS) expect(m.isAccomplished(m.startState())).toBe(false);
  });

  it('G/T de Campo de Mayo: Offset 2,4 m, LNA de 1 dB y α ≤ 0,1° la cumple; Prime Focus no', () => {
    const m = mission(LOOK_ANGLES_MISSIONS, 'u2-gt-campo-mayo');
    const solved: LookAnglesLabState = { ...m.startState(), antennaKind: 'offset', diameterM: 2.4, lnaNoiseFigureDb: 1, lineLossDb: 0.5, mispointingDeg: 0.05 };
    expect(m.isAccomplished(solved)).toBe(true);
    expect(m.isAccomplished({ ...solved, mispointingDeg: 0.11 })).toBe(false);
    expect(m.isAccomplished({ ...solved, antennaKind: 'prime-focus', diameterM: 6 })).toBe(false);
    expect(m.isAccomplished({ ...solved, frequencyGHz: 4 })).toBe(false);
    expect(m.isAccomplished({ ...solved, satLonDeg: -81 })).toBe(false);
  });

  it('lluvia austral: mejorar la cadena recupera G/T ≥ 16 sin quitar la lluvia', () => {
    const m = mission(LOOK_ANGLES_MISSIONS, 'u2-gt-rain-recovery');
    const start = m.startState();
    expect(evaluateLookAnglesState(start).receive!.gOverTDbK).toBeLessThan(16);
    const solved: LookAnglesLabState = { ...start, antennaKind: 'gregorian', diameterM: 3.8, lineLossDb: 0.2, lnaNoiseFigureDb: 0.5 };
    expect(m.isAccomplished(solved)).toBe(true);
    expect(m.isAccomplished({ ...start, rainRateMmH: 0 })).toBe(false);
    expect(m.isAccomplished({ ...solved, rainRateMmH: 10 })).toBe(false);
    const ushuaia = { ...initialLookAnglesState('ushuaia-arsat1'), antennaKind: 'gregorian' as const, diameterM: 3.8 };
    expect(m.isAccomplished(ushuaia)).toBe(true);
  });

  it('límite polar: alejar la longitud a 79° S pierde el GEO', () => {
    const m = mission(LOOK_ANGLES_MISSIONS, 'u2-geo-polar-limit');
    const start = m.startState();
    expect(geoLookAngles(start.stationLatDeg, start.stationLonDeg, start.satLonDeg).elevationDeg).toBeGreaterThan(0);
    expect(m.isAccomplished({ ...start, stationLonDeg: -20 })).toBe(true);
    expect(m.isAccomplished({ ...start, stationLatDeg: -40, stationLonDeg: 60 })).toBe(true); // |ΔL| ≥ 90°
    expect(m.isAccomplished({ ...start, stationLatDeg: -60, stationLonDeg: -20 })).toBe(false);
  });

  it('tormenta ACM: solo TDMA ACM sin subir potencia ni quitar lluvia', () => {
    const m = mission(TELEPUERTO_MISSIONS, 'u2-tp602-acm-storm');
    const start = m.startState();
    expect(m.isAccomplished({ ...start, accessMode: 'tdma-acm' })).toBe(true);
    expect(m.isAccomplished({ ...start, accessMode: 'tdma-acm', rainFadeDb: 0 })).toBe(false);
    expect(m.isAccomplished({ ...start, hpaPowerDbw: 30, manualModcodId: 'bpsk-1-2' })).toBe(false);
  });

  it('back-off FDMA: OBO en [4, 9] dB con ≥ 6 portadoras', () => {
    const m = mission(TELEPUERTO_MISSIONS, 'u2-tp602-fdma-backoff');
    const start = m.startState();
    expect(m.isAccomplished({ ...start, outputBackoffDb: 6 })).toBe(true);
    expect(m.isAccomplished({ ...start, outputBackoffDb: 3 })).toBe(false);
    expect(m.isAccomplished({ ...start, outputBackoffDb: 10 })).toBe(false);
    expect(m.isAccomplished({ ...start, outputBackoffDb: 6, carrierCount: 4 })).toBe(false);
    expect(m.isAccomplished({ ...start, outputBackoffDb: 6, manualModcodId: 'bpsk-1-2' })).toBe(false);
  });

  it('DVB 2025: 6 Mbps, 8PSK 3/4, α = 0,20 ⇒ 3,2 MHz', () => {
    const m = mission(TELEPUERTO_MISSIONS, 'u2-dvb-bandwidth');
    const solved: TelepuertoLabState = { ...m.startState(), manualModcodId: '8psk-3-4', rollOff: 0.2 };
    expect(evaluateTelepuertoState(solved).carrier.bandwidthHz).toBeCloseTo(MISSION_DVB_BANDWIDTH_HZ, 3);
    expect(m.isAccomplished(solved)).toBe(true);
    expect(m.isAccomplished({ ...solved, rollOff: 0.35 })).toBe(false);
    expect(m.isAccomplished({ ...solved, accessMode: 'tdma-acm' })).toBe(false);
  });
});

describe('Figuras U2 curadas', () => {
  it('todas existen en courseAssets', () => {
    for (const id of [...LOOK_ANGLES_FIGURES, ...TELEPUERTO_FIGURES]) expect(findCourseAsset(id)).toBeDefined();
  });
});
