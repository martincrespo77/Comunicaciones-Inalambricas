/**
 * Unidad 1 — Cuadro del espectro electromagnético (`1.1 espesctro electromagnetico.pdf`).
 * Tipos e invariantes puros: las filas del cuadro viven en `data/spectrumTableData.ts`.
 */
import { SPEED_OF_LIGHT_M_S } from './constants';
import { assertPositive } from './errors';

export type SpectrumBandId =
  | 'ELF' | 'VLF' | 'LF' | 'MF' | 'HF' | 'VHF' | 'UHF' | 'SHF' | 'EHF' | 'SUBMM' | 'IR' | 'VIS' | 'UV' | 'X';

export interface SpectrumBandSpec {
  readonly id: SpectrumBandId;
  readonly acronym: string;
  readonly englishName: string;
  readonly spanishName: string;
  /** `true` para las bandas del recuadro "ondas de radio" del cuadro de cátedra (LF a EHF). */
  readonly isRadioWave: boolean;
  /** Límite inferior [Hz], incluido (0 en ELF). */
  readonly minHz: number;
  /** Límite superior [Hz], excluido salvo en la última banda. */
  readonly maxHz: number;
  readonly frequencyLabel: string;
  readonly wavelengthLabel: string;
  /** Designación métrica del cuadro (`'—'` donde el cuadro la deja vacía). */
  readonly metricDesignation: string;
  readonly propagationMode: string;
  readonly typicalUses: string;
  readonly antennaTypes: readonly string[];
  /** Por qué esas antenas, según λ = c / f. */
  readonly antennaPhysicsNote: string;
  readonly examTip: string;
  /** Diferencia entre lo impreso en el cuadro y la física (fe de erratas). */
  readonly erratumNote?: string;
}

/** λ = c / f [m], con f en Hz. */
export function wavelengthMetersFromHz(freqHz: number): number {
  assertPositive('freqHz', freqHz, 'Hz');
  return SPEED_OF_LIGHT_M_S / freqHz;
}

/** Largo eléctrico de un dipolo de media onda, λ/2 [m] (sin factor de acortamiento). */
export function halfWaveDipoleMetersFromHz(freqHz: number): number {
  return wavelengthMetersFromHz(freqHz) / 2;
}

/**
 * Banda que contiene `freqHz`. Los intervalos son `[minHz, maxHz)`: un límite compartido pertenece
 * a la banda superior (3 GHz es SHF). El tope absoluto del cuadro se incluye en la última banda.
 * Devuelve `undefined` si la frecuencia queda fuera de todas las bandas.
 */
export function lookupSpectrumBandByHz(bands: readonly SpectrumBandSpec[], freqHz: number): SpectrumBandSpec | undefined {
  assertPositive('freqHz', freqHz, 'Hz');
  return bands.find((b) => freqHz >= b.minHz && freqHz < b.maxHz) ?? bands.find((b) => freqHz === b.maxHz);
}

interface WavelengthScale {
  readonly unitM: number;
  readonly unit: string;
}

const NANOMETRE: WavelengthScale = { unitM: 1e-9, unit: 'nm' };

/** Escalas de mayor a menor; cada una se usa desde su propia unidad en adelante. */
const WAVELENGTH_SCALES: readonly WavelengthScale[] = [
  { unitM: 1e3, unit: 'km' },
  { unitM: 1, unit: 'm' },
  { unitM: 1e-2, unit: 'cm' },
  { unitM: 1e-3, unit: 'mm' },
  { unitM: 1e-6, unit: 'μm' },
];

/** Longitud de onda en la unidad legible según su magnitud (km, m, cm, mm, μm o nm), formato es-AR. */
export function formatWavelengthHuman(wavelengthM: number): string {
  assertPositive('wavelengthM', wavelengthM, 'm');
  // Tolerancia relativa para que 0,999999999 m (binario) no se muestre como 100 cm.
  const scale = WAVELENGTH_SCALES.find((s) => wavelengthM >= s.unitM * (1 - 1e-9)) ?? NANOMETRE;
  const value = wavelengthM / scale.unitM;
  return `${value.toLocaleString('es-AR', { maximumSignificantDigits: 4 })} ${scale.unit}`;
}
