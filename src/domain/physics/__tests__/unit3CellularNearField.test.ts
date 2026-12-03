import {
  FREE_SPACE_IMPEDANCE_OHMS,
  INTERFERERS_BY_SECTORIZATION,
  PhysicsDomainError,
  cdmaCellCapacity,
  cdmaProcessingGainDb,
  cellSizeCategory,
  coChannelReuseDistanceKm,
  handoverProfileSimulation,
  nearFieldWaveBehavior,
  cellularSignalToInterferenceDb,
  channelsPerCell,
  coChannelReuseFactorQ,
  handoverMarginDiagnosis,
  isValidClusterSize,
  nearFieldBoundaryMeters,
  type HandoverMode,
  type NearFieldSourceType,
  type Sectorization,
} from '../index';

describe('isValidClusterSize', () => {
  it('acepta N = i² + ij + j²', () => {
    for (const n of [1, 3, 4, 7, 9, 12, 13, 16, 19, 21, 25, 27, 28]) {
      expect(isValidClusterSize(n)).toBe(true);
    }
  });
  it('rechaza valores que no cumplen la fórmula', () => {
    for (const n of [0, 2, 5, 6, 8, 10, 11, 14, 15, 17, 18, 20, -7, 7.5, Number.NaN]) {
      expect(isValidClusterSize(n)).toBe(false);
    }
  });
  it('es eficiente con N grandes (O(√N)) y rechaza no seguros', () => {
    expect(isValidClusterSize(3 * 1_000_000 ** 2)).toBe(true); // i = j = 10⁶
    expect(isValidClusterSize(2 ** 60)).toBe(false);
  });
});

describe('coChannelReuseFactorQ', () => {
  it('Q = √(3N)', () => {
    expect(coChannelReuseFactorQ(4)).toBeCloseTo(Math.sqrt(12), 12);
    expect(coChannelReuseFactorQ(3)).toBe(3);
  });
  it('rechaza N inválido', () => {
    expect(() => coChannelReuseFactorQ(5)).toThrow(PhysicsDomainError);
  });
});

describe('cellularSignalToInterferenceDb', () => {
  it('sectorizar mejora C/I: omni < 120° < 60°', () => {
    const order: Sectorization[] = ['omni', '120deg', '60deg'];
    const values = order.map((s) => cellularSignalToInterferenceDb(7, s));
    expect(values[0]).toBeLessThan(values[1] as number);
    expect(values[1]).toBeLessThan(values[2] as number);
  });
  it('60°: un interferente a D + 0,7R → 40·log(Q + 0,7)', () => {
    expect(cellularSignalToInterferenceDb(7, '60deg')).toBeCloseTo(40 * Math.log10(Math.sqrt(21) + 0.7), 10);
  });
  it('cantidad de interferentes de primer anillo', () => {
    expect(INTERFERERS_BY_SECTORIZATION).toEqual({ omni: 6, '120deg': 2, '60deg': 1 });
  });
  it('N = 7 (AMPS) cumple el mínimo FDMA de 18 dB; N = 4 da 13,80 dB (el apunte lo redondea a 14 dB para D-AMPS)', () => {
    expect(cellularSignalToInterferenceDb(7)).toBeGreaterThanOrEqual(18);
    expect(cellularSignalToInterferenceDb(4)).toBeCloseTo(13.8, 2);
  });
  it('exponente n = 2 (espacio libre) empeora C/I', () => {
    expect(cellularSignalToInterferenceDb(7, 'omni', 2)).toBeLessThan(cellularSignalToInterferenceDb(7, 'omni', 4));
  });
  it('rechaza sectorización desconocida y n <= 0', () => {
    expect(() => cellularSignalToInterferenceDb(7, 'cuadrado' as Sectorization)).toThrow(PhysicsDomainError);
    expect(() => cellularSignalToInterferenceDb(7, 'omni', 0)).toThrow(PhysicsDomainError);
  });
});

