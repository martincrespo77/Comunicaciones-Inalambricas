/**
 * Verificación del motor físico contra las resoluciones de los parciales
 * 2017, 2022 y 2025 de la cátedra. Las tolerancias reflejan el redondeo de las
 * resoluciones (1–2 decimales), nunca se relajan para "hacer pasar" un valor.
 */
import {
  carrierToNoiseDensityDbHz,
  digitalRfBandwidth,
  eirpDbw,
  figureOfMeritGOverT,
  freeSpacePathLossDb,
  linkBudgetDbm,
  parabolicDiameterFromGainMeters,
  systemNoiseTemperatureK,
  uitClearanceEvaluation,
  vigantsVerticalDiversityMeters,
  wattsToDbw,
  wavelengthMeters,
  coChannelReuseFactorQ,
  cellularSignalToInterferenceDb,
  dbmToDbw,
} from '../index';

describe('Parcial 2017 / 2022 / 2025 — Ej. 1: balance de radioenlace', () => {
  const result = linkBudgetDbm({
    txPowerDbm: 20,
    txGainDbi: 10,
    rxGainDbi: 6,
    distanceKm: 25,
    frequencyGHz: 2.5,
    sensitivityDbm: -70,
  });

  it('A₀ ≈ 128,37 dB', () => {
    expect(result.aoDb).toBeCloseTo(128.37, 2);
  });
  it('Pr ≈ −92,37 dBm', () => {
    expect(result.prDbm).toBeCloseTo(-92.37, 2);
  });
  it('no es factible: Pr queda 22,37 dB por debajo de S = −70 dBm', () => {
    expect(result.isFeasible).toBe(false);
    expect(result.marginDb).toBeCloseTo(-22.37, 2);
  });
});

describe('Parcial 2017 — Ej. 2: despejamiento con criterio UIT', () => {
  const r = uitClearanceEvaluation({
    d1Km: 25,
    d2Km: 25,
    frequencyGHz: 7.5,
    obstacleHeightM: 120,
    towerAHeightM: 60,
    towerBHeightM: 100,
  });

  it('λ = 0,04 m a 7,5 GHz', () => {
    expect(r.wavelengthM).toBeCloseTo(0.04, 10);
  });
  it('Z(4/3) ≈ 36,79 m', () => {
    expect(r.bulgeK43M).toBeCloseTo(36.79, 2);
  });
  it('Z(4/5) ≈ 61,32 m', () => {
    expect(r.bulgeK45M).toBeCloseTo(61.32, 2);
  });
  it('R₁ ≈ 22,36 m', () => {
    expect(r.r1M).toBeCloseTo(22.36, 2);
  });
  it('C₂ = Z(4/5) + 0,3·R₁ ≈ 68,03 m y gobierna sobre C₁ ≈ 59,15 m', () => {
    expect(r.c2M).toBeCloseTo(68.03, 2);
    expect(r.c1M).toBeCloseTo(59.15, 2);
    expect(r.governingCriterion).toBe('K=4/5 con 30% R1');
  });
  it('h_haz ≈ 188,03 m', () => {
    expect(r.requiredBeamHeightM).toBeCloseTo(188.03, 2);
  });
  it('con 60 m / 100 m el haz pasa a 80 m sobre el obstáculo: no despeja', () => {
    expect(r.beamHeightAtObstacleM).toBeCloseTo(80, 10);
    expect(r.isClear).toBe(false);
  });
  it('alturas necesarias: A ≈ 276,06 m (B fija) o B ≈ 316,06 m (A fija)', () => {
    expect(r.requiredTowerAHeightM).toBeCloseTo(276.06, 1);
    expect(r.requiredTowerBHeightM).toBeCloseTo(316.06, 1);
  });
});

describe('Parcial 2017 / 2022 / 2025 — Diversidad de espacio (Vigants)', () => {
  it('d = 50 000 m, f = 7,5 GHz, h₁ = 68 m → Δh ≈ 7,35 m', () => {
    const lambda = wavelengthMeters(7.5e9);
    expect(vigantsVerticalDiversityMeters(lambda, 50_000, 68)).toBeCloseTo(7.35, 2);
  });
});

