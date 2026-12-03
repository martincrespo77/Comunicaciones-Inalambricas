import { findCourseAsset } from '../courseAssets';
import {
  IONOSPHERE_MISSIONS,
  IONOSPHERE_PRESETS,
  RADIO_LINK_MISSIONS,
  RADIO_LINK_SCENARIOS,
  U1_MISSION_IDS,
  VIGANTS_TOLERANCE_M,
  evaluateIonosphereState,
  evaluateRadioLinkState,
  findIonospherePreset,
  findRadioLinkScenario,
  initialIonosphereState,
  initialRadioLinkState,
  type IonosphereLabState,
  type Mission,
  type RadioLinkLabState,
} from '../unit1Scenarios';

function mission<T>(list: readonly Mission<T>[], id: string): Mission<T> {
  const m = list.find((x) => x.id === id);
  if (!m) throw new Error(`misión ${id} inexistente`);
  return m;
}

describe('Presets ionosféricos de cátedra', () => {
  it('mediodía de verano: D activa, F dividida en F1 (140–210 km) y F2 (210–500 km), f_c ≈ 9 MHz', () => {
    const p = findIonospherePreset('summer-noon');
    expect(p).toMatchObject({ isDaytime: true, criticalFreqMHz: 9, lufMHz: 6.5 });
    expect(p.layers.map((l) => l.id)).toEqual(['D', 'E', 'F1', 'F2']);
    expect(p.layers.find((l) => l.id === 'F1')).toMatchObject({ bottomKm: 140, topKm: 210 });
    expect(p.layers.find((l) => l.id === 'F2')).toMatchObject({ bottomKm: 210, topKm: 500 });
  });
  it('noche de invierno: sin capa D, F fusionada y más alta, f_c ≈ 5 MHz', () => {
    const p = findIonospherePreset('winter-night');
    expect(p.layers.some((l) => l.id === 'D')).toBe(false);
    expect(p.layers.some((l) => l.id === 'F')).toBe(true);
    expect(p.virtualHeightKm).toBeGreaterThan(findIonospherePreset('summer-noon').virtualHeightKm);
    expect(p).toMatchObject({ isDaytime: false, criticalFreqMHz: 5, lufMHz: 2 });
  });
  it('tormenta solar: LUF ≈ 12 MHz y f_c ≈ 6,5 MHz', () => {
    expect(findIonospherePreset('solar-storm')).toMatchObject({ lufMHz: 12, criticalFreqMHz: 6.5, isDaytime: true });
  });
  it('capas ordenadas, sin solapes y citando el apunte U1', () => {
    for (const p of IONOSPHERE_PRESETS) {
      expect(p.sourceDoc).toMatch(/unidad 1/);
      p.layers.forEach((l, i) => {
        expect(l.topKm).toBeGreaterThan(l.bottomKm);
        if (i > 0) expect(l.bottomKm).toBeGreaterThanOrEqual(p.layers[i - 1]?.topKm ?? 0);
      });
    }
  });
});

describe('Escenarios de radioenlace LOS', () => {
  it('cubre los seis escenarios pedidos con figuras reales existentes', () => {
    expect(RADIO_LINK_SCENARIOS.map((s) => s.id)).toEqual(['parcial-2017', 'water-2022', 'desert', 'plain', 'ducting-coast', 'tp-libertador']);
    for (const s of RADIO_LINK_SCENARIOS) {
      expect(s.relatedAssetIds.length).toBeGreaterThan(0);
      for (const id of s.relatedAssetIds) expect(findCourseAsset(id)).toBeDefined();
      expect(s.obstacleRatio).toBeGreaterThan(0);
      expect(s.obstacleRatio).toBeLessThan(1);
    }
  });
  it('Parcial 2017 Ej. 2 con los datos del enunciado arranca obstruido', () => {
    expect(findRadioLinkScenario('parcial-2017')).toMatchObject({ distanceKm: 50, frequencyGHz: 7.5, towerAHeightM: 60, towerBHeightM: 100, obstacleHeightM: 120, deltaNPerKm: -40 });
    expect(evaluateRadioLinkState(initialRadioLinkState('parcial-2017')).clearance.isClear).toBe(false);
  });
  it('desierto: K < 1 y la Tierra abultada invade R₁; ducting: K → ∞ (Tierra plana)', () => {
    const desert = evaluateRadioLinkState(initialRadioLinkState('desert'));
    expect(desert.atmosphere.category).toBe('subestandar');
    expect(desert.currentClearanceRatioR1).toBeLessThan(1);
    const duct = evaluateRadioLinkState(initialRadioLinkState('ducting-coast'));
    expect(duct.atmosphere.kFactor).toBeNull();
    expect(duct.currentBulgeAtObstacleM).toBe(0);
  });
  it('llanura: K = 4/3 exacto', () => {
    expect(evaluateRadioLinkState(initialRadioLinkState('plain')).atmosphere.kFactor).toBeCloseTo(4 / 3, 10);
  });
  it('agua: el receptor arranca en un nulo bajo el umbral y Vigants pide ≈ 7,35 m', () => {
    const r = evaluateRadioLinkState(initialRadioLinkState('water-2022'));
    expect(r.budget.isFeasible).toBe(false);
    expect(r.multipath?.vigantsRecommendedDeltaHM).toBeCloseTo(7.35, 2);
  });
  it('TP Libertador–City Bell reproduce el balance del informe (Pr ≈ −79,2 dBm) y despeja', () => {
    const r = evaluateRadioLinkState(initialRadioLinkState('tp-libertador'));
    expect(r.budget.prDbm).toBeCloseTo(-79.2, 1);
    expect(r.clearance.isClear).toBe(true);
    expect(findRadioLinkScenario('tp-libertador').relatedAssetIds).toEqual(['u1-ge-perfil', 'u1-rm-perfil', 'u1-delta-n', 'u1-zona-lluvia']);
  });
});