describe('channelsPerCell', () => {
  it('AMPS: 12,5 MHz / 30 kHz / N = 7 → 59 canales enteros (el apunte redondea a ~60)', () => {
    expect(channelsPerCell(12_500, 30, 7)).toBe(59);
  });
  it('rechaza B_c > B_t y N inválido', () => {
    expect(() => channelsPerCell(10, 30, 7)).toThrow(PhysicsDomainError);
    expect(() => channelsPerCell(12_500, 30, 6)).toThrow(PhysicsDomainError);
  });
});

describe('cdmaProcessingGainDb', () => {
  it('IS-95: 1,2288 Mcps / 9,6 kbps ≈ 21,07 dB', () => {
    expect(cdmaProcessingGainDb(1.2288e6, 9600)).toBeCloseTo(21.07, 2);
  });
  it('rechaza W < R', () => {
    expect(() => cdmaProcessingGainDb(1000, 9600)).toThrow(PhysicsDomainError);
  });
});

describe('handoverMarginDiagnosis', () => {
  it.each([
    [-98, -100, 'riesgo-de-corte'],
    [-95, -100, 'optimo'],
    [-90, -100, 'optimo'],
    [-80, -100, 'ping-pong'],
  ] as const)('HO %s dBm / RX %s dBm → %s', (ho, rx, verdict) => {
    const d = handoverMarginDiagnosis(ho, rx);
    expect(d.verdict).toBe(verdict);
    expect(d.deltaDb).toBe(ho - rx);
    expect(d.explanation.length).toBeGreaterThan(20);
  });
  it('rechaza Δ <= 0 (el HO debe iniciarse antes de perder la señal)', () => {
    expect(() => handoverMarginDiagnosis(-100, -100)).toThrow(PhysicsDomainError);
    expect(() => handoverMarginDiagnosis(-105, -100)).toThrow(PhysicsDomainError);
  });
});

describe('nearFieldBoundaryMeters', () => {
  it('NFC 13,56 MHz → λ/2π ≈ 3,52 m', () => {
    expect(nearFieldBoundaryMeters(13.56e6)).toBeCloseTo(3.521, 3);
  });
  it('rechaza f <= 0', () => {
    expect(() => nearFieldBoundaryMeters(0)).toThrow(PhysicsDomainError);
  });
});

describe('cellularSignalToInterferenceDb — robustez de la clave de sectorización', () => {
  it('rechaza claves heredadas del prototipo', () => {
    expect(() => cellularSignalToInterferenceDb(7, 'toString' as Sectorization)).toThrow(PhysicsDomainError);
  });
  it('N = 3: omni 10·log(3⁴/6) = 11,30 dB, 120° 17,52 dB (no alcanza 18 dB) y 60° 22,73 dB', () => {
    expect(cellularSignalToInterferenceDb(3, 'omni')).toBeCloseTo(11.3, 2);
    expect(cellularSignalToInterferenceDb(3, '120deg')).toBeCloseTo(17.52, 2);
    expect(cellularSignalToInterferenceDb(3, '60deg')).toBeCloseTo(22.73, 2);
  });
});

describe('coChannelReuseDistanceKm', () => {
  it('D = R·√(3N)', () => {
    expect(coChannelReuseDistanceKm(5, 7)).toBeCloseTo(5 * Math.sqrt(21), 12);
    expect(coChannelReuseDistanceKm(2, 3)).toBeCloseTo(6, 12);
    expect(coChannelReuseDistanceKm(1, 4) / 1).toBeCloseTo(coChannelReuseFactorQ(4), 12);
  });
  it('rechaza R <= 0, no finito y N inválido', () => {
    expect(() => coChannelReuseDistanceKm(0, 7)).toThrow(/cellRadiusKm debe ser > 0 km/);
    expect(() => coChannelReuseDistanceKm(Number.NaN, 7)).toThrow(PhysicsDomainError);
    expect(() => coChannelReuseDistanceKm(5, 6)).toThrow(/clusterSizeN/);
  });
});

