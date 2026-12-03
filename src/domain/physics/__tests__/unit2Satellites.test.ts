import {
  BOLTZMANN_DBW_K_HZ,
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
