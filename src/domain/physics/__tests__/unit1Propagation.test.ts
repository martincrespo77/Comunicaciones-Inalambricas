import {
  PhysicsDomainError,
  classifyAtmosphereByDeltaN,
  earthBulgeMeters,
  equipmentUnavailability,
  fresnelRadiusMeters,
  freeSpacePathLossDb,
  ionosphericMufAndFot,
  linkBudgetDbm,
  passiveReflectorGainDb,
  radioHorizonKm,
  uitClearanceEvaluation,
  vigantsVerticalDiversityMeters,
  wavelengthMeters,
} from '../index';

describe('wavelengthMeters', () => {
  it('λ = c/f', () => {
    expect(wavelengthMeters(3e8)).toBe(1);
    expect(wavelengthMeters(13.56e6)).toBeCloseTo(22.124, 3);
  });
  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY])('rechaza f = %s', (f) => {
    expect(() => wavelengthMeters(f)).toThrow(PhysicsDomainError);
  });
  it('el mensaje nombra el parámetro y la unidad', () => {
    expect(() => wavelengthMeters(-5)).toThrow(/frequencyHz debe ser > 0 Hz \(recibido: -5\)/);
  });
});

describe('radioHorizonKm', () => {
  it('4,12·(√hₑ + √hᵣ)', () => {
    expect(radioHorizonKm(100, 25)).toBeCloseTo(4.12 * 15, 10);
    expect(radioHorizonKm(0, 16)).toBeCloseTo(16.48, 10);
  });
  it('rechaza alturas negativas', () => {
    expect(() => radioHorizonKm(-1, 10)).toThrow(PhysicsDomainError);
  });
});

describe('ionosphericMufAndFot', () => {
  it('ley de la secante y FOT = 0,85·MUF', () => {
    const r = ionosphericMufAndFot(7, 60);
    expect(r.mufMHz).toBeCloseTo(14, 10);
    expect(r.fotMHz).toBeCloseTo(11.9, 10);
  });
  it('incidencia vertical: MUF = f_c', () => {
    expect(ionosphericMufAndFot(5, 0).mufMHz).toBeCloseTo(5, 10);
  });
  it.each([90, -1, 120])('rechaza θ = %s°', (deg) => {
    expect(() => ionosphericMufAndFot(5, deg)).toThrow(PhysicsDomainError);
  });
  it('rechaza f_c <= 0', () => {
    expect(() => ionosphericMufAndFot(0, 30)).toThrow(PhysicsDomainError);
  });
});

describe('freeSpacePathLossDb', () => {
  it('duplicar la distancia suma 6,02 dB', () => {
    expect(freeSpacePathLossDb(50, 2.5) - freeSpacePathLossDb(25, 2.5)).toBeCloseTo(6.0206, 4);
  });
  it('1 km a 1 GHz = 92,45 dB', () => {
    expect(freeSpacePathLossDb(1, 1)).toBeCloseTo(92.45, 10);
  });
  it.each([
    [0, 1],
    [1, 0],
    [-3, 2],
  ])('rechaza d = %s km, f = %s GHz', (d, f) => {
    expect(() => freeSpacePathLossDb(d, f)).toThrow(PhysicsDomainError);
  });
});

