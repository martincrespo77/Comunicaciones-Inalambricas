import {
  ACM_MODCOD_TABLE,
  BOLTZMANN_DBW_K_HZ,
  HPA_BALANCED_BACKOFF_RANGE_DB,
  MANUAL_MODCOD_TABLE,
  TARGET_BER,
  acmLinkAdaptation,
  antennaNoiseTempFromElevationK,
  atmosphericGasPathKm,
  carrierToNoiseAndEbNo,
  earthStationReceivePerformance,
  estimatedBerFromMargin,
  evaluateModcodLink,
  evaluateSatelliteLink,
  findModcod,
  freeSpacePathLossDb,
  geoSlantRangeKm,
  hpaBackoffEvaluation,
  modcodSpectralEfficiency,
  rainCoefficients,
  rainHeightKm,
  rainSpecificAttenuationDbPerKm,
  selectOptimalAcmModcod,
  slantPathRainAttenuationDb,
  systemNoiseBreakdownK,
  EARTH_RADIUS_KM,
  GEO_ORBIT_RADIUS_KM,
  MU_EARTH_KM3_S2,
  PhysicsDomainError,
  beamwidth3dBDeg,
  carrierToNoiseDensityDbHz,
  compositeCNoDbHz,
  digitalRfBandwidth,
  eirpDbw,
  figureOfMeritGOverT,
  geoLookAngles,
  geoMaxVisibleLatitudeDeg,
  keplerOrbitalPeriodSec,
  keplerOrbitalVelocityKmS,
  mispointingLossDb,
  orbitFromAltitudes,
  orbitalPositionAtMeanAnomaly,
  parabolicAntennaGainDbi,
  parabolicDiameterFromGainMeters,
  rainyAntennaTemperatureK,
  satelliteRttMs,
  solveKeplerEquation,
  systemNoiseTemperatureK,
  wavelengthMeters,
} from '../index';

describe('constantes de cátedra', () => {
  it('coinciden con los apuntes', () => {
    expect(MU_EARTH_KM3_S2).toBe(3.986e5);
    expect(EARTH_RADIUS_KM).toBe(6370);
    expect(GEO_ORBIT_RADIUS_KM).toBe(42164);
    expect(BOLTZMANN_DBW_K_HZ).toBe(-228.6);
  });
});

describe('Kepler', () => {
  it('período GEO ≈ día sidéreo (23 h 56 min)', () => {
    expect(keplerOrbitalPeriodSec(GEO_ORBIT_RADIUS_KM) / 3600).toBeCloseTo(23.93, 2);
  });
  it('velocidad GEO ≈ 3,075 km/s (apunte U2)', () => {
    expect(keplerOrbitalVelocityKmS(GEO_ORBIT_RADIUS_KM)).toBeCloseTo(3.075, 3);
  });
  it('vis-viva con r = a coincide con la circular', () => {
    expect(keplerOrbitalVelocityKmS(10_000, 10_000)).toBeCloseTo(keplerOrbitalVelocityKmS(10_000), 12);
  });
  it('Molniya: conserva el momento angular rₚ·vₚ = rₐ·vₐ y período ≈ 12 h', () => {
    const o = orbitFromAltitudes(500, 39_870);
    expect(o.perigeeRadiusKm * o.perigeeVelocityKmS).toBeCloseTo(o.apogeeRadiusKm * o.apogeeVelocityKmS, 6);
    expect(o.perigeeVelocityKmS).toBeGreaterThan(o.apogeeVelocityKmS);
    expect(o.eccentricity).toBeCloseTo(0.74, 2);
    expect(o.periodSec / 3600).toBeCloseTo(11.97, 1);
  });
  it('órbita circular: e = 0', () => {
    expect(orbitFromAltitudes(550, 550).eccentricity).toBe(0);
  });
  it('invariantes', () => {
    expect(() => keplerOrbitalPeriodSec(0)).toThrow(PhysicsDomainError);
    expect(() => keplerOrbitalVelocityKmS(-1)).toThrow(PhysicsDomainError);
    expect(() => keplerOrbitalVelocityKmS(30_000, 10_000)).toThrow(/2·a/);
    expect(() => orbitFromAltitudes(1000, 500)).toThrow(PhysicsDomainError);
  });
});

describe('satelliteRttMs', () => {
  it('GEO (35 786 km) ≈ 477 ms de ida y vuelta por doble salto', () => {
    expect(satelliteRttMs(35_786)).toBeCloseTo(477.15, 2);
  });
  it('LEO Starlink (550 km) ≈ 7,3 ms', () => {
    expect(satelliteRttMs(550)).toBeCloseTo(7.33, 2);
  });
  it('rechaza altitud <= 0', () => {
    expect(() => satelliteRttMs(0)).toThrow(PhysicsDomainError);
  });
});

