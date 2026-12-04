import { findCourseAsset } from '../courseAssets';
import type { Mission } from '../missions';
import { U1_MISSION_IDS } from '../unit1Scenarios';
import { U2_MISSION_IDS } from '../unit2Scenarios';
import {
  CELLULAR_FIGURES,
  CELLULAR_GENERATIONS,
  CELLULAR_MISSIONS,
  CELLULAR_PRESETS,
  CLUSTER_SIZES,
  DISTANCE_STEPS_M,
  GSM_NODES,
  HANDOVER_CLASSES,
  NEAR_FIELD_FIGURES,
  NEAR_FIELD_FREQUENCIES,
  NEAR_FIELD_MISSIONS,
  SHORT_RANGE_TECHS,
  TECH_SELECTION_CASES,
  U3_MISSION_IDS,
  evaluateCellularState,
  evaluateNearFieldState,
  initialCellularState,
  initialNearFieldState,
  isTechCaseSolved,
  nearestDistanceStepIndex,
  withHandoverThresholds,
  type CellularLabState,
  type NearFieldLabState,
} from '../unit3Scenarios';
import { isValidClusterSize } from '../../domain/physics';

function mission<T>(list: readonly Mission<T>[], id: string): Mission<T> {
  const m = list.find((x) => x.id === id);
  if (!m) throw new Error(`misión ${id} inexistente`);
  return m;
}

const clusterOf = (s: CellularLabState) => {
  const { capacity } = evaluateCellularState(s);
  if (capacity.kind !== 'cluster') throw new Error('se esperaba capacidad por clúster');
  return capacity;
};

describe('Lab U3-A — presets celulares', () => {
  it('los tamaños de clúster seleccionables cumplen N = i² + ij + j²', () => {
    expect(CLUSTER_SIZES.every(isValidClusterSize)).toBe(true);
  });

  it('AMPS: N = 7 omni ⇒ C/I ≈ 18,66 dB ≥ 18, 59 canales, D = 5·√21 km, macro celda', () => {
    const e = evaluateCellularState(initialCellularState('amps-1g'));
    const c = clusterOf(initialCellularState('amps-1g'));
    expect(c.ciDb).toBeCloseTo(18.66, 2);
    expect(c.meetsCiRequirement).toBe(true);
    expect(c.channelsPerCell).toBe(59);
    expect(c.interferers).toBe(6);
    expect(e.reuseDistanceKm).toBeCloseTo(5 * Math.sqrt(21), 9);
    expect(e.cellCategory).toBe('macro');
    expect(e.handoverDistanceM).toBeCloseTo(5000 * Math.sqrt(3), 6);
    expect(e.handover.diagnosis.verdict).toBe('optimo');
  });

  it('N = 3 omni falla (11,30 dB); 120° deja 2 interferentes y no alcanza (17,52 dB); 60° deja 1 y supera 18 dB', () => {
    const s = initialCellularState('alta-capacidad-n3');
    expect(clusterOf(s)).toMatchObject({ meetsCiRequirement: false, interferers: 6 });
    expect(clusterOf(s).ciDb).toBeCloseTo(11.3, 2);
    const s120 = clusterOf({ ...s, sectorization: '120deg' });
    expect(s120).toMatchObject({ interferers: 2, meetsCiRequirement: false });
    expect(s120.ciDb).toBeCloseTo(17.52, 2);
    const s60 = clusterOf({ ...s, sectorization: '60deg' });
    expect(s60).toMatchObject({ interferers: 1, meetsCiRequirement: true });
    expect(s60.channelsPerSector).toBe(Math.floor(s60.channelsPerCell / 6));
  });

  it('D-AMPS: N = 4 y 3 ranuras ⇒ 312 canales/celda (tabla del apunte); 13,8 dB queda a −0,2 dB del redondeo a 14 dB', () => {
    const c = clusterOf(initialCellularState('damps-gsm'));
    expect(c.channelsPerCell).toBe(312);
    expect(c.ciMarginDb).toBeCloseTo(-0.2, 1);
  });

  it('CDMA: G_p ≈ 31,15 dB y 1326 canales/celda; soft handover abre la zona de doble canal', () => {
    const e = evaluateCellularState(initialCellularState('cdma-is95'));
    expect(e.capacity.kind).toBe('cdma');
    if (e.capacity.kind !== 'cdma') return;
    expect(e.capacity.cdma.processingGainDb).toBeCloseTo(31.15, 2);
    expect(e.capacity.channelsPerCell).toBe(1326);
    expect(e.handover.dualChannelZone).not.toBeNull();
  });

  it('todos los presets citan el apunte U3 y evalúan sin errores', () => {
    for (const p of CELLULAR_PRESETS) {
      expect(p.sourceDoc).toMatch(/unidad 3\/Sistemas celulares conceptos basicos\.pdf/);
      expect(() => evaluateCellularState(initialCellularState(p.id))).not.toThrow();
    }
  });

  it('withHandoverThresholds mantiene HO > RX arrastrando el otro umbral y acota a los rangos', () => {
    const s = initialCellularState();
    expect(withHandoverThresholds(s, { umbralHoDbm: -98 })).toMatchObject({ umbralHoDbm: -98, umbralRxDbm: -99 });
    expect(withHandoverThresholds(s, { umbralRxDbm: -85 })).toMatchObject({ umbralRxDbm: -85, umbralHoDbm: -84 });
    expect(withHandoverThresholds(s, { umbralHoDbm: -200 }).umbralHoDbm).toBe(-109);
    expect(withHandoverThresholds(s, { umbralRxDbm: 0 }).umbralRxDbm).toBe(-80);
    expect(withHandoverThresholds(s, {})).toBe(s);
  });
});