describe('linkBudgetDbm', () => {
  it('resta todas las pérdidas adicionales', () => {
    const base = linkBudgetDbm({ txPowerDbm: 30, txGainDbi: 30, rxGainDbi: 30, distanceKm: 40, frequencyGHz: 7, sensitivityDbm: -80 });
    const withLosses = linkBudgetDbm({
      txPowerDbm: 30, txGainDbi: 30, rxGainDbi: 30, distanceKm: 40, frequencyGHz: 7, sensitivityDbm: -80,
      connectorLossDb: 1, transmissionLineLossDb: 2, rainLossDb: 3, gasLossDb: 0.5, diffractionLossDb: 4,
    });
    expect(base.prDbm - withLosses.prDbm).toBeCloseTo(10.5, 10);
    expect(withLosses.totalLossesDb - withLosses.aoDb).toBeCloseTo(10.5, 10);
    expect(base.isFeasible).toBe(true);
  });
  it('margen 0 dB se considera factible (límite)', () => {
    const r = linkBudgetDbm({ txPowerDbm: 0, txGainDbi: 0, rxGainDbi: 0, distanceKm: 1, frequencyGHz: 1, sensitivityDbm: -92.45 });
    expect(r.marginDb).toBeCloseTo(0, 10);
    expect(r.isFeasible).toBe(true);
  });
  it('rechaza pérdidas negativas (serían ganancias encubiertas)', () => {
    expect(() =>
      linkBudgetDbm({ txPowerDbm: 20, txGainDbi: 10, rxGainDbi: 6, distanceKm: 25, frequencyGHz: 2.5, sensitivityDbm: -70, rainLossDb: -3 }),
    ).toThrow(/rainLossDb/);
  });
  it('rechaza valores no finitos', () => {
    expect(() =>
      linkBudgetDbm({ txPowerDbm: Number.NaN, txGainDbi: 10, rxGainDbi: 6, distanceKm: 25, frequencyGHz: 2.5, sensitivityDbm: -70 }),
    ).toThrow(PhysicsDomainError);
  });
});

describe('fresnelRadiusMeters', () => {
  it('Rₙ crece con √n', () => {
    const r1 = fresnelRadiusMeters(1, 0.04, 25_000, 25_000);
    expect(fresnelRadiusMeters(4, 0.04, 25_000, 25_000)).toBeCloseTo(2 * r1, 10);
  });
  it('es simétrico en d₁, d₂ y máximo en el centro', () => {
    expect(fresnelRadiusMeters(1, 0.04, 10_000, 40_000)).toBeCloseTo(fresnelRadiusMeters(1, 0.04, 40_000, 10_000), 10);
    expect(fresnelRadiusMeters(1, 0.04, 10_000, 40_000)).toBeLessThan(fresnelRadiusMeters(1, 0.04, 25_000, 25_000));
  });
  it.each([0, 1.5, -1])('rechaza n = %s', (n) => {
    expect(() => fresnelRadiusMeters(n, 0.04, 1000, 1000)).toThrow(PhysicsDomainError);
  });
  it('rechaza distancias nulas', () => {
    expect(() => fresnelRadiusMeters(1, 0.04, 0, 1000)).toThrow(PhysicsDomainError);
  });
});

describe('classifyAtmosphereByDeltaN', () => {
  it.each([
    [10, 'subestandar'],
    [0, 'estandar'],
    [-40, 'estandar'],
    [-79, 'estandar'],
    [-80, 'superestandar'],
    [-157, 'superestandar'],
    [-158, 'ducting'],
    [-300, 'ducting'],
  ] as const)('ΔN = %s N/km → %s', (dn, category) => {
    expect(classifyAtmosphereByDeltaN(dn).category).toBe(category);
  });
  it('K = 157/(157 + ΔN): ΔN = −39,25 → K = 4/3; subestándar → K < 1', () => {
    expect(classifyAtmosphereByDeltaN(-39.25).kFactor).toBeCloseTo(4 / 3, 10);
    expect(classifyAtmosphereByDeltaN(20).kFactor).toBeLessThan(1);
  });
  it('ducting no tiene K finito positivo', () => {
    expect(classifyAtmosphereByDeltaN(-157.5).kFactor).toBeNull();
  });
  it('rechaza NaN', () => {
    expect(() => classifyAtmosphereByDeltaN(Number.NaN)).toThrow(PhysicsDomainError);
  });
});