describe('geoLookAngles (fórmulas del apunte, 4 cuadrantes)', () => {
  it('estación bajo el satélite en el ecuador: θ = 90°', () => {
    const r = geoLookAngles(0, -72, -72);
    expect(r.elevationDeg).toBeCloseTo(90, 10);
    expect(r.isVisible).toBe(true);
  });
  it('Buenos Aires → ARSAT-1 (71,8° O): θ ≈ 47,3°, apunta al NNO', () => {
    const r = geoLookAngles(-34.6, -58.4, -71.8);
    expect(r.elevationDeg).toBeCloseTo(47.3, 1);
    expect(r.quadrant).toBe('S-este-del-satelite');
    expect(r.azimuthDeg).toBeCloseTo(360 - r.auxiliaryAzimuthDeg, 10);
    expect(r.azimuthDeg).toBeGreaterThan(270);
  });
  it.each([
    // [lat, lonEstación, lonSat, cuadrante, rango de azimut]
    [40, -100, -80, 'N-oeste-del-satelite', [90, 180]],
    [40, -60, -80, 'N-este-del-satelite', [180, 270]],
    [-40, -100, -80, 'S-oeste-del-satelite', [0, 90]],
    [-40, -60, -80, 'S-este-del-satelite', [270, 360]],
  ] as const)('lat %s, lon %s → sat %s: %s', (lat, lon, sat, quadrant, [min, max]) => {
    const r = geoLookAngles(lat, lon, sat);
    expect(r.quadrant).toBe(quadrant);
    expect(r.azimuthDeg).toBeGreaterThanOrEqual(min);
    expect(r.azimuthDeg).toBeLessThanOrEqual(max);
  });
  it('mismo meridiano: hemisferio sur apunta al Norte (0°), norte apunta al Sur (180°)', () => {
    expect(geoLookAngles(-30, -60, -60).azimuthDeg).toBeCloseTo(0, 10);
    expect(geoLookAngles(30, -60, -60).azimuthDeg).toBeCloseTo(180, 10);
  });
  it('sin cobertura polar: a latitud > ~81° el GEO queda bajo el horizonte', () => {
    expect(geoLookAngles(-85, -60, -60).isVisible).toBe(false);
    expect(geoLookAngles(-85, -60, -60).elevationDeg).toBeLessThan(0);
    expect(geoLookAngles(-75, -60, -60).isVisible).toBe(true);
  });
  it('ΔL normalizado cruzando el antimeridiano', () => {
    const r = geoLookAngles(-30, 179, -179);
    expect(r.deltaLongitudeDeg).toBeCloseTo(2, 10);
    expect(r.quadrant).toBe('S-oeste-del-satelite');
  });
  it('rechaza coordenadas fuera de rango', () => {
    expect(() => geoLookAngles(91, 0, 0)).toThrow(PhysicsDomainError);
    expect(() => geoLookAngles(0, 200, 0)).toThrow(PhysicsDomainError);
  });
});

describe('antenas parabólicas', () => {
  it('G(D) y D(G) son inversas', () => {
    const g = parabolicAntennaGainDbi(2.4, 12, 0.65);
    expect(parabolicDiameterFromGainMeters(g, wavelengthMeters(12e9), 0.65)).toBeCloseTo(2.4, 10);
  });
  it('Offset (η = 0,85) supera a Prime Focus (η = 0,55) en 10·log(0,85/0,55) ≈ 1,89 dB', () => {
    const diff = parabolicAntennaGainDbi(1.8, 14, 0.85) - parabolicAntennaGainDbi(1.8, 14, 0.55);
    expect(diff).toBeCloseTo(1.89, 2);
  });
  it('duplicar D o f suma 6,02 dB', () => {
    expect(parabolicAntennaGainDbi(2, 10, 0.6) - parabolicAntennaGainDbi(1, 10, 0.6)).toBeCloseTo(6.0206, 4);
    expect(parabolicAntennaGainDbi(1, 20, 0.6) - parabolicAntennaGainDbi(1, 10, 0.6)).toBeCloseTo(6.0206, 4);
  });
  it.each([0, -0.1, 1.01, Number.NaN])('rechaza η = %s', (eta) => {
    expect(() => parabolicAntennaGainDbi(1, 10, eta)).toThrow(PhysicsDomainError);
    expect(() => parabolicDiameterFromGainMeters(40, 0.025, eta)).toThrow(PhysicsDomainError);
  });
  it('θ₋₃dB = 75·λ/D', () => {
    expect(beamwidth3dBDeg(0.025, 1.875)).toBeCloseTo(1, 10);
    expect(() => beamwidth3dBDeg(0.025, 0)).toThrow(PhysicsDomainError);
  });
});

describe('mispointingLossDb', () => {
  it('12·(α/θ)²: α = θ/2 → 3 dB', () => {
    expect(mispointingLossDb(0.5, 1)).toBeCloseTo(3, 10);
    expect(mispointingLossDb(0, 1)).toBe(0);
  });
  it('fuera de 0 ≤ α ≤ θ/2 la aproximación no es válida', () => {
    expect(() => mispointingLossDb(0.6, 1)).toThrow(PhysicsDomainError);
    expect(() => mispointingLossDb(-0.1, 1)).toThrow(PhysicsDomainError);
  });
});

describe('eirpDbw', () => {
  it('suma potencia y ganancia, resta alimentador', () => {
    expect(eirpDbw(20, 53, 0.5)).toBe(72.5);
    expect(eirpDbw(10, 45)).toBe(55);
  });
  it('rechaza pérdida negativa', () => {
    expect(() => eirpDbw(10, 45, -1)).toThrow(PhysicsDomainError);
  });
});

