import { describe, expect, it } from 'vitest';
import { PhysicsDomainError } from '../errors';
import {
  formatWavelengthHuman,
  halfWaveDipoleMetersFromHz,
  lookupSpectrumBandByHz,
  wavelengthMetersFromHz,
  type SpectrumBandId,
  type SpectrumBandSpec,
} from '../spectrumTable';

/** Fixture mínimo: el dominio no importa `data/`; las filas reales se prueban en `data/__tests__`. */
const band = (id: SpectrumBandId, minHz: number, maxHz: number): SpectrumBandSpec => ({
  id,
  acronym: id,
  englishName: id,
  spanishName: id,
  isRadioWave: true,
  minHz,
  maxHz,
  frequencyLabel: '',
  wavelengthLabel: '',
  metricDesignation: '',
  propagationMode: '',
  typicalUses: '',
  antennaTypes: [],
  antennaPhysicsNote: '',
  examTip: '',
});
const BANDS = [band('MF', 300e3, 3e6), band('HF', 3e6, 30e6)];

describe('λ = c/f y dipolo λ/2', () => {
  it('usa c = 3·10⁸ m/s', () => {
    expect(wavelengthMetersFromHz(15e3)).toBeCloseTo(20_000, 9);
    expect(wavelengthMetersFromHz(100e6)).toBeCloseTo(3, 12);
    expect(halfWaveDipoleMetersFromHz(100e6)).toBeCloseTo(1.5, 12);
    expect(halfWaveDipoleMetersFromHz(7e6)).toBeCloseTo(21.4286, 4);
  });

  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY])('rechaza f = %s con PhysicsDomainError', (bad) => {
    expect(() => wavelengthMetersFromHz(bad)).toThrow(PhysicsDomainError);
    expect(() => halfWaveDipoleMetersFromHz(bad)).toThrow(/freqHz/);
    expect(() => lookupSpectrumBandByHz(BANDS, bad)).toThrow(PhysicsDomainError);
    expect(() => formatWavelengthHuman(bad)).toThrow(/wavelengthM/);
  });
});

describe('formatWavelengthHuman', () => {
  it.each([
    [3_000_000, '3.000 km'],
    [20_000, '20 km'],
    [1000, '1 km'],
    [300, '300 m'],
    [1, '1 m'],
    [0.05, '5 cm'],
    [0.005, '5 mm'],
    [10e-6, '10 μm'],
    [500e-9, '500 nm'],
    [3e-12, '0,003 nm'],
  ])('%s m → %s', (meters, text) => {
    expect(formatWavelengthHuman(meters)).toBe(text);
  });
});

describe('lookupSpectrumBandByHz', () => {
  it('asigna el límite compartido a la banda superior e incluye el tope', () => {
    expect(lookupSpectrumBandByHz(BANDS, 1e6)?.id).toBe('MF');
    expect(lookupSpectrumBandByHz(BANDS, 3e6)?.id).toBe('HF');
    expect(lookupSpectrumBandByHz(BANDS, 30e6)?.id).toBe('HF');
  });

  it('no depende del orden del arreglo', () => {
    expect(lookupSpectrumBandByHz([...BANDS].reverse(), 3e6)?.id).toBe('HF');
  });

  it('devuelve undefined fuera de las bandas', () => {
    expect(lookupSpectrumBandByHz(BANDS, 100)).toBeUndefined();
    expect(lookupSpectrumBandByHz(BANDS, 31e6)).toBeUndefined();
    expect(lookupSpectrumBandByHz([], 1e6)).toBeUndefined();
  });
});