describe('Arquitectura GSM y generaciones', () => {
  it('incluye MS, BSS (BTS/BSC), MSC y las 4 bases de datos con su rol', () => {
    expect(GSM_NODES.map((n) => n.id)).toEqual(['ms', 'bts', 'bsc', 'msc', 'hlr', 'vlr', 'eir', 'auc']);
    const role = (id: string) => GSM_NODES.find((n) => n.id === id)?.role ?? '';
    expect(role('hlr')).toMatch(/abonados locales/);
    expect(role('vlr')).toMatch(/visitantes/);
    expect(role('eir')).toMatch(/IMEI/);
    expect(role('auc')).toMatch(/identidad/);
    expect(GSM_NODES.find((n) => n.id === 'bsc')?.interfaceLabel).toMatch(/Abis/);
  });
  it('generaciones 1G → 5G con acceso múltiple', () => {
    expect(CELLULAR_GENERATIONS.map((g) => g.generation)).toEqual(['1G', '2G', '2,5G', '3G', '4G', '5G']);
    expect(CELLULAR_GENERATIONS.find((g) => g.generation === '4G')?.access).toMatch(/OFDMA.*SC-FDMA/);
    expect(CELLULAR_GENERATIONS.find((g) => g.generation === '3G')?.architecture).toMatch(/NodeB.*RNC/);
  });
  it('4 clases de handover del apunte', () => {
    expect(HANDOVER_CLASSES).toHaveLength(4);
  });
});

