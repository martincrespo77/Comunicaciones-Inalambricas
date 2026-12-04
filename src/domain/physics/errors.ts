/**
 * Error de dominio físico: se lanza cuando un parámetro queda fuera del dominio
 * válido de la magnitud (frecuencia <= 0, eficiencia fuera de (0, 1], etc.).
 */
export class PhysicsDomainError extends RangeError {
  readonly parameter: string;
  readonly received: unknown;

  constructor(parameter: string, requirement: string, received: unknown) {
    super(`${parameter} ${requirement} (recibido: ${String(received)})`);
    this.name = 'PhysicsDomainError';
    this.parameter = parameter;
    this.received = received;
  }
}

export function assertFinite(name: string, value: number): void {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new PhysicsDomainError(name, 'debe ser un número finito', value);
  }
}

export function assertPositive(name: string, value: number, unit = ''): void {
  assertFinite(name, value);
  if (value <= 0) {
    throw new PhysicsDomainError(name, `debe ser > 0${unit ? ` ${unit}` : ''}`, value);
  }
}

export function assertNonNegative(name: string, value: number, unit = ''): void {
  assertFinite(name, value);
  if (value < 0) {
    throw new PhysicsDomainError(name, `debe ser >= 0${unit ? ` ${unit}` : ''}`, value);
  }
}

/** Valida `min < value <= max` (intervalo semiabierto, típico de eficiencias y FEC). */
export function assertInHalfOpenRange(name: string, value: number, min: number, max: number): void {
  assertFinite(name, value);
  if (value <= min || value > max) {
    throw new PhysicsDomainError(name, `debe estar en (${min}, ${max}]`, value);
  }
}

/** Valida `min <= value <= max`. */
export function assertInClosedRange(name: string, value: number, min: number, max: number, unit = ''): void {
  assertFinite(name, value);
  if (value < min || value > max) {
    throw new PhysicsDomainError(name, `debe estar en [${min}, ${max}]${unit ? ` ${unit}` : ''}`, value);
  }
}

/** Valida `min <= value < max`. */
export function assertInRightOpenRange(name: string, value: number, min: number, max: number, unit = ''): void {
  assertFinite(name, value);
  if (value < min || value >= max) {
    throw new PhysicsDomainError(name, `debe estar en [${min}, ${max})${unit ? ` ${unit}` : ''}`, value);
  }
}