describe('Misiones U1', () => {
  it('6 misiones (3 HF + 3 LOS) con IDs únicos', () => {
    expect(IONOSPHERE_MISSIONS).toHaveLength(3);
    expect(RADIO_LINK_MISSIONS).toHaveLength(3);
    expect(new Set(U1_MISSION_IDS).size).toBe(6);
    for (const id of U1_MISSION_IDS) expect(id.length).toBeLessThanOrEqual(64);
  });

  it('ninguna misión está cumplida en su estado de partida', () => {
    for (const m of IONOSPHERE_MISSIONS) expect(m.isAccomplished(m.startState())).toBe(false);
    for (const m of RADIO_LINK_MISSIONS) expect(m.isAccomplished(m.startState())).toBe(false);
  });

  it('NVIS nocturno: 3,5 MHz con θᵢ = 10° refleja en régimen óptimo', () => {
    const m = mission(IONOSPHERE_MISSIONS, 'u1-hf-nvis-night');
    const ok: IonosphereLabState = { ...m.startState(), frequencyMHz: 3.5 };
    expect(m.isAccomplished(ok)).toBe(true);
    expect(m.isAccomplished({ ...ok, incidenceAngleDeg: 40 })).toBe(false);
    expect(m.isAccomplished({ ...ok, criticalFreqMHz: 12 })).toBe(false);
  });

  it('ventana diurna: 12 MHz a 60° de día es óptima; 5 MHz se absorbe en D', () => {
    const m = mission(IONOSPHERE_MISSIONS, 'u1-hf-day-window');
    const s = m.startState();
    expect(m.isAccomplished({ ...s, frequencyMHz: 12 })).toBe(true);
    expect(evaluateIonosphereState({ ...s, frequencyMHz: 5 }).outcome.regime).toBe('absorbed-d-layer');
  });

  it('tormenta: con θᵢ = 70° y 14 MHz se reabre la ventana HF', () => {
    const m = mission(IONOSPHERE_MISSIONS, 'u1-hf-storm');
    const s = m.startState();
    expect(m.isAccomplished({ ...s, incidenceAngleDeg: 70, frequencyMHz: 14 })).toBe(true);
    expect(m.isAccomplished({ ...s, incidenceAngleDeg: 45, frequencyMHz: 11 })).toBe(false);
  });

  it('Parcial 2017: elevar A a 277 m cumple; bajar el obstáculo no vale', () => {
    const m = mission(RADIO_LINK_MISSIONS, 'u1-los-parcial-2017');
    const s = m.startState();
    expect(m.isAccomplished({ ...s, towerAHeightM: 277 })).toBe(true);
    expect(m.isAccomplished({ ...s, obstacleHeightM: 0 })).toBe(false);
  });

  it('rescate sobre agua: solo con diversidad activa a ±0,25 m del Δh de Vigants', () => {
    const m = mission(RADIO_LINK_MISSIONS, 'u1-los-water-vigants');
    const s: RadioLinkLabState = { ...m.startState(), diversityEnabled: true, diversityOffsetM: 7.35 };
    expect(m.isAccomplished(s)).toBe(true);
    expect(m.isAccomplished({ ...s, diversityOffsetM: 7.35 + VIGANTS_TOLERANCE_M + 0.5 })).toBe(false);
    expect(m.isAccomplished({ ...s, diversityEnabled: false })).toBe(false);
    expect(m.isAccomplished({ ...s, waterReflection: false })).toBe(false);
  });

  it('desierto: elevar ambas torres a 90 m libera el 100 % de R₁ con K ≈ 0,80', () => {
    const m = mission(RADIO_LINK_MISSIONS, 'u1-los-desert');
    const s = m.startState();
    expect(m.isAccomplished({ ...s, towerAHeightM: 90, towerBHeightM: 90 })).toBe(true);
    expect(m.isAccomplished({ ...s, towerAHeightM: 90, towerBHeightM: 90, deltaNPerKm: -40 })).toBe(false);
  });

  it('initialIonosphereState toma la f_c del preset', () => {
    expect(initialIonosphereState('solar-storm').criticalFreqMHz).toBe(6.5);
  });
});