describe('cellSizeCategory (apunte U3 pág. 5)', () => {
  it.each([
    [0.1, 'pico'],
    [0.249, 'pico'],
    [0.25, 'micro'],
    [0.5, 'mini'],
    [1.49, 'mini'],
    [1.5, 'macro'],
    [5, 'macro'],
    [20, 'macro'],
  ] as const)('R = %s km → %s', (r, cat) => {
    expect(cellSizeCategory(r)).toBe(cat);
  });
  it('rechaza R <= 0 y R > 20 km', () => {
    expect(() => cellSizeCategory(0)).toThrow(PhysicsDomainError);
    expect(() => cellSizeCategory(25)).toThrow(/<= 20 km/);
  });
});

describe('cdmaCellCapacity (apunte U3 págs. 13–15)', () => {
  const base = { totalBandwidthHz: 12.5e6, dataRateBps: 9600, requiredEbIoDb: 7 };
  it('12,5 MHz / 9600 bps / 7 dB → G_p ≈ 31,15 dB, M = 260, m = 1326 (> 1200; el apunte informa ≈ 1310)', () => {
    const r = cdmaCellCapacity(base);
    expect(r.processingGainLinear).toBeCloseTo(1302.083, 3);
    expect(r.processingGainDb).toBeCloseTo(31.15, 2);
    expect(r.requiredCiLinear).toBeCloseTo(10 ** 0.7 / (1.5 * (12.5e6 / 9600)), 12);
    expect(r.baseUsersM).toBe(260);
    expect(r.effectiveChannelsPerCell).toBe(1326);
    expect(r.effectiveChannelsPerCell).toBeGreaterThan(1200);
  });
  it('sin actividad de voz ni sectorización m = M; más E_b/I_0 requerida reduce la capacidad', () => {
    const plain = cdmaCellCapacity({ ...base, voiceActivityGain: 1, sectorizationGain: 1 });
    expect(plain.effectiveChannelsPerCell).toBe(plain.baseUsersM);
    expect(cdmaCellCapacity({ ...base, requiredEbIoDb: 10 }).baseUsersM).toBeLessThan(260);
  });
  it('el factor 1,5 se cancela en M: M = ⌊G_p/(E_b/I_0)⌋ + 1', () => {
    const r = cdmaCellCapacity({ ...base, otherCellInterferenceFactor: 3 });
    expect(r.baseUsersM).toBe(Math.floor(1302.083 / 10 ** 0.7) + 1);
  });
  it('IS-95 con una portadora de 1,25 MHz cae a G_p ≈ 21,15 dB y ~130 canales', () => {
    const r = cdmaCellCapacity({ ...base, totalBandwidthHz: 1.25e6 });
    expect(r.processingGainDb).toBeCloseTo(21.15, 2);
    expect(r.effectiveChannelsPerCell).toBeLessThan(1000);
  });
  it.each([
    [{ ...base, dataRateBps: 0 }, /dataRateBps/],
    [{ ...base, totalBandwidthHz: 4800 }, /totalBandwidthHz debe ser >= dataRateBps/],
    [{ ...base, requiredEbIoDb: 0 }, /requiredEbIoDb/],
    [{ ...base, requiredEbIoDb: Number.POSITIVE_INFINITY }, /requiredEbIoDb/],
    [{ ...base, voiceActivityGain: 0.5 }, /voiceActivityGain debe ser >= 1/],
    [{ ...base, sectorizationGain: 0.9 }, /sectorizationGain debe ser >= 1/],
    [{ ...base, otherCellInterferenceFactor: 0 }, /otherCellInterferenceFactor/],
  ])('valida el dominio %#', (input, msg) => {
    expect(() => cdmaCellCapacity(input)).toThrow(msg);
  });
});