describe('earthBulgeMeters', () => {
  it('Z es inversamente proporcional a K', () => {
    expect(earthBulgeMeters(25, 25, 2 / 3)).toBeCloseTo(2 * earthBulgeMeters(25, 25, 4 / 3), 10);
  });
  it('usa a₀ = 6370 km por defecto y acepta otro radio', () => {
    expect(earthBulgeMeters(10, 10, 1)).toBeCloseTo((100 / (2 * 6370)) * 1000, 10);
    expect(earthBulgeMeters(10, 10, 1, 6378)).toBeCloseTo((100 / (2 * 6378)) * 1000, 10);
  });
  it('es 0 en los extremos del trayecto', () => {
    expect(earthBulgeMeters(0, 50, 4 / 3)).toBe(0);
  });
  it.each([0, -1])('rechaza K = %s', (k) => {
    expect(() => earthBulgeMeters(10, 10, k)).toThrow(PhysicsDomainError);
  });
});

describe('uitClearanceEvaluation', () => {
  it('con torres suficientemente altas el enlace despeja', () => {
    const r = uitClearanceEvaluation({ d1Km: 25, d2Km: 25, frequencyGHz: 7.5, obstacleHeightM: 120, towerAHeightM: 200, towerBHeightM: 200 });
    expect(r.isClear).toBe(true);
  });
  it('las alturas requeridas reproducen exactamente h_haz', () => {
    const r = uitClearanceEvaluation({ d1Km: 10, d2Km: 30, frequencyGHz: 6, obstacleHeightM: 50, towerAHeightM: 30, towerBHeightM: 40 });
    const beamWithNewA = r.requiredTowerAHeightM + ((40 - r.requiredTowerAHeightM) * 10) / 40;
    expect(beamWithNewA).toBeCloseTo(r.requiredBeamHeightM, 8);
  });
  it('en trayectos cortos y frecuencia baja gobierna K = 4/3 con 100 % R₁', () => {
    const r = uitClearanceEvaluation({ d1Km: 2, d2Km: 2, frequencyGHz: 1, obstacleHeightM: 0, towerAHeightM: 10, towerBHeightM: 10 });
    expect(r.governingCriterion).toBe('K=4/3 con 100% R1');
  });
  it('rechaza frecuencia nula', () => {
    expect(() => uitClearanceEvaluation({ d1Km: 2, d2Km: 2, frequencyGHz: 0, obstacleHeightM: 0, towerAHeightM: 10, towerBHeightM: 10 })).toThrow(
      PhysicsDomainError,
    );
  });
});

describe('vigantsVerticalDiversityMeters', () => {
  it('Δh = λ·d/(4·h₁)', () => {
    expect(vigantsVerticalDiversityMeters(0.05, 40_000, 50)).toBeCloseTo(10, 10);
  });
  it('rechaza h₁ = 0', () => {
    expect(() => vigantsVerticalDiversityMeters(0.04, 50_000, 0)).toThrow(PhysicsDomainError);
  });
});

describe('passiveReflectorGainDb', () => {
  it('42,8 + 40·log f + 20·log(a·cos ψ)', () => {
    expect(passiveReflectorGainDb(1, 1, 0)).toBeCloseTo(42.8, 10);
    expect(passiveReflectorGainDb(10, 10, 60)).toBeCloseTo(42.8 + 40 + 20 * Math.log10(5), 8);
  });
  it('rechaza ψ = 90° (área efectiva nula) y área <= 0', () => {
    expect(() => passiveReflectorGainDb(7, 10, 90)).toThrow(PhysicsDomainError);
    expect(() => passiveReflectorGainDb(7, 0, 30)).toThrow(PhysicsDomainError);
  });
});

describe('equipmentUnavailability', () => {
  it('U = MTTR/(MTBF + MTTR) y minutos fuera por año', () => {
    const r = equipmentUnavailability(4, 99_996);
    expect(r.unavailability).toBeCloseTo(4e-5, 12);
    expect(r.availability).toBeCloseTo(1 - 4e-5, 12);
    expect(r.minutesOutPerYear).toBeCloseTo(4e-5 * 525_600, 8);
  });
  it('rechaza MTBF <= 0 y MTTR < 0', () => {
    expect(() => equipmentUnavailability(1, 0)).toThrow(PhysicsDomainError);
    expect(() => equipmentUnavailability(-1, 100)).toThrow(PhysicsDomainError);
  });
});
