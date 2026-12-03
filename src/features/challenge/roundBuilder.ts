import type { RecognitionChallenge } from '../../data/recognitionChallenges';

export const ROUND_SIZE = 16;

/** Generador uniforme en [0, 1) inyectable (Math.random en producción, determinista en tests). */
export type RandomSource = () => number;

/** Fisher–Yates sobre una copia: no muta el catálogo. */
export function shuffle<T>(items: readonly T[], random: RandomSource): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.min(i, Math.floor(random() * (i + 1)));
    [copy[i], copy[j]] = [copy[j] as T, copy[i] as T];
  }
  return copy;
}

/** Arma una ronda de `size` casos distintos con opciones mezcladas. */
export function buildRound(
  catalog: readonly RecognitionChallenge[],
  random: RandomSource,
  size: number = ROUND_SIZE,
): RecognitionChallenge[] {
  const count = Math.max(1, Math.min(size, catalog.length));
  return shuffle(catalog, random)
    .slice(0, count)
    .map((c) => ({ ...c, options: shuffle(c.options, random) }));
}

/** Fuente determinista: devuelve siempre el mismo valor (útil para tests reproducibles). */
export const identityOrder: RandomSource = () => 0.999999;
