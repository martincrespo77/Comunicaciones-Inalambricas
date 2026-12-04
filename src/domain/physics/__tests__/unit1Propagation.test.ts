import {
  PhysicsDomainError,
  TWO_RAY_FLOOR_DB,
  classifyAtmosphereByDeltaN,
  curvedTerrainProfile,
  earthBulgeMeters,
  evaluateRadioLinkScenario,
  fresnelEllipseProfile,
  ionosphericPropagationOutcome,
  ionosphericSkipZone,
  radioBandForFrequencyMHz,
  twoRayMultipathEvaluation,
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

// ─── Paquete 2: laboratorios U1 ─────────────────────────────────────────────

describe('radioBandForFrequencyMHz', () => {
  it.each([
    [0.01, 'VLF'],
    [0.1, 'LF'],
    [0.5, 'MF'],
    [3, 'MF'],
    [3.01, 'HF'],
    [30, 'HF'],
    [100, 'VHF'],
    [7500, 'SHF'],
    [50_000, 'EHF'],
  ] as const)('%s MHz → %s', (f, band) => {
    expect(radioBandForFrequencyMHz(f)).toBe(band);
  });
  it('rechaza f <= 0', () => {
    expect(() => radioBandForFrequencyMHz(0)).toThrow(/frequencyMHz debe ser > 0 MHz/);
  });
});

describe('ionosphericPropagationOutcome', () => {
  // f_c = 7 MHz, θ = 60° → MUF = 14 MHz, FOT = 11,9 MHz; LUF diurna 6,5 MHz.
  const base = { criticalFreqMHz: 7, incidenceAngleDeg: 60, lufMHz: 6.5, isDaytime: true } as const;

  it('reutiliza la ley de la secante para MUF y FOT', () => {
    const r = ionosphericPropagationOutcome({ ...base, frequencyMHz: 10 });
    expect(r.mufMHz).toBeCloseTo(14, 10);
    expect(r.fotMHz).toBeCloseTo(11.9, 10);
  });

  it('LF/MF (< 3 MHz): onda de superficie; de día advierte absorción de la capa D', () => {
    const day = ionosphericPropagationOutcome({ ...base, frequencyMHz: 1 });
    expect(day.regime).toBe('ground-wave');
    expect(day.dLayerAbsorptionWarning).toBe(true);
    expect(day.skipDistanceKm).toBeNull();
    expect(day.explanation).toMatch(/polarización vertical/);
    const night = ionosphericPropagationOutcome({ ...base, frequencyMHz: 1, isDaytime: false });
    expect(night.regime).toBe('ground-wave');
    expect(night.dLayerAbsorptionWarning).toBe(false);
  });

  it('VHF+ (> 30 MHz): onda espacial LOS que perfora la ionosfera', () => {
    const r = ionosphericPropagationOutcome({ ...base, frequencyMHz: 50 });
    expect(r.regime).toBe('space-wave-los');
    expect(r.isReflected).toBe(false);
    expect(r.skipDistanceKm).toBeNull();
  });

  it('3 y 30 MHz son HF (límites inclusivos)', () => {
    expect(ionosphericPropagationOutcome({ ...base, frequencyMHz: 3, isDaytime: false }).regime).toBe('reflected-optimal');
    expect(ionosphericPropagationOutcome({ ...base, frequencyMHz: 30 }).regime).toBe('penetrates-ionosphere');
  });

  it('HF diurno por debajo de la LUF: absorbida en la capa D', () => {
    const r = ionosphericPropagationOutcome({ ...base, frequencyMHz: 5 });
    expect(r.regime).toBe('absorbed-d-layer');
    expect(r.skipDistanceKm).toBeNull();
    expect(r.explanation).toMatch(/capa D/);
  });

  it('de noche no hay capa D: la misma frecuencia se refleja', () => {
    expect(ionosphericPropagationOutcome({ ...base, frequencyMHz: 5, isDaytime: false }).regime).toBe('reflected-optimal');
  });

  it('sobre la MUF atraviesa la ionosfera', () => {
    const r = ionosphericPropagationOutcome({ ...base, frequencyMHz: 15 });
    expect(r.regime).toBe('penetrates-ionosphere');
    expect(r.isReflected).toBe(false);
  });

  it('LUF ≤ f ≤ FOT: reflexión óptima con salto 2·h_v·tan θᵢ (h_v por defecto 300 km)', () => {
    const r = ionosphericPropagationOutcome({ ...base, frequencyMHz: 10 });
    expect(r.regime).toBe('reflected-optimal');
    expect(r.isReflected).toBe(true);
    expect(r.virtualHeightKm).toBe(300);
    expect(r.skipDistanceKm).toBeCloseTo(2 * 300 * Math.sqrt(3), 8);
  });

  it('FOT < f ≤ MUF: reflexión marginal', () => {
    const r = ionosphericPropagationOutcome({ ...base, frequencyMHz: 13 });
    expect(r.regime).toBe('reflected-marginal');
    expect(r.explanation).toMatch(/FOT/);
  });

  it('respeta una altura virtual explícita y NVIS (θ = 0) no tiene salto', () => {
    expect(ionosphericPropagationOutcome({ ...base, frequencyMHz: 10, virtualHeightKm: 350 }).skipDistanceKm).toBeCloseTo(700 * Math.sqrt(3), 8);
    const nvis = ionosphericPropagationOutcome({ ...base, incidenceAngleDeg: 0, frequencyMHz: 4, isDaytime: false });
    expect(nvis.regime).toBe('reflected-optimal');
    expect(nvis.skipDistanceKm).toBe(0);
  });

  it.each([
    [{ frequencyMHz: 0 }, /frequencyMHz/],
    [{ frequencyMHz: 10, criticalFreqMHz: -1 }, /criticalFreqMHz/],
    [{ frequencyMHz: 10, lufMHz: 0 }, /lufMHz/],
    [{ frequencyMHz: 10, incidenceAngleDeg: 90 }, /incidenceAngleDeg/],
    [{ frequencyMHz: 10, incidenceAngleDeg: -5 }, /incidenceAngleDeg/],
    [{ frequencyMHz: 10, virtualHeightKm: 0 }, /virtualHeightKm debe ser > 0 km/],
    [{ frequencyMHz: Number.NaN }, /frequencyMHz/],
  ])('rechaza parámetros inválidos %#', (override, message) => {
    expect(() => ionosphericPropagationOutcome({ ...base, ...override })).toThrow(PhysicsDomainError);
    expect(() => ionosphericPropagationOutcome({ ...base, ...override })).toThrow(message);
  });
});

describe('ionosphericSkipZone', () => {
  it('zona de silencio entre el alcance de superficie y el primer retorno', () => {
    expect(ionosphericSkipZone(28, 1039)).toEqual({ startKm: 28, endKm: 1039 });
  });
  it('sin retorno ionosférico o con alcances solapados no hay zona de silencio', () => {
    expect(ionosphericSkipZone(28, null)).toBeNull();
    expect(ionosphericSkipZone(50, 0)).toBeNull();
  });
  it('rechaza distancias negativas', () => {
    expect(() => ionosphericSkipZone(-1, 100)).toThrow(PhysicsDomainError);
  });
});

describe('fresnelEllipseProfile', () => {
  const profile = fresnelEllipseProfile({ dTotalKm: 50, frequencyGHz: 7.5 });

  it('41 muestras por defecto con extremos exactos y radios nulos en las antenas', () => {
    expect(profile).toHaveLength(41);
    expect(profile[0]).toEqual({ xKm: 0, r1M: 0, r2M: 0 });
    expect(profile[40]).toEqual({ xKm: 50, r1M: 0, r2M: 0 });
  });
  it('en el centro reproduce R₁ ≈ 22,36 m del Parcial 2017 y R₂ = √2·R₁', () => {
    const mid = profile[20];
    expect(mid?.xKm).toBeCloseTo(25, 10);
    expect(mid?.r1M).toBeCloseTo(22.36, 2);
    expect(mid?.r2M).toBeCloseTo(Math.SQRT2 * (mid?.r1M ?? 0), 10);
  });
  it('es simétrico respecto del centro', () => {
    expect(profile[5]?.r1M).toBeCloseTo(profile[35]?.r1M ?? Number.NaN, 10);
  });
  it.each([
    [{ dTotalKm: 0, frequencyGHz: 7.5 }, /dTotalKm/],
    [{ dTotalKm: 50, frequencyGHz: 0 }, /frequencyGHz/],
    [{ dTotalKm: 50, frequencyGHz: 7.5, samples: 2 }, /samples debe ser un entero >= 3/],
    [{ dTotalKm: 50, frequencyGHz: 7.5, samples: 3.5 }, /samples/],
  ])('rechaza entradas inválidas %#', (params, message) => {
    expect(() => fresnelEllipseProfile(params)).toThrow(message);
  });
});

describe('curvedTerrainProfile', () => {
  it('Z(4/3) en el centro ≈ 36,79 m y 0 en los extremos', () => {
    const p = curvedTerrainProfile({ dTotalKm: 50, kFactor: 4 / 3 });
    expect(p[0]?.bulgeM).toBe(0);
    expect(p[40]?.bulgeM).toBe(0);
    expect(p[20]?.bulgeM).toBeCloseTo(36.79, 2);
  });
  it('K < 1 (subestándar) abulta más la Tierra ficticia: Z(4/5) ≈ 61,32 m', () => {
    expect(curvedTerrainProfile({ dTotalKm: 50, kFactor: 4 / 5, samples: 3 })[1]?.bulgeM).toBeCloseTo(61.32, 2);
  });
  it('ducting (kFactor = null): Tierra ficticia plana, abultamiento nulo', () => {
    const p = curvedTerrainProfile({ dTotalKm: 50, kFactor: null, samples: 11 });
    expect(p).toHaveLength(11);
    expect(p.every((pt) => pt.bulgeM === 0)).toBe(true);
  });
  it.each([
    [{ dTotalKm: 50, kFactor: 0 }, /kFactor/],
    [{ dTotalKm: 50, kFactor: -1 }, /kFactor/],
    [{ dTotalKm: -5, kFactor: 1 }, /dTotalKm/],
    [{ dTotalKm: 50, kFactor: 1, samples: 0 }, /samples/],
  ])('rechaza entradas inválidas %#', (params, message) => {
    expect(() => curvedTerrainProfile(params)).toThrow(message);
  });
});

describe('twoRayMultipathEvaluation', () => {
  // Parcial 2022/2025: d = 50 km, f = 7,5 GHz (λ = 0,04 m), h₁ = 68 m.
  const lambda = 0.04;
  const d = 50_000;
  const hTx = 68;
  /** h_RX tal que Δr = 2·h₁·h₂/d = k·λ. */
  const rxForPathDifference = (cycles: number) => (cycles * lambda * d) / (2 * hTx);

  it('Δr = 2·h₁·h₂/d', () => {
    const r = twoRayMultipathEvaluation({ frequencyGHz: 7.5, distanceM: d, txHeightM: 68, rxHeightM: 68 });
    expect(r.pathDifferenceM).toBeCloseTo((2 * 68 * 68) / d, 12);
    expect(r.wavelengthM).toBeCloseTo(lambda, 12);
  });

  it('punto de reflexión especular: centro con alturas iguales, más cerca de la antena baja', () => {
    expect(twoRayMultipathEvaluation({ frequencyGHz: 7.5, distanceM: d, txHeightM: 68, rxHeightM: 68 }).reflectionPointFromTxM).toBeCloseTo(25_000, 8);
    expect(twoRayMultipathEvaluation({ frequencyGHz: 7.5, distanceM: d, txHeightM: 20, rxHeightM: 80 }).reflectionPointFromTxM).toBeCloseTo(10_000, 8);
  });

  it('agua (Γ = −1) con Δr = k·λ: interferencia destructiva acotada al piso de −40 dB', () => {
    const r = twoRayMultipathEvaluation({ frequencyGHz: 7.5, distanceM: d, txHeightM: hTx, rxHeightM: rxForPathDifference(5) });
    expect(r.primarySignalDeltaDb).toBe(TWO_RAY_FLOOR_DB);
    expect(Number.isFinite(r.primarySignalDeltaDb)).toBe(true);
  });

  it('agua (Γ = −1) con Δr = (k + ½)·λ: interferencia constructiva +6,02 dB', () => {
    const r = twoRayMultipathEvaluation({ frequencyGHz: 7.5, distanceM: d, txHeightM: hTx, rxHeightM: rxForPathDifference(4.5) });
    expect(r.primarySignalDeltaDb).toBeCloseTo(20 * Math.log10(2), 6);
  });

  it('Γ = −0,95 en el nulo deja −26,02 dB; Γ = 0 no altera el rayo directo', () => {
    const rx = rxForPathDifference(5);
    expect(twoRayMultipathEvaluation({ frequencyGHz: 7.5, distanceM: d, txHeightM: hTx, rxHeightM: rx, reflectionCoeffGamma: -0.95 }).primarySignalDeltaDb).toBeCloseTo(
      20 * Math.log10(0.05),
      4,
    );
    expect(twoRayMultipathEvaluation({ frequencyGHz: 7.5, distanceM: d, txHeightM: hTx, rxHeightM: rx, reflectionCoeffGamma: 0 }).primarySignalDeltaDb).toBeCloseTo(0, 10);
  });

  it('Γ > 0 no invierte la fase: con Δr = k·λ suma en fase', () => {
    const r = twoRayMultipathEvaluation({ frequencyGHz: 7.5, distanceM: d, txHeightM: hTx, rxHeightM: rxForPathDifference(5), reflectionCoeffGamma: 1 });
    expect(r.primarySignalDeltaDb).toBeCloseTo(20 * Math.log10(2), 6);
  });

  it('Vigants Δh ≈ 7,35 m rescata el nulo: la antena de diversidad cae en un máximo', () => {
    const rx = rxForPathDifference(5);
    const probe = twoRayMultipathEvaluation({ frequencyGHz: 7.5, distanceM: d, txHeightM: hTx, rxHeightM: rx });
    expect(probe.vigantsRecommendedDeltaHM).toBeCloseTo(7.35, 2);
    const r = twoRayMultipathEvaluation({
      frequencyGHz: 7.5,
      distanceM: d,
      txHeightM: hTx,
      rxHeightM: rx,
      diversityOffsetM: probe.vigantsRecommendedDeltaHM,
    });
    expect(r.secondaryHeightM).toBeCloseTo(rx - 7.3529, 3);
    expect(r.primarySignalDeltaDb).toBe(TWO_RAY_FLOOR_DB);
    expect(r.secondarySignalDeltaDb).toBeCloseTo(6.0206, 3);
    expect(r.combinedSignalDeltaDb).toBeCloseTo(6.0206, 3);
  });

  it('Δh de Vigants usa la altura del extremo opuesto (TX): TP Libertador 87,74 m → 4,90 m y corre λ/2', () => {
    const f = 7.275;
    const lam = 3e8 / (f * 1e9);
    const dist = 41_740;
    const tx = 87.74;
    const rxNull = (4 * lam * dist) / (2 * tx);
    const r = twoRayMultipathEvaluation({ frequencyGHz: f, distanceM: dist, txHeightM: tx, rxHeightM: rxNull, reflectionCoeffGamma: -1, diversityOffsetM: 4.9 });
    expect(r.vigantsRecommendedDeltaHM).toBeCloseTo(4.9, 2);
    const exact = twoRayMultipathEvaluation({
      frequencyGHz: f, distanceM: dist, txHeightM: tx, rxHeightM: rxNull, diversityOffsetM: r.vigantsRecommendedDeltaHM,
    });
    expect(exact.primarySignalDeltaDb).toBe(TWO_RAY_FLOOR_DB);
    expect(exact.secondarySignalDeltaDb).toBeCloseTo(6.0206, 3);
  });

  it('sin diversidad, los campos secundarios son null y la combinación es la rama principal', () => {
    const r = twoRayMultipathEvaluation({ frequencyGHz: 7.5, distanceM: d, txHeightM: 68, rxHeightM: 68 });
    expect(r.secondaryHeightM).toBeNull();
    expect(r.secondarySignalDeltaDb).toBeNull();
    expect(r.combinedSignalDeltaDb).toBe(r.primarySignalDeltaDb);
    expect(r.phaseDifferenceRad).toBeGreaterThanOrEqual(0);
    expect(r.phaseDifferenceRad).toBeLessThan(2 * Math.PI);
  });

  it("diversidad 'above' monta la antena por encima de la principal", () => {
    const r = twoRayMultipathEvaluation({ frequencyGHz: 7.5, distanceM: d, txHeightM: 68, rxHeightM: 5, diversityOffsetM: 7.35, diversityPlacement: 'above' });
    expect(r.secondaryHeightM).toBeCloseTo(12.35, 10);
  });

  it.each([
    [{ frequencyGHz: 0 }, /frequencyGHz/],
    [{ distanceM: 0 }, /distanceM/],
    [{ txHeightM: 0 }, /txHeightM/],
    [{ rxHeightM: -1 }, /rxHeightM/],
    [{ reflectionCoeffGamma: -1.2 }, /reflectionCoeffGamma debe estar en \[-1, 1\]/],
    [{ reflectionCoeffGamma: 2 }, /reflectionCoeffGamma/],
    [{ diversityOffsetM: -1 }, /diversityOffsetM debe ser >= 0 m/],
    [{ diversityOffsetM: 68 }, /diversityOffsetM debe ser < rxHeightM/],
  ])('rechaza entradas inválidas %#', (override, message) => {
    expect(() => twoRayMultipathEvaluation({ frequencyGHz: 7.5, distanceM: d, txHeightM: 68, rxHeightM: 68, ...override })).toThrow(message);
  });
});

describe('evaluateRadioLinkScenario', () => {
  const parcial2017 = {
    distanceKm: 50,
    frequencyGHz: 7.5,
    towerAHeightM: 60,
    towerBHeightM: 100,
    obstacleHeightM: 120,
    obstacleDistanceKm: 25,
    deltaNPerKm: -40,
    txPowerDbm: 30,
    txGainDbi: 35,
    rxGainDbi: 35,
    thresholdDbm: -90,
  } as const;

  it('Parcial 2017 Ej. 2: obstruido (no cumple C₁ ni C₂) y despeja al elevar A a 276,06 m', () => {
    const r = evaluateRadioLinkScenario(parcial2017);
    expect(r.meetsC1).toBe(false);
    expect(r.meetsC2).toBe(false);
    expect(r.clearance.isClear).toBe(false);
    const raised = evaluateRadioLinkScenario({ ...parcial2017, towerAHeightM: 276.1 });
    expect(raised.meetsC1).toBe(true);
    expect(raised.meetsC2).toBe(true);
    expect(raised.clearance.isClear).toBe(true);
  });

  it('balance sin reflexión: Pr = Pe + Ge + Gr − A₀', () => {
    const r = evaluateRadioLinkScenario(parcial2017);
    expect(r.budget.aoDb).toBeCloseTo(92.45 + 20 * Math.log10(50) + 20 * Math.log10(7.5), 10);
    expect(r.budget.prDbm).toBeCloseTo(100 - r.budget.aoDb, 10);
    expect(r.multipath).toBeNull();
    expect(r.multipathAdjustmentDb).toBe(0);
  });

  it('TP Libertador–City Bell: Pr ≈ −79,2 dBm, margen ≈ 10,8 dB y despejado', () => {
    const r = evaluateRadioLinkScenario({
      distanceKm: 41.74, frequencyGHz: 7.275, towerAHeightM: 87.74, towerBHeightM: 37, obstacleHeightM: 6, obstacleDistanceKm: 21,
      deltaNPerKm: -50, txPowerDbm: 30, txGainDbi: 40.8, rxGainDbi: 40.8, extraLossesDb: 14.72 + 29 + 5, thresholdDbm: -90,
    });
    expect(r.budget.aoDb).toBeCloseTo(142.09, 1);
    expect(r.budget.prDbm).toBeCloseTo(-79.2, 1);
    expect(r.budget.marginDb).toBeCloseTo(10.8, 1);
    expect(r.clearance.isClear).toBe(true);
    expect(r.atmosphere.kFactor).toBeCloseTo(157 / 107, 10);
  });

  it('el K del instante cambia el despeje real: subestándar abulta, ducting aplana', () => {
    const sub = evaluateRadioLinkScenario({ ...parcial2017, deltaNPerKm: 40 });
    const duct = evaluateRadioLinkScenario({ ...parcial2017, deltaNPerKm: -170 });
    expect(sub.currentBulgeAtObstacleM).toBeCloseTo(earthBulgeMeters(25, 25, 157 / 197), 10);
    expect(duct.atmosphere.category).toBe('ducting');
    expect(duct.currentBulgeAtObstacleM).toBe(0);
    expect(duct.currentClearanceRatioR1).toBeGreaterThan(sub.currentClearanceRatioR1);
  });

  it('sobre agua el nulo de multitrayecto tumba el enlace y la diversidad de Vigants lo rescata', () => {
    const water = {
      distanceKm: 50, frequencyGHz: 7.5, towerAHeightM: 68, towerBHeightM: 73.5, obstacleHeightM: 2, obstacleDistanceKm: 25,
      deltaNPerKm: -40, txPowerDbm: 20, txGainDbi: 25, rxGainDbi: 25, thresholdDbm: -90,
    };
    const faded = evaluateRadioLinkScenario({ ...water, reflection: { gamma: -0.95 } });
    expect(faded.multipathAdjustmentDb).toBeLessThan(-20);
    expect(faded.budget.isFeasible).toBe(false);
    const delta = faded.multipath?.vigantsRecommendedDeltaHM ?? Number.NaN;
    expect(delta).toBeCloseTo(7.35, 2);
    const rescued = evaluateRadioLinkScenario({ ...water, reflection: { gamma: -0.95, diversityOffsetM: delta } });
    expect(rescued.multipathAdjustmentDb).toBeGreaterThan(5);
    expect(rescued.budget.isFeasible).toBe(true);
  });

  it('si la antena de diversidad no cabe debajo, se monta arriba', () => {
    const r = evaluateRadioLinkScenario({ ...parcial2017, towerBHeightM: 5, reflection: { gamma: -1, diversityOffsetM: 8 } });
    expect(r.multipath?.secondaryHeightM).toBe(13);
  });

  it.each([
    [{ obstacleDistanceKm: 0 }, /obstacleDistanceKm debe estar en \(0, 50\) km/],
    [{ obstacleDistanceKm: 50 }, /obstacleDistanceKm/],
    [{ distanceKm: 0 }, /distanceKm/],
    [{ towerAHeightM: 0 }, /towerAHeightM/],
    [{ obstacleHeightM: -3 }, /obstacleHeightM/],
    [{ deltaNPerKm: Number.NaN }, /deltaNPerKm/],
  ])('rechaza entradas inválidas %#', (override, message) => {
    expect(() => evaluateRadioLinkScenario({ ...parcial2017, ...override })).toThrow(message);
  });
});