describe('Lab U3-B — campo cercano', () => {
  it('pasos de distancia crecientes de 1 cm a 100 m e índice más cercano', () => {
    expect(DISTANCE_STEPS_M[0]).toBe(0.01);
    expect(DISTANCE_STEPS_M.at(-1)).toBe(100);
    for (let i = 1; i < DISTANCE_STEPS_M.length; i += 1) expect(DISTANCE_STEPS_M[i]).toBeGreaterThan(DISTANCE_STEPS_M[i - 1] as number);
    expect(DISTANCE_STEPS_M[nearestDistanceStepIndex(0.1)]).toBe(0.1);
    expect(DISTANCE_STEPS_M[nearestDistanceStepIndex(1e6)]).toBe(100);
    expect(DISTANCE_STEPS_M[nearestDistanceStepIndex(0)]).toBe(0.01);
  });
  it('estado inicial: NFC a 0,10 m con lazo ⇒ campo cercano, Z < 377 Ω, inductivo viable', () => {
    const { wave } = evaluateNearFieldState(initialNearFieldState());
    expect(wave.region).toBe('near-field');
    expect(wave.waveImpedanceOhms).toBeLessThan(377);
    expect(wave.inductiveCouplingViable).toBe(true);
  });
  it('frecuencias típicas LF/HF/UHF/ISM', () => {
    expect(NEAR_FIELD_FREQUENCIES.map((f) => f.frequencyHz)).toEqual([125e3, 13.56e6, 915e6, 2.4e9]);
  });
  it('catálogo NFC / RFID / ZigBee / Bluetooth con datos clave', () => {
    expect(SHORT_RANGE_TECHS.map((t) => t.id)).toEqual(['nfc', 'rfid', 'zigbee', 'bluetooth']);
    const t = (id: string) => SHORT_RANGE_TECHS.find((x) => x.id === id);
    expect(t('nfc')?.frequency).toMatch(/13,56 MHz/);
    expect(t('zigbee')?.standard).toBe('IEEE 802.15.4');
    expect(t('bluetooth')?.keyFacts.join(' ')).toMatch(/1600 saltos\/s/);
    expect(t('rfid')?.keyFacts.join(' ')).toMatch(/5 pasos/);
  });
  it('3 casos con respuestas distintas y verificación por caso', () => {
    expect(TECH_SELECTION_CASES).toHaveLength(3);
    expect(new Set(TECH_SELECTION_CASES.map((c) => c.answer)).size).toBe(3);
    const s = { ...initialNearFieldState(), techAnswers: { 'caso-molinete': 'nfc', 'caso-deposito': 'bluetooth', 'caso-campo': null } } as NearFieldLabState;
    expect(isTechCaseSolved(s, 'caso-molinete')).toBe(true);
    expect(isTechCaseSolved(s, 'caso-deposito')).toBe(false);
  });
});