describe('temperatura de ruido', () => {
  it('sin pérdida: T_s = T_A + T_e', () => {
    expect(systemNoiseTemperatureK({ antennaTempK: 50, lineLossDb: 0, receiverNoiseTempK: 100 })).toBeCloseTo(150, 10);
  });
  it('F = 3 dB ≡ T_e ≈ 288,6 K', () => {
    const viaF = systemNoiseTemperatureK({ antennaTempK: 60, lineLossDb: 0.5, receiverNoiseFigureDb: 3 });
    const viaTe = systemNoiseTemperatureK({ antennaTempK: 60, lineLossDb: 0.5, receiverNoiseTempK: 290 * (10 ** 0.3 - 1) });
    expect(viaF).toBeCloseTo(viaTe, 10);
  });
  it('T_All = T_A/L + 280·(1 − 1/L) + T_tierra; sin lluvia T_All = T_A', () => {
    expect(rainyAntennaTemperatureK(40, 0)).toBeCloseTo(40, 10);
    expect(rainyAntennaTemperatureK(40, 3, 10)).toBeCloseTo(40 / 10 ** 0.3 + 280 * (1 - 1 / 10 ** 0.3) + 10, 10);
  });
  it('la lluvia empeora T_s', () => {
    const dry = systemNoiseTemperatureK({ antennaTempK: 40, lineLossDb: 0.3, receiverNoiseTempK: 75 });
    const wet = systemNoiseTemperatureK({ antennaTempK: 40, lineLossDb: 0.3, receiverNoiseTempK: 75, rain: { rainLossDb: 5 } });
    expect(wet).toBeGreaterThan(dry);
  });
  it('exige exactamente uno entre F y T_e', () => {
    expect(() => systemNoiseTemperatureK({ antennaTempK: 40, lineLossDb: 0.3 })).toThrow(PhysicsDomainError);
    expect(() => systemNoiseTemperatureK({ antennaTempK: 40, lineLossDb: 0.3, receiverNoiseFigureDb: 1, receiverNoiseTempK: 75 })).toThrow(
      PhysicsDomainError,
    );
  });
  it('rechaza temperaturas negativas', () => {
    expect(() => systemNoiseTemperatureK({ antennaTempK: -1, lineLossDb: 0, receiverNoiseTempK: 50 })).toThrow(PhysicsDomainError);
  });
});

describe('G/T y C/N₀', () => {
  it('G/T resta desapuntamiento, conectores y 10·log T_s', () => {
    expect(figureOfMeritGOverT(40, 0.5, 0.5, 100)).toBeCloseTo(19, 10);
    expect(() => figureOfMeritGOverT(40, 0, 0, 0)).toThrow(PhysicsDomainError);
  });
  it('C/N₀ = PIRE − L + G/T + 228,6', () => {
    expect(carrierToNoiseDensityDbHz(50, 200, 20)).toBeCloseTo(98.6, 10);
  });
  it('C/N₀ compuesto: dos enlaces iguales → −3,01 dB', () => {
    expect(compositeCNoDbHz(80, 80)).toBeCloseTo(80 - 3.0103, 4);
  });
  it('C/N₀ compuesto queda por debajo del peor enlace e incluye intermodulación', () => {
    const two = compositeCNoDbHz(95, 85);
    const three = compositeCNoDbHz(95, 85, 90);
    expect(two).toBeLessThan(85);
    expect(three).toBeLessThan(two);
  });
});

describe('digitalRfBandwidth invariantes', () => {
  it.each([0, -0.5, 1.2])('rechaza FEC = %s', (fec) => {
    expect(() => digitalRfBandwidth({ infoRateBps: 1e6, fecRate: fec, modulationOrder: 4, rollOff: 0.35 })).toThrow(PhysicsDomainError);
  });
  it.each([1, 3, 6, 2.5])('rechaza M = %s', (m) => {
    expect(() => digitalRfBandwidth({ infoRateBps: 1e6, fecRate: 0.5, modulationOrder: m, rollOff: 0.35 })).toThrow(PhysicsDomainError);
  });
  it('rechaza α fuera de [0, 1] y R_info <= 0', () => {
    expect(() => digitalRfBandwidth({ infoRateBps: 1e6, fecRate: 0.5, modulationOrder: 4, rollOff: 1.5 })).toThrow(PhysicsDomainError);
    expect(() => digitalRfBandwidth({ infoRateBps: 0, fecRate: 0.5, modulationOrder: 4, rollOff: 0.2 })).toThrow(PhysicsDomainError);
  });
  it('FEC = 1 y α = 0: B_w = R_info/log₂M (Nyquist)', () => {
    expect(digitalRfBandwidth({ infoRateBps: 1e6, fecRate: 1, modulationOrder: 2, rollOff: 0 }).bandwidthHz).toBe(1e6);
  });
});

describe('ecuación de Kepler y posición orbital', () => {
  it('E − e·sen E = M', () => {
    for (const e of [0, 0.1, 0.5, 0.74, 0.95]) {
      for (const m of [0.1, 1, 2.5, 4, 6]) {
        const eAnom = solveKeplerEquation(m, e);
        expect(eAnom - e * Math.sin(eAnom)).toBeCloseTo(m, 9);
      }
    }
  });
  it('M = 0 → perigeo; M = π → apogeo', () => {
    const peri = orbitalPositionAtMeanAnomaly(10_000, 0.5, 0);
    const apo = orbitalPositionAtMeanAnomaly(10_000, 0.5, Math.PI);
    expect(peri.radiusKm).toBeCloseTo(5_000, 6);
    expect(apo.radiusKm).toBeCloseTo(15_000, 6);
    expect(peri.speedKmS).toBeGreaterThan(apo.speedKmS);
  });
  it('rechaza e fuera de [0, 1)', () => {
    expect(() => solveKeplerEquation(1, 1)).toThrow(PhysicsDomainError);
    expect(() => solveKeplerEquation(1, -0.1)).toThrow(PhysicsDomainError);
  });
});

