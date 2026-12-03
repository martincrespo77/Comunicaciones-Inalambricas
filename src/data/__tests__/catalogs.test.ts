import { ANTENNAS, PARABOLIC_ANTENNAS, TELEPUERTO_602 } from '../antennasCatalog';
import { COURSE_ASSETS } from '../courseAssets';
import { RECOGNITION_CHALLENGES, TOPIC_LABELS } from '../recognitionChallenges';
import { ORBIT_CLASSES, SATELLITES, SATELLITE_BANDS, SATELLITE_SERVICES } from '../satellitesCatalog';
import {
  cellularSignalToInterferenceDb,
  mispointingLossDb,
  nearFieldBoundaryMeters,
  vigantsVerticalDiversityMeters,
  wavelengthMeters,
} from '../../domain/physics';

const ASSET_IDS = new Set(COURSE_ASSETS.map((a) => a.id));

describe('satellitesCatalog', () => {
  it('cubre LEO, MEO, GEO y HEO, servicios FSS/MSS/BSS y bandas UHF → Q/V', () => {
    expect(ORBIT_CLASSES.map((o) => o.id)).toEqual(['LEO', 'MEO', 'GEO', 'HEO']);
    expect(SATELLITE_SERVICES.map((s) => s.id)).toEqual(expect.arrayContaining(['FSS', 'MSS', 'BSS']));
    expect(SATELLITE_BANDS.map((b) => b.id)).toEqual(['UHF', 'L', 'S', 'C', 'X', 'Ku', 'Ka', 'Q/V']);
  });

  it('incluye los satélites reales del curso con sus órbitas', () => {
    const byName = Object.fromEntries(SATELLITES.map((s) => [s.name, s]));
    expect(byName['ARSAT-1']).toMatchObject({ orbit: 'GEO', orbitalLongitudeDeg: -71.8 });
    expect(byName['ARSAT-2']).toMatchObject({ orbit: 'GEO', orbitalLongitudeDeg: -81 });
    for (const name of ['Starlink', 'Iridium']) expect(byName[name]?.orbit).toBe('LEO');
    for (const name of ['GPS', 'GLONASS', 'Galileo']) expect(byName[name]?.orbit).toBe('MEO');
    expect(byName.Molniya?.orbit).toBe('HEO');
  });

  it('los rangos del slider contienen la altitud inicial de cada órbita', () => {
    for (const o of ORBIT_CLASSES) {
      expect(o.simulation.perigeeAltitudeKm).toBeGreaterThanOrEqual(o.altitudeSliderKm.min);
      expect(o.simulation.perigeeAltitudeKm).toBeLessThanOrEqual(o.altitudeSliderKm.max);
    }
  });
});

describe('antennasCatalog', () => {
  it('contiene las 8 familias pedidas con diagramas únicos', () => {
    expect(ANTENNAS).toHaveLength(8);
    expect(new Set(ANTENNAS.map((a) => a.diagram)).size).toBe(8);
  });

  it('η de cátedra: Prime Focus 0,55 y Offset 0,85; F/B STD 36 / HP 62 dB', () => {
    const byId = Object.fromEntries(ANTENNAS.map((a) => [a.id, a]));
    expect(byId['prime-focus']?.efficiency).toEqual({ value: 0.55, origin: 'cátedra' });
    expect(byId.offset?.efficiency).toEqual({ value: 0.85, origin: 'cátedra' });
    expect(byId['terrestrial-std-hp']?.frontToBackDb).toEqual({ std: 36, hp: 62 });
    expect(PARABOLIC_ANTENNAS.every((a) => a.efficiency && a.efficiency.value > 0 && a.efficiency.value <= 1)).toBe(true);
  });

  it('todas las figuras relacionadas existen', () => {
    for (const a of ANTENNAS) for (const id of a.relatedAssetIds) expect(ASSET_IDS.has(id)).toBe(true);
  });

  it('ficha del Telepuerto 602 con tabla ACM de 3 condiciones', () => {
    expect(TELEPUERTO_602.acmTable).toHaveLength(3);
    expect(TELEPUERTO_602.location).toMatch(/Campo de Mayo/);
  });
});

describe('recognitionChallenges', () => {
  it('al menos 16 desafíos con ids únicos y exactamente una opción correcta', () => {
    expect(RECOGNITION_CHALLENGES.length).toBeGreaterThanOrEqual(16);
    expect(new Set(RECOGNITION_CHALLENGES.map((c) => c.id)).size).toBe(RECOGNITION_CHALLENGES.length);
    for (const c of RECOGNITION_CHALLENGES) {
      expect(c.options.filter((o) => o.isCorrect)).toHaveLength(1);
      expect(new Set(c.options.map((o) => o.id)).size).toBe(c.options.length);
      for (const o of c.options) expect(o.explanation.length).toBeGreaterThan(20);
    }
  });

  it('cubre todos los temas pedidos', () => {
    const topics = new Set(RECOGNITION_CHALLENGES.map((c) => c.topic));
    expect([...topics].sort()).toEqual(Object.keys(TOPIC_LABELS).sort());
  });

  it('las figuras relacionadas existen', () => {
    for (const c of RECOGNITION_CHALLENGES) if (c.relatedAssetId) expect(ASSET_IDS.has(c.relatedAssetId)).toBe(true);
  });

  it('los valores numéricos citados en las respuestas coinciden con el motor físico', () => {
    expect(mispointingLossDb(0.5, 1)).toBeCloseTo(3, 10); // desapuntamiento
    expect(vigantsVerticalDiversityMeters(wavelengthMeters(7.5e9), 50_000, 68)).toBeCloseTo(7.35, 2); // vigants
    expect(cellularSignalToInterferenceDb(7, '120deg')).toBeCloseTo(24.5, 1); // sectorización
    expect(nearFieldBoundaryMeters(13.56e6)).toBeCloseTo(3.52, 2); // NFC
  });
});