describe('Misiones U3', () => {
  it('6 misiones con IDs únicos y sin colisión con U1/U2', () => {
    expect(U3_MISSION_IDS).toEqual([
      'u3-cel-sector-rescue',
      'u3-cel-handover-opt',
      'u3-cel-cdma-soft',
      'u3-nf-nfc-inductive',
      'u3-nf-far-field',
      'u3-nf-tech-match',
    ]);
    const all = [...U1_MISSION_IDS, ...U2_MISSION_IDS, ...U3_MISSION_IDS];
    expect(new Set(all).size).toBe(all.length);
  });

  it('ningún escenario de partida viene resuelto', () => {
    for (const m of CELLULAR_MISSIONS) expect(m.isAccomplished(m.startState())).toBe(false);
    for (const m of NEAR_FIELD_MISSIONS) expect(m.isAccomplished(m.startState())).toBe(false);
  });

  it('rescate por sectorización: solo 60° alcanza con N = 3; subir n o cambiar N no vale', () => {
    const m = mission(CELLULAR_MISSIONS, 'u3-cel-sector-rescue');
    const start = m.startState();
    expect(m.isAccomplished({ ...start, sectorization: '120deg' })).toBe(false);
    expect(m.isAccomplished({ ...start, sectorization: '60deg' })).toBe(true);
    expect(m.isAccomplished({ ...start, pathLossExponent: 5, sectorization: '120deg' })).toBe(false);
    expect(m.isAccomplished({ ...start, clusterSizeN: 7, sectorization: '60deg' })).toBe(false);
    expect(m.isAccomplished({ ...start, requiredCiDb: 10, sectorization: '120deg' })).toBe(false);
  });

  it('handover: Δ = 1 riesgo, Δ = 6 óptimo, Δ = 15 ping-pong', () => {
    const m = mission(CELLULAR_MISSIONS, 'u3-cel-handover-opt');
    const start = m.startState();
    expect(m.isAccomplished(withHandoverThresholds(start, { umbralHoDbm: -89 }))).toBe(true);
    expect(m.isAccomplished(withHandoverThresholds(start, { umbralHoDbm: -80 }))).toBe(false);
  });

  it('CDMA: hace falta B_ss = 12,5 MHz y soft; bajar E_b/I_0 o B_d no vale', () => {
    const m = mission(CELLULAR_MISSIONS, 'u3-cel-cdma-soft');
    const start = m.startState();
    expect(m.isAccomplished({ ...start, spreadBandwidthMHz: 12.5 })).toBe(false);
    expect(m.isAccomplished({ ...start, spreadBandwidthMHz: 12.5, handoverMode: 'soft' })).toBe(true);
    expect(m.isAccomplished({ ...start, handoverMode: 'soft', ebIoDb: 1 })).toBe(false);
    expect(m.isAccomplished({ ...start, spreadBandwidthMHz: 12.5, handoverMode: 'soft', accessId: 'fdma' })).toBe(false);
  });

  it('NFC inductiva: lazo, 13,56 MHz y r ≤ 0,20 m', () => {
    const m = mission(NEAR_FIELD_MISSIONS, 'u3-nf-nfc-inductive');
    const start = m.startState();
    expect(m.isAccomplished({ ...start, sourceType: 'magnetic-loop', distanceM: 0.1 })).toBe(true);
    expect(m.isAccomplished({ ...start, sourceType: 'magnetic-loop', distanceM: 0.3 })).toBe(false);
    expect(m.isAccomplished({ ...start, distanceM: 0.1 })).toBe(false);
    expect(m.isAccomplished({ ...start, sourceType: 'magnetic-loop', distanceM: 0.1, frequencyId: 'lf-125k' })).toBe(false);
  });

  it('campo lejano: transición o kr = 2–6 no alcanza la tolerancia de ±5 Ω; a 1 m en UHF sí', () => {
    const m = mission(NEAR_FIELD_MISSIONS, 'u3-nf-far-field');
    const start = m.startState();
    expect(m.isAccomplished({ ...start, distanceM: 0.15 })).toBe(false); // kr ≈ 2,9: lejano pero Z ≈ 356 Ω
    expect(m.isAccomplished({ ...start, distanceM: 1 })).toBe(true);
    expect(m.isAccomplished({ ...start, frequencyId: 'ism-2g4', distanceM: 0.5 })).toBe(true);
    expect(m.isAccomplished({ ...start, frequencyId: 'hf-13m56', distanceM: 100 })).toBe(false);
  });

  it('selección tecnológica: requiere los 3 casos correctos', () => {
    const m = mission(NEAR_FIELD_MISSIONS, 'u3-nf-tech-match');
    const solved = Object.fromEntries(TECH_SELECTION_CASES.map((c) => [c.id, c.answer])) as NearFieldLabState['techAnswers'];
    expect(m.isAccomplished({ ...m.startState(), techAnswers: solved })).toBe(true);
    expect(m.isAccomplished({ ...m.startState(), techAnswers: { ...solved, 'caso-campo': 'bluetooth' } })).toBe(false);
  });

  it('las figuras de los labs existen en el catálogo de assets', () => {
    for (const id of [...CELLULAR_FIGURES, ...NEAR_FIELD_FIGURES]) expect(findCourseAsset(id)).toBeDefined();
  });
});

describe('Mapa hexagonal por técnica de reuso', () => {
  it('FDMA/TDMA dibujan el clúster elegido y CDMA reuso 1', () => {
    expect(evaluateCellularState(initialCellularState('amps-1g')).sceneReuseN).toBe(7);
    expect(evaluateCellularState(initialCellularState('cdma-is95')).sceneReuseN).toBe(1);
  });
});
