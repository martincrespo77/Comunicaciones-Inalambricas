import {
  INTERFERERS_BY_SECTORIZATION,
  PhysicsDomainError,
  cdmaProcessingGainDb,
  cellularSignalToInterferenceDb,
  channelsPerCell,
  coChannelReuseFactorQ,
  handoverMarginDiagnosis,
  isValidClusterSize,
  nearFieldBoundaryMeters,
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
