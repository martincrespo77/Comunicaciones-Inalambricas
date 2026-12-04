import { describe, expect, it } from 'vitest';
import { lookupSpectrumBandByHz, wavelengthMetersFromHz } from '../../domain/physics/spectrumTable';
import { SPECTRUM_BANDS, SPECTRUM_DRILL_QUESTIONS, spectrumBandById } from '../spectrumTableData';

const idAt = (hz: number) => lookupSpectrumBandByHz(SPECTRUM_BANDS, hz)?.id;

describe('Cuadro de cátedra (1.1 espesctro electromagnetico.pdf)', () => {
  it('tiene las 14 bandas en orden, contiguas y sin solapes', () => {
    expect(SPECTRUM_BANDS.map((b) => b.id)).toEqual(['ELF', 'VLF', 'LF', 'MF', 'HF', 'VHF', 'UHF', 'SHF', 'EHF', 'SUBMM', 'IR', 'VIS', 'UV', 'X']);
    expect(SPECTRUM_BANDS[0]?.minHz).toBe(0);
    for (const [i, b] of SPECTRUM_BANDS.entries()) {
      expect(b.maxHz).toBeGreaterThan(b.minHz);
      if (i > 0) expect(b.minHz, b.id).toBe(SPECTRUM_BANDS[i - 1]?.maxHz);
    }
  });

  it('solo LF–EHF forman el recuadro de ondas de radio', () => {
    expect(SPECTRUM_BANDS.filter((b) => b.isRadioWave).map((b) => b.id)).toEqual(['LF', 'MF', 'HF', 'VHF', 'UHF', 'SHF', 'EHF']);
  });

  it('conserva nombres, rangos y designaciones métricas', () => {
    const table = SPECTRUM_BANDS.slice(1, 10).map((b) => [b.id, b.spanishName, b.frequencyLabel, b.wavelengthLabel, b.metricDesignation]);
    expect(table).toEqual([
      ['VLF', 'Muy baja frecuencia', '3 – 30 kHz', '10 – 100 km', 'Ondas miriamétricas'],
      ['LF', 'Baja frecuencia', '30 – 300 kHz', '1 – 10 km', 'Ondas kilométricas'],
      ['MF', 'Frecuencia media', '0,3 – 3 MHz', '100 – 1000 m', 'Ondas hectométricas'],
      ['HF', 'Alta frecuencia', '3 – 30 MHz', '10 – 100 m', 'Ondas decamétricas'],
      ['VHF', 'Muy alta frecuencia', '30 – 300 MHz', '1 – 10 m', 'Ondas métricas'],
      ['UHF', 'Ultra alta frecuencia', '0,3 – 3 GHz', '0,1 – 1 m', 'Ondas decimétricas'],
      ['SHF', 'Super alta frecuencia', '3 – 30 GHz', '1 – 10 cm', 'Ondas centimétricas'],
      ['EHF', 'Extremadamente alta frecuencia', '30 – 300 GHz', '1 – 10 mm', 'Ondas milimétricas'],
      ['SUBMM', 'Región submilimétrica', '300 – 800 GHz', '0,4 – 1 mm', 'Ondas decimilimétricas'],
    ]);
  });

  it('los límites VLF–EHF son coherentes con sus rangos de λ', () => {
    const expected = [
      ['VLF', 100_000, 10_000], ['LF', 10_000, 1000], ['MF', 1000, 100], ['HF', 100, 10],
      ['VHF', 10, 1], ['UHF', 1, 0.1], ['SHF', 0.1, 0.01], ['EHF', 0.01, 0.001],
    ] as const;
    for (const [id, longest, shortest] of expected) {
      const b = spectrumBandById(id);
      expect(wavelengthMetersFromHz(b.minHz)).toBeCloseTo(longest, 9);
      expect(wavelengthMetersFromHz(b.maxHz)).toBeCloseTo(shortest, 9);
    }
  });

  it('documenta la errata de λ en ELF', () => {
    const elf = spectrumBandById('ELF');
    expect(elf.wavelengthLabel).toBe('> 100 km');
    expect(elf.erratumNote).toMatch(/«< 100 km».*> 100 km/);
    expect(wavelengthMetersFromHz(elf.maxHz)).toBeCloseTo(100_000, 6);
  });

  it('toda banda declara antenas, propagación, nota física y tip', () => {
    for (const b of SPECTRUM_BANDS) {
      expect(b.antennaTypes.length, b.id).toBeGreaterThan(0);
      for (const text of [b.propagationMode, b.typicalUses, b.antennaPhysicsNote, b.examTip]) expect(text.length, b.id).toBeGreaterThan(10);
    }
  });

  it.each([
    [50, 'ELF'], [15e3, 'VLF'], [125e3, 'LF'], [1e6, 'MF'], [13.56e6, 'HF'], [100e6, 'VHF'], [900e6, 'UHF'],
    [6e9, 'SHF'], [60e9, 'EHF'], [500e9, 'SUBMM'], [200e12, 'IR'], [500e12, 'VIS'], [1e15, 'UV'], [1e20, 'X'],
  ])('%s Hz cae en %s', (hz, id) => {
    expect(idAt(hz)).toBe(id);
  });
});

describe('Preguntas rápidas del cuadro', () => {
  it('son al menos 8, con IDs únicos, respuesta válida y opciones distintas', () => {
    expect(SPECTRUM_DRILL_QUESTIONS.length).toBeGreaterThanOrEqual(8);
    expect(new Set(SPECTRUM_DRILL_QUESTIONS.map((q) => q.id)).size).toBe(SPECTRUM_DRILL_QUESTIONS.length);
    for (const q of SPECTRUM_DRILL_QUESTIONS) {
      expect(new Set(q.options).size, q.id).toBe(q.options.length);
      expect(q.options[q.correctIndex], q.id).toBeDefined();
      expect(() => spectrumBandById(q.bandId)).not.toThrow();
    }
  });

  it('cubren rango, λ, designación, propagación y antena', () => {
    expect(new Set(SPECTRUM_DRILL_QUESTIONS.map((q) => q.category))).toEqual(new Set(['rango', 'longitud', 'designacion', 'propagacion', 'antena']));
  });
});