describe('Ancho de banda de RF digital', () => {
  it('Parcial 2017 Ej. 4: 64 kbps, QPSK, FEC 3/4, α = 0,35', () => {
    const r = digitalRfBandwidth({ infoRateBps: 64_000, fecRate: 3 / 4, modulationOrder: 4, rollOff: 0.35 });
    expect(r.bitRateBps / 1000).toBeCloseTo(85.33, 2);
    expect(r.symbolRateBaud / 1000).toBeCloseTo(42.67, 2);
    expect(r.bandwidthHz / 1000).toBeCloseTo(57.6, 6);
  });
  it('Parcial 2022 Ej. 3: 6 Mbps, 16QAM, FEC 3/4, α = 0,35 → 2,7 MHz', () => {
    const r = digitalRfBandwidth({ infoRateBps: 6e6, fecRate: 3 / 4, modulationOrder: 16, rollOff: 0.35 });
    expect(r.bandwidthHz / 1e6).toBeCloseTo(2.7, 6);
  });
  it('Parcial 2025 Ej. 3: 6 Mbps, 8PSK, FEC 3/4, α = 0,20 → 3,2 MHz', () => {
    const r = digitalRfBandwidth({ infoRateBps: 6e6, fecRate: 3 / 4, modulationOrder: 8, rollOff: 0.2 });
    expect(r.bandwidthHz / 1e6).toBeCloseTo(3.2, 6);
  });
});

describe('Parcial 2017 Ej. 5 / 2022 Ej. 4 — C/N₀ del enlace ascendente', () => {
  // Resolución manuscrita de cátedra: T_s ≈ 578,6 K; G/T = 38 − 1 − 0,5 − 27,6 = 8,87 dB/K
  const pire = eirpDbw(wattsToDbw(100), 53, 0.5);
  const ao = freeSpacePathLossDb(36_000, 14);
  const ts = systemNoiseTemperatureK({ antennaTempK: 290, lineLossDb: 1, receiverNoiseFigureDb: 3 });
  const gOverT = figureOfMeritGOverT(38, 1, 0.5, ts);
  const cno = carrierToNoiseDensityDbHz(pire, ao, gOverT);

  it('P_HPA = 100 W = 20 dBW y PIRE = 72,5 dBW', () => {
    expect(wattsToDbw(100)).toBeCloseTo(20, 10);
    expect(pire).toBeCloseTo(72.5, 10);
  });
  it('A₀ ≈ 206,5 dB', () => {
    expect(ao).toBeCloseTo(206.5, 1);
  });
  it('T_s ≈ 578,6 K', () => {
    expect(ts).toBeCloseTo(578.6, 1);
  });
  it('G/T ≈ 8,9 dB/K', () => {
    expect(gOverT).toBeCloseTo(8.9, 1);
  });
  it('C/N₀ ≈ 103,5 dB-Hz', () => {
    expect(cno).toBeCloseTo(103.5, 1);
  });
});

describe('Parcial 2022 Ej. 5 / Guía satelital Ej. 1 — diámetro de antena', () => {
  it('PIRE 52 dBW, P_Rx −114,6 dBW, η = 0,7, 12 GHz, 36 000 km → D ≈ 0,81 m', () => {
    const ao = freeSpacePathLossDb(36_000, 12);
    const prDbw = dbmToDbw(-84.6);
    expect(prDbw).toBeCloseTo(-114.6, 10);
    const requiredGainDbi = prDbw - 52 + ao;
    const d = parabolicDiameterFromGainMeters(requiredGainDbi, wavelengthMeters(12e9), 0.7);
    expect(d).toBeCloseTo(0.81, 2);
  });
});

describe('Parcial 2025 Ej. 4 — PIRE de la estación terrena', () => {
  it('P_HPA = 10 W (10 dBW), G_T = 45 dBi → PIRE = 55 dBW', () => {
    expect(eirpDbw(wattsToDbw(10), 45)).toBeCloseTo(55, 10);
  });
});

describe('Celular N = 7 (apunte U3)', () => {
  it('Q ≈ 4,583 y C/I omni ≈ 18,66 dB', () => {
    expect(coChannelReuseFactorQ(7)).toBeCloseTo(4.583, 3);
    expect(cellularSignalToInterferenceDb(7)).toBeCloseTo(18.66, 2);
  });
  it('sectorización 120° ≈ 24,5 dB (deducción del apunte con D y D + 0,7R)', () => {
    expect(cellularSignalToInterferenceDb(7, '120deg')).toBeCloseTo(24.5, 1);
  });
});