describe('cobertura polar de un GEO', () => {
  it('horizonte geométrico ≈ 81,3° y útil (θ ≥ 5°) ≈ 76,3°', () => {
    expect(geoMaxVisibleLatitudeDeg(0)).toBeCloseTo(81.3, 1);
    expect(geoMaxVisibleLatitudeDeg(5)).toBeCloseTo(76.3, 1);
  });
  it('rechaza elevaciones fuera de [0, 89]', () => {
    expect(() => geoMaxVisibleLatitudeDeg(-1)).toThrow(PhysicsDomainError);
  });
});

// ════════════════════════════════════════════════════════ Paquete 3 — Labs U2

describe('geoSlantRangeKm', () => {
  it('en el cenit vale la altitud GEO (35 786 km) y en el horizonte √(r² − Rₑ²)', () => {
    expect(geoSlantRangeKm(90)).toBeCloseTo(35_786, 6);
    expect(geoSlantRangeKm(0)).toBeCloseTo(Math.sqrt(42_164 ** 2 - 6378 ** 2), 6);
  });
  it('crece al bajar la elevación', () => {
    expect(geoSlantRangeKm(10)).toBeGreaterThan(geoSlantRangeKm(45));
  });
  it('invariantes', () => {
    expect(() => geoSlantRangeKm(-1)).toThrow(PhysicsDomainError);
    expect(() => geoSlantRangeKm(91)).toThrow(PhysicsDomainError);
  });
});

describe('atmosphericGasPathKm (dₐ = 10 km / sen θ)', () => {
  it('vale 10 km en el cenit y 20 km a 30°', () => {
    expect(atmosphericGasPathKm(90)).toBeCloseTo(10, 12);
    expect(atmosphericGasPathKm(30)).toBeCloseTo(20, 12);
  });
  it('rechaza θ ≤ 0° y θ > 90°', () => {
    expect(() => atmosphericGasPathKm(0)).toThrow(/elevationDeg debe estar en \(0, 90\]/);
    expect(() => atmosphericGasPathKm(-5)).toThrow(PhysicsDomainError);
    expect(() => atmosphericGasPathKm(90.1)).toThrow(PhysicsDomainError);
    expect(() => atmosphericGasPathKm(Number.NaN)).toThrow(PhysicsDomainError);
  });
});