describe('handoverProfileSimulation', () => {
  const base = { distanceM: 2000, umbralHoDbm: -88, umbralRxDbm: -95, handoverMode: 'hard' as const };
  it('perfil simétrico de 41 muestras: BS1 −55 → −110 dBm, BS2 al revés, cruce en D/2 ≈ −87,2 dBm', () => {
    const r = handoverProfileSimulation(base);
    expect(r.profile).toHaveLength(41);
    const first = r.profile[0];
    const last = r.profile[40];
    const mid = r.profile[20];
    expect(first).toMatchObject({ positionM: 0, rssiBs1Dbm: -55, rssiBs2Dbm: -110 });
    expect(last?.positionM).toBe(2000);
    expect(last?.rssiBs1Dbm).toBeCloseTo(-110, 10);
    expect(last?.rssiBs2Dbm).toBeCloseTo(-55, 10);
    expect(mid?.rssiBs1Dbm).toBeCloseTo(mid?.rssiBs2Dbm ?? 0, 10);
    expect(mid?.rssiBs1Dbm).toBeCloseTo(-55 - 55 * Math.log2(1.5), 10);
    for (let k = 1; k < r.profile.length; k += 1) {
      expect(r.profile[k]?.rssiBs1Dbm).toBeLessThan(r.profile[k - 1]?.rssiBs1Dbm ?? 0);
      expect(r.profile[k]?.rssiBs2Dbm).toBeGreaterThan(r.profile[k - 1]?.rssiBs2Dbm ?? 0);
    }
  });
  it('el disparo de HO ocurre donde BS1 cruza el umbral, antes de perder RX, y con BS2 más fuerte', () => {
    const r = handoverProfileSimulation(base);
    expect(r.diagnosis.verdict).toBe('optimo');
    const trigger = r.handoverTriggerPositionM as number;
    const loss = r.rxLossPositionM as number;
    expect(trigger).toBeGreaterThan(0);
    expect(trigger).toBeLessThan(loss);
    const bs1 = -55 - 55 * Math.log2(1 + trigger / 2000);
    const bs2 = -55 - 55 * Math.log2(1 + (2000 - trigger) / 2000);
    expect(bs1).toBeCloseTo(-88, 9);
    expect(bs2).toBeGreaterThan(bs1);
    expect(r.callDropRisk).toBe(false);
    expect(r.dualChannelZone).toBeNull();
  });
  it('hard con Δ = 1 dB → riesgo de corte; soft nunca corta y abre la zona de doble canal', () => {
    const risky = { ...base, umbralHoDbm: -94 };
    const hard = handoverProfileSimulation(risky);
    expect(hard.diagnosis.verdict).toBe('riesgo-de-corte');
    expect(hard.callDropRisk).toBe(true);
    const soft = handoverProfileSimulation({ ...risky, handoverMode: 'soft' });
    expect(soft.callDropRisk).toBe(false);
    expect(soft.dualChannelZone).toEqual({ startM: soft.handoverTriggerPositionM, endM: soft.rxLossPositionM });
    expect((soft.dualChannelZone?.endM ?? 0) - (soft.dualChannelZone?.startM ?? 0)).toBeGreaterThan(0);
  });
  it('Δ = 15 dB → ping-pong; umbrales bajo el piso del perfil no disparan', () => {
    expect(handoverProfileSimulation({ ...base, umbralHoDbm: -80 }).diagnosis.verdict).toBe('ping-pong');
    const never = handoverProfileSimulation({ ...base, umbralHoDbm: -112, umbralRxDbm: -115, handoverMode: 'soft' });
    expect(never.handoverTriggerPositionM).toBeNull();
    expect(never.rxLossPositionM).toBeNull();
    expect(never.dualChannelZone).toBeNull();
    const rxOutside = handoverProfileSimulation({ ...base, umbralHoDbm: -100, umbralRxDbm: -115, handoverMode: 'soft' });
    expect(rxOutside.dualChannelZone?.endM).toBe(2000);
  });
  it('respeta samples y valida el dominio', () => {
    expect(handoverProfileSimulation({ ...base, samples: 11 }).profile).toHaveLength(11);
    expect(() => handoverProfileSimulation({ ...base, distanceM: 0 })).toThrow(/distanceM debe ser > 0 m/);
    expect(() => handoverProfileSimulation({ ...base, umbralHoDbm: -95 })).toThrow(/umbralHoDbm debe ser mayor/);
    expect(() => handoverProfileSimulation({ ...base, handoverMode: 'medio' as HandoverMode })).toThrow(/handoverMode/);
    for (const samples of [10, 12.5, Number.NaN, 5000]) {
      expect(() => handoverProfileSimulation({ ...base, samples })).toThrow(/samples/);
    }
  });
});

