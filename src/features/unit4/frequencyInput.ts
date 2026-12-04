export type FrequencyUnit = 'kHz' | 'MHz' | 'GHz';

export const FREQUENCY_UNITS: readonly FrequencyUnit[] = ['kHz', 'MHz', 'GHz'];

const TO_MHZ: Readonly<Record<FrequencyUnit, (value: number) => number>> = {
  kHz: (v) => v / 1000,
  MHz: (v) => v,
  GHz: (v) => v * 1000,
};

/** Convierte el texto del buscador (admite coma decimal) a MHz; texto no numérico → `NaN`. */
export function parseFrequencyMHz(text: string, unit: FrequencyUnit): number {
  const normalized = text.trim().replace(',', '.');
  return /^-?\d+(\.\d+)?$/.test(normalized) ? TO_MHZ[unit](Number(normalized)) : Number.NaN;
}