describe('lluvia en trayecto oblicuo (CCIR Rep. 564-4)', () => {
  const base = { latitudeDeg: -34.53, stationAltitudeKm: 0.03, elevationDeg: 47.47, frequencyGHz: 12, rainRate001MmH: 50 };

  it('h_r según la latitud (N o S) con quiebre en 36°', () => {
    expect(rainHeightKm(0)).toBeCloseTo(3, 12);
    expect(rainHeightKm(36)).toBeCloseTo(3 + 0.028 * 36, 12);
    expect(rainHeightKm(-34.53)).toBeCloseTo(3 + 0.028 * 34.53, 12);
    expect(rainHeightKm(64.24)).toBeCloseTo(4 - 0.075 * 28.24, 12);
    expect(rainHeightKm(-64.24)).toBe(rainHeightKm(64.24));
  });

  it('coeficientes a y b del apunte por tramos de frecuencia', () => {
    expect(rainCoefficients(12).a).toBeCloseTo(4.21e-5 * 12 ** 2.42, 15);
    expect(rainCoefficients(12).b).toBeCloseTo(1.41 * 12 ** -0.0779, 12);
    expect(rainCoefficients(30).b).toBeCloseTo(2.63 * 30 ** -0.272, 12);
    expect(rainCoefficients(60).a).toBeCloseTo(4.09e-2 * 60 ** 0.699, 12);
  });

  it('bandas L/S (< 2,9 GHz): γ despreciable (~0,00x–0,0x dB/km), dos órdenes bajo Ku', () => {
    expect(rainSpecificAttenuationDbPerKm(1.5, 10)).toBeLessThan(0.01);
    expect(rainSpecificAttenuationDbPerKm(1.5, 50)).toBeLessThan(0.03);
    expect(rainSpecificAttenuationDbPerKm(1.5, 50)).toBeGreaterThan(0);
    expect(rainSpecificAttenuationDbPerKm(12, 50) / rainSpecificAttenuationDbPerKm(1.5, 50)).toBeGreaterThan(50);
  });

  it('caso Campo de Mayo, 12 GHz, R = 50 mm/h: valores calculados a mano', () => {
    const r = slantPathRainAttenuationDb(base);
    const hr = 3 + 0.028 * 34.53;
    const d = (hr - 0.03) / Math.sin((47.47 * Math.PI) / 180);
    const red = 1 / (1 + (d / (35 * Math.exp(-0.015 * 50))) * Math.cos((47.47 * Math.PI) / 180));
    const gamma = 4.21e-5 * 12 ** 2.42 * 50 ** (1.41 * 12 ** -0.0779);
    expect(r.hrKm).toBeCloseTo(hr, 12);
    expect(r.slantPathKm).toBeCloseTo(d, 12);
    expect(r.reductionFactor).toBeCloseTo(red, 12);
    expect(r.specificAttenuationDbPerKm).toBeCloseTo(gamma, 12);
    expect(r.rainLossDb).toBeCloseTo(gamma * d * red, 12);
    expect(r.rainLossDb).toBeGreaterThan(3);
    expect(r.rainLossDb).toBeLessThan(10);
  });

  it('sube con f y con R₀,₀₁; baja al subir θ', () => {
    const at = (patch: Partial<typeof base>) => slantPathRainAttenuationDb({ ...base, ...patch }).rainLossDb;
    expect(at({ frequencyGHz: 20 })).toBeGreaterThan(at({ frequencyGHz: 14 }));
    expect(at({ frequencyGHz: 14 })).toBeGreaterThan(at({ frequencyGHz: 12 }));
    expect(at({ frequencyGHz: 12 })).toBeGreaterThan(at({ frequencyGHz: 4 }));
    expect(at({ rainRate001MmH: 100 })).toBeGreaterThan(at({ rainRate001MmH: 50 }));
    expect(at({ rainRate001MmH: 50 })).toBeGreaterThan(at({ rainRate001MmH: 10 }));
    expect(at({ elevationDeg: 20 })).toBeGreaterThan(at({ elevationDeg: 47.47 }));
    expect(at({ elevationDeg: 47.47 })).toBeGreaterThan(at({ elevationDeg: 85 }));
  });

  it('bajo 10° usa la fórmula con Rₑ = 8500 km (más corta que la plana)', () => {
    const r = slantPathRainAttenuationDb({ ...base, elevationDeg: 5 });
    const dh = r.hrKm - 0.03;
    const s = Math.sin((5 * Math.PI) / 180);
    expect(r.slantPathKm).toBeCloseTo((2 * dh) / (Math.sqrt(s ** 2 + (2 * dh) / 8500) + s), 12);
    expect(r.slantPathKm).toBeLessThan(dh / s);
    // A 10° rige la fórmula plana
    const r10 = slantPathRainAttenuationDb({ ...base, elevationDeg: 10 });
    expect(r10.slantPathKm).toBeCloseTo((r10.hrKm - 0.03) / Math.sin(Math.PI / 18), 12);
  });

  it('sin lluvia o con la estación sobre la capa de lluvia la atenuación es 0', () => {
    const dry = slantPathRainAttenuationDb({ ...base, rainRate001MmH: 0 });
    expect(dry.specificAttenuationDbPerKm).toBe(0);
    expect(dry.rainLossDb).toBe(0);
    const high = slantPathRainAttenuationDb({ ...base, latitudeDeg: -89, stationAltitudeKm: 2.8 });
    expect(high.slantPathKm).toBe(0);
    expect(high.rainLossDb).toBe(0);
  });

  it('invariantes de dominio con mensajes que nombran parámetro y unidad', () => {
    expect(() => slantPathRainAttenuationDb({ ...base, latitudeDeg: 91 })).toThrow(/latitudeDeg debe estar en \[-90, 90\] °/);
    expect(() => slantPathRainAttenuationDb({ ...base, stationAltitudeKm: -0.1 })).toThrow(/stationAltitudeKm debe ser >= 0 km/);
    expect(() => slantPathRainAttenuationDb({ ...base, elevationDeg: 0 })).toThrow(PhysicsDomainError);
    expect(() => slantPathRainAttenuationDb({ ...base, frequencyGHz: 0 })).toThrow(/frequencyGHz debe ser > 0 GHz/);
    expect(() => slantPathRainAttenuationDb({ ...base, rainRate001MmH: -1 })).toThrow(/rainRate001MmH debe ser >= 0 mm\/h/);
  });
});

describe('antennaNoiseTempFromElevationK (CCIR Rep. 868 + suelo)', () => {
  it('suelo: 50 K bajo 10°, 10 K desde 10°', () => {
    expect(antennaNoiseTempFromElevationK(5, 2).groundTempK).toBe(50);
    expect(antennaNoiseTempFromElevationK(9.99, 2).groundTempK).toBe(50);
    expect(antennaNoiseTempFromElevationK(10, 2).groundTempK).toBe(10);
    expect(antennaNoiseTempFromElevationK(90, 2).groundTempK).toBe(10);
  });
  it('cielo/lóbulos: ~120–250 K cerca del horizonte y ~15–45 K desde 30°', () => {
    for (const d of [0.6, 1.2, 2.4, 3.8, 6]) {
      for (const el of [1, 3, 5]) {
        const t = antennaNoiseTempFromElevationK(el, d).skyAndLobesTempK;
        expect(t).toBeGreaterThanOrEqual(120);
        expect(t).toBeLessThanOrEqual(250);
      }
      for (const el of [30, 45, 90]) {
        const t = antennaNoiseTempFromElevationK(el, d).skyAndLobesTempK;
        expect(t).toBeGreaterThanOrEqual(15);
        expect(t).toBeLessThanOrEqual(45);
      }
    }
  });
  it('monótona: baja con la elevación y con el diámetro (lóbulos más angostos)', () => {
    let prev = Infinity;
    for (let el = 1; el <= 90; el += 1) {
      const t = antennaNoiseTempFromElevationK(el, 1.2).skyAndLobesTempK;
      expect(t).toBeLessThan(prev);
      prev = t;
    }
    expect(antennaNoiseTempFromElevationK(40, 0.6).skyAndLobesTempK).toBeGreaterThan(antennaNoiseTempFromElevationK(40, 6).skyAndLobesTempK);
  });
  it('total = cielo + suelo', () => {
    const t = antennaNoiseTempFromElevationK(20, 1.8);
    expect(t.totalClearSkyTempK).toBeCloseTo(t.skyAndLobesTempK + t.groundTempK, 12);
  });
  it('invariantes', () => {
    expect(() => antennaNoiseTempFromElevationK(0, 1)).toThrow(PhysicsDomainError);
    expect(() => antennaNoiseTempFromElevationK(30, 0)).toThrow(/diameterM debe ser > 0 m/);
  });
});