describe('nearFieldWaveBehavior', () => {
  it('13,56 MHz: λ ≈ 22,12 m, r₀ ≈ 3,52 m; a 0,10 m el lazo está en campo cercano con Z ≪ 377 Ω', () => {
    const r = nearFieldWaveBehavior({ frequencyHz: 13.56e6, distanceMeters: 0.1, sourceType: 'magnetic-loop' });
    expect(r.wavelengthM).toBeCloseTo(22.124, 3);
    expect(r.boundaryMeters).toBeCloseTo(3.521, 3);
    expect(r.kr).toBeCloseTo(0.1 / 3.5211, 3);
    expect(r.region).toBe('near-field');
    expect(r.waveImpedanceOhms).toBeLessThan(FREE_SPACE_IMPEDANCE_OHMS);
    expect(r.waveImpedanceOhms).toBeCloseTo((377 * r.kr) / Math.sqrt(1 + r.kr ** 2), 10);
    expect(r).toMatchObject({ electricDecayLaw: '1/r³', magneticDecayLaw: '1/r²', inductiveCouplingViable: true });
  });
  it('el dipolo eléctrico en campo cercano tiene Z > 377 Ω y no sirve para acoplamiento inductivo', () => {
    const r = nearFieldWaveBehavior({ frequencyHz: 13.56e6, distanceMeters: 0.1, sourceType: 'electric-dipole' });
    expect(r.waveImpedanceOhms).toBeGreaterThan(377);
    expect(r.inductiveCouplingViable).toBe(false);
  });
  it('ambas impedancias convergen a 377 Ω en campo lejano y son recíprocas: Z_lazo·Z_dipolo = Z₀²', () => {
    for (const d of [10, 30, 100]) {
      const loop = nearFieldWaveBehavior({ frequencyHz: 915e6, distanceMeters: d, sourceType: 'magnetic-loop' });
      const dip = nearFieldWaveBehavior({ frequencyHz: 915e6, distanceMeters: d, sourceType: 'electric-dipole' });
      expect(loop.region).toBe('far-field');
      expect(Math.abs(loop.waveImpedanceOhms - 377)).toBeLessThan(0.1);
      expect(Math.abs(dip.waveImpedanceOhms - 377)).toBeLessThan(0.1);
      expect(loop.waveImpedanceOhms * dip.waveImpedanceOhms).toBeCloseTo(377 ** 2, 6);
      expect(loop).toMatchObject({ electricDecayLaw: '1/r', magneticDecayLaw: '1/r', inductiveCouplingViable: false });
    }
  });
  it('límites de región: kr < 0,5 cercano, [0,5; 2] transición, > 2 lejano', () => {
    const f = 13.56e6;
    const r0 = nearFieldBoundaryMeters(f);
    const at = (kr: number) => nearFieldWaveBehavior({ frequencyHz: f, distanceMeters: kr * r0, sourceType: 'magnetic-loop' });
    expect(at(0.49).region).toBe('near-field');
    expect(at(0.5).region).toBe('transition');
    expect(at(1).waveImpedanceOhms).toBeCloseTo(377 / Math.SQRT2, 9);
    expect(at(2).region).toBe('transition');
    expect(at(2).electricDecayLaw).toBe('1/r²');
    expect(at(2.01).region).toBe('far-field');
    expect(at(1.5).inductiveCouplingViable).toBe(true);
  });
  it('valida el dominio', () => {
    expect(() => nearFieldWaveBehavior({ frequencyHz: 0, distanceMeters: 1, sourceType: 'magnetic-loop' })).toThrow(/frequencyHz/);
    expect(() => nearFieldWaveBehavior({ frequencyHz: 1e6, distanceMeters: -1, sourceType: 'magnetic-loop' })).toThrow(/distanceMeters debe ser > 0 m/);
    expect(() => nearFieldWaveBehavior({ frequencyHz: 1e6, distanceMeters: 1, sourceType: 'monopolo' as NearFieldSourceType })).toThrow(/sourceType/);
    expect(() => nearFieldWaveBehavior({ frequencyHz: 1e6, distanceMeters: 1, sourceType: 'constructor' as NearFieldSourceType })).toThrow(/sourceType/);
  });
});