describe('estación terrena: desglose de ruido y G/T', () => {
  it('el desglose reproduce T_s del Parcial 2017 Ej. 5 (≈ 578,6 K)', () => {
    const b = systemNoiseBreakdownK(290, 1, 3);
    expect(b.systemTempK).toBeCloseTo(systemNoiseTemperatureK({ antennaTempK: 290, lineLossDb: 1, receiverNoiseFigureDb: 3 }), 10);
    expect(b.systemTempK).toBeCloseTo(578.6, 1);
    expect(b.antennaContributionK + b.lineContributionK + b.receiverContributionK).toBeCloseTo(b.systemTempK, 12);
  });

  const station = { diameterM: 2.4, frequencyGHz: 12, efficiency: 0.85, elevationDeg: 47, mispointingDeg: 0, lineLossDb: 0.5, lnaNoiseFigureDb: 1, rainLossDb: 0 };

  it('G/T = G − L_α − 10·log T_s', () => {
    const r = earthStationReceivePerformance(station);
    expect(r.gainDbi).toBeCloseTo(parabolicAntennaGainDbi(2.4, 12, 0.85), 12);
    expect(r.beamwidth3dBDeg).toBeCloseTo(beamwidth3dBDeg(0.025, 2.4), 12);
    expect(r.antennaTempK).toBeCloseTo(r.clearSky.totalClearSkyTempK, 12);
    expect(r.gOverTDbK).toBeCloseTo(r.gainDbi - 10 * Math.log10(r.noise.systemTempK), 12);
  });

  it('la lluvia (T_All) y la baja elevación empeoran G/T; el desapuntamiento también', () => {
    const clear = earthStationReceivePerformance(station).gOverTDbK;
    const rainy = earthStationReceivePerformance({ ...station, rainLossDb: 5 });
    expect(rainy.antennaTempK).toBeCloseTo(rainyAntennaTemperatureK(rainy.clearSky.skyAndLobesTempK, 5, 10), 12);
    expect(rainy.gOverTDbK).toBeLessThan(clear - 2);
    expect(earthStationReceivePerformance({ ...station, elevationDeg: 5 }).gOverTDbK).toBeLessThan(clear);
    const bw = earthStationReceivePerformance(station).beamwidth3dBDeg;
    const off = earthStationReceivePerformance({ ...station, mispointingDeg: bw / 2 });
    expect(off.mispointingLossDb).toBeCloseTo(3, 12);
    expect(off.gOverTDbK).toBeCloseTo(clear - 3, 10);
    expect(() => earthStationReceivePerformance({ ...station, mispointingDeg: bw })).toThrow(PhysicsDomainError);
  });

  it('día lluvioso: la lluvia domina el ruido; día despejado: el LNA domina', () => {
    const clear = earthStationReceivePerformance({ ...station, lnaNoiseFigureDb: 2 }).noise;
    expect(clear.receiverContributionK).toBeGreaterThan(clear.antennaContributionK);
    const rainy = earthStationReceivePerformance({ ...station, lnaNoiseFigureDb: 2, rainLossDb: 8 }).noise;
    expect(rainy.antennaContributionK).toBeGreaterThan(rainy.receiverContributionK);
  });
});

describe('carrierToNoiseAndEbNo', () => {
  it('C/N = C/N₀ − 10·log B; Eb/N₀ = C/N₀ − 10·log f_b; C/N = Eb/N₀ + 10·log(f_b/B)', () => {
    const r = carrierToNoiseAndEbNo({ cNoTotalDbHz: 80, bandwidthHz: 3.2e6, bitRateBps: 8e6 });
    expect(r.cnDb).toBeCloseTo(80 - 10 * Math.log10(3.2e6), 12);
    expect(r.ebNoDb).toBeCloseTo(80 - 10 * Math.log10(8e6), 12);
    expect(r.spectralEfficiencyBpsHz).toBeCloseTo(2.5, 12);
    expect(r.cnDb).toBeCloseTo(r.ebNoDb + 10 * Math.log10(r.spectralEfficiencyBpsHz), 12);
  });
  it('invariantes', () => {
    expect(() => carrierToNoiseAndEbNo({ cNoTotalDbHz: Number.NaN, bandwidthHz: 1, bitRateBps: 1 })).toThrow(/cNoTotalDbHz debe ser un número finito/);
    expect(() => carrierToNoiseAndEbNo({ cNoTotalDbHz: 80, bandwidthHz: 0, bitRateBps: 1 })).toThrow(/bandwidthHz debe ser > 0 Hz/);
    expect(() => carrierToNoiseAndEbNo({ cNoTotalDbHz: 80, bandwidthHz: 1, bitRateBps: -1 })).toThrow(/bitRateBps debe ser > 0 bps/);
  });
});

describe('hpaBackoffEvaluation (back-off vs intermodulación)', () => {
  it('TDMA: PIRE − OBO, sin intermodulación', () => {
    const r = hpaBackoffEvaluation({ saturatedEirpDbw: 73, outputBackoffDb: 1, accessMode: 'tdma', carrierCount: 1 });
    expect(r).toMatchObject({ effectiveEirpDbw: 72, eirpPerCarrierDbw: 72, cNoIntermodDbHz: undefined, operatingRegime: 'single-carrier-linear' });
    expect(r.imProductRelativeDb).toBe(Number.NEGATIVE_INFINITY);
    // TDMA no genera IM multiportadora aunque se indiquen varias terminales
    expect(hpaBackoffEvaluation({ saturatedEirpDbw: 73, outputBackoffDb: 0, accessMode: 'tdma', carrierCount: 8 }).cNoIntermodDbHz).toBeUndefined();
  });
  it('FDMA con una sola portadora: tampoco hay IM multiportadora', () => {
    const r = hpaBackoffEvaluation({ saturatedEirpDbw: 73, outputBackoffDb: 0, accessMode: 'fdma', carrierCount: 1 });
    expect(r.cNoIntermodDbHz).toBeUndefined();
    expect(r.operatingRegime).toBe('single-carrier-linear');
  });
  it('FDMA multiportadora: (C/N₀)_IM sube ~2,25 dB por dB de OBO en la zona útil y la PIRE baja 1 dB', () => {
    const at = (obo: number) => hpaBackoffEvaluation({ saturatedEirpDbw: 73, outputBackoffDb: obo, accessMode: 'fdma', carrierCount: 8 });
    const r4 = at(4);
    const r5 = at(5);
    expect((r5.cNoIntermodDbHz as number) - (r4.cNoIntermodDbHz as number)).toBeCloseTo(2.25, 12);
    expect(r4.effectiveEirpDbw - r5.effectiveEirpDbw).toBeCloseTo(1, 12);
    expect(r4.eirpPerCarrierDbw).toBeCloseTo(69 - 10 * Math.log10(8), 12);
    // Cerca de saturación la rodilla empeora todavía más (> 2,25 dB/dB)
    expect((at(1).cNoIntermodDbHz as number) - (at(0).cNoIntermodDbHz as number)).toBeCloseTo(4.25, 12);
    expect(at(0).imProductRelativeDb).toBeGreaterThan(at(6).imProductRelativeDb);
  });
  it('más portadoras ⇒ más productos de intermodulación (−10·log n)', () => {
    const at = (n: number) => hpaBackoffEvaluation({ saturatedEirpDbw: 73, outputBackoffDb: 5, accessMode: 'fdma', carrierCount: n }).cNoIntermodDbHz as number;
    expect(at(2) - at(8)).toBeCloseTo(10 * Math.log10(4), 12);
  });
  it('regímenes: saturado (< 3 dB), equilibrado (3–10 dB), sin potencia (> 10 dB)', () => {
    const regime = (obo: number) => hpaBackoffEvaluation({ saturatedEirpDbw: 73, outputBackoffDb: obo, accessMode: 'fdma', carrierCount: 4 }).operatingRegime;
    expect(regime(1)).toBe('saturated-intermod');
    expect(regime(HPA_BALANCED_BACKOFF_RANGE_DB.min)).toBe('balanced-backoff');
    expect(regime(HPA_BALANCED_BACKOFF_RANGE_DB.max)).toBe('balanced-backoff');
    expect(regime(12)).toBe('power-starved');
  });
  it('invariantes', () => {
    const ok = { saturatedEirpDbw: 73, outputBackoffDb: 3, accessMode: 'fdma' as const, carrierCount: 2 };
    expect(() => hpaBackoffEvaluation({ ...ok, outputBackoffDb: -1 })).toThrow(/outputBackoffDb debe estar en \[0, 20\] dB/);
    expect(() => hpaBackoffEvaluation({ ...ok, outputBackoffDb: 21 })).toThrow(PhysicsDomainError);
    expect(() => hpaBackoffEvaluation({ ...ok, carrierCount: 0 })).toThrow(/carrierCount debe ser un entero >= 1/);
    expect(() => hpaBackoffEvaluation({ ...ok, carrierCount: 2.5 })).toThrow(PhysicsDomainError);
    expect(() => hpaBackoffEvaluation({ ...ok, saturatedEirpDbw: Infinity })).toThrow(PhysicsDomainError);
    expect(() => hpaBackoffEvaluation({ ...ok, accessMode: 'cdma' as never })).toThrow(/accessMode/);
  });
});

describe('evaluateSatelliteLink', () => {
  it('suma inversa lineal de up, down e IM', () => {
    const up = { eirpDbw: 70, mispointingLossDb: 0.5, freeSpaceLossDb: freeSpacePathLossDb(37_000, 14), rainLossDb: 1, gasLossDb: 0.3, satelliteGOverTDbK: 2 };
    const down = { satelliteEirpDbw: 50, freeSpaceLossDb: freeSpacePathLossDb(37_000, 12), rainLossDb: 0.5, gasLossDb: 0.2, earthStationGOverTDbK: 20 };
    const r = evaluateSatelliteLink(up, down, 85);
    expect(r.cNoUpDbHz).toBeCloseTo(70 - (up.freeSpaceLossDb + 1.8) + 2 + 228.6, 10);
    expect(r.cNoDownDbHz).toBeCloseTo(50 - (down.freeSpaceLossDb + 0.7) + 20 + 228.6, 10);
    expect(r.cNoTotalDbHz).toBeCloseTo(compositeCNoDbHz(r.cNoUpDbHz, r.cNoDownDbHz, 85), 12);
    expect(r.cNoTotalDbHz).toBeLessThan(Math.min(r.cNoUpDbHz, r.cNoDownDbHz, 85));
    expect(evaluateSatelliteLink(up, down).cNoIntermodDbHz).toBeUndefined();
    expect(() => evaluateSatelliteLink({ ...up, rainLossDb: -1 }, down)).toThrow(PhysicsDomainError);
  });
});

describe('ModCods y ACM del Telepuerto 602', () => {
  it('tabla iDirect fiel al informe, ordenada por eficiencia', () => {
    expect(ACM_MODCOD_TABLE.map((m) => [m.id, m.modulationOrder, m.fecLabel, m.requiredEbNoDb])).toEqual([
      ['16apsk-7-8', 16, '7/8', 13.5],
      ['8psk-5-6', 8, '5/6', 12.0],
      ['qpsk-3-4', 4, '3/4', 8.5],
      ['qpsk-2-3', 4, '2/3', 7.5],
      ['qpsk-1-2', 4, '1/2', 6.0],
      ['bpsk-1-2', 2, '1/2', 4.5],
    ]);
    const eff = ACM_MODCOD_TABLE.map(modcodSpectralEfficiency);
    expect(eff).toEqual([...eff].sort((a, b) => b - a));
    expect(MANUAL_MODCOD_TABLE.map(modcodSpectralEfficiency)).toEqual(MANUAL_MODCOD_TABLE.map(modcodSpectralEfficiency).sort((a, b) => b - a));
    expect(findModcod('8psk-3-4')).toMatchObject({ modulationOrder: 8, fecRate: 0.75 });
  });

  it('BER estimada: 10⁻⁷ exacto con margen 0, monótona, > 10⁻³ con margen < −2 dB y acotada', () => {
    expect(estimatedBerFromMargin(0)).toBe(TARGET_BER);
    expect(estimatedBerFromMargin(-2.01)).toBeGreaterThan(1e-3);
    expect(estimatedBerFromMargin(-50)).toBe(0.5);
    expect(estimatedBerFromMargin(50)).toBe(1e-12);
    let prev = 1;
    for (let m = -4; m <= 3; m += 0.25) {
      const ber = estimatedBerFromMargin(m);
      expect(ber).toBeLessThanOrEqual(prev);
      prev = ber;
    }
  });

  it('evaluateModcodLink: margen, salud y estado', () => {
    const at = (ebNoDb: number) => evaluateModcodLink({ modcodId: '8psk-5-6', ebNoDb });
    expect(at(12)).toMatchObject({ marginDb: 0, linkHealthy: true, status: 'optimal' });
    expect(at(13).marginDb).toBeCloseTo(1, 12);
    expect(at(11)).toMatchObject({ linkHealthy: false, status: 'degraded' });
    expect(at(9)).toMatchObject({ linkHealthy: false, status: 'down' });
    expect(() => evaluateModcodLink({ modcodId: '64apsk-9-10', ebNoDb: 10 })).toThrow(/modcodId debe ser un ModCod conocido/);
    expect(() => evaluateModcodLink({ modcodId: 'qpsk-1-2', ebNoDb: Number.NaN })).toThrow(PhysicsDomainError);
  });

  it('selectOptimalAcmModcod elige el más eficiente con margen ≥ 0 o BPSK 1/2', () => {
    expect(selectOptimalAcmModcod(20).id).toBe('16apsk-7-8');
    expect(selectOptimalAcmModcod(13.5).id).toBe('16apsk-7-8');
    expect(selectOptimalAcmModcod(13.49).id).toBe('8psk-5-6');
    expect(selectOptimalAcmModcod(8).id).toBe('qpsk-2-3');
    expect(selectOptimalAcmModcod(6).id).toBe('qpsk-1-2');
    expect(selectOptimalAcmModcod(5).id).toBe('bpsk-1-2');
    expect(selectOptimalAcmModcod(-3).id).toBe('bpsk-1-2');
    expect(() => selectOptimalAcmModcod(Number.POSITIVE_INFINITY)).toThrow(PhysicsDomainError);
  });

  it('acmLinkAdaptation: a R_s fija baja de ModCod al caer C/N₀ y conserva BER ≤ 10⁻⁷ mientras pueda', () => {
    const rs = 28e6;
    const clear = acmLinkAdaptation({ cNoTotalDbHz: 92.3, symbolRateBaud: rs });
    expect(clear.modcod.id).toBe('8psk-5-6');
    expect(clear.linkHealthy).toBe(true);
    expect(clear.bitRateBps).toBeCloseTo(rs * 3, 6);
    expect(clear.infoRateBps).toBeCloseTo(rs * 3 * (5 / 6), 6);
    const storm = acmLinkAdaptation({ cNoTotalDbHz: 84.3, symbolRateBaud: rs });
    expect(storm.modcod.id).toBe('qpsk-1-2');
    expect(storm.estimatedBer).toBeLessThanOrEqual(1e-7);
    expect(storm.infoRateBps).toBeLessThan(clear.infoRateBps);
    const dead = acmLinkAdaptation({ cNoTotalDbHz: 70, symbolRateBaud: rs });
    expect(dead.modcod.id).toBe('bpsk-1-2');
    expect(dead.status).toBe('down');
    expect(() => acmLinkAdaptation({ cNoTotalDbHz: 80, symbolRateBaud: 0 })).toThrow(/symbolRateBaud debe ser > 0 baud/);
  });
});
