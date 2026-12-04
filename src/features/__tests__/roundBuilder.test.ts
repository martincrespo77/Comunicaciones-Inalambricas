import { RECOGNITION_CHALLENGES } from '../../data/recognitionChallenges';
import { ROUND_SIZE, buildRound, identityOrder, shuffle } from '../challenge/roundBuilder';

function seeded(seed: number) {
  let x = seed;
  return () => {
    x = (x * 1_103_515_245 + 12_345) % 2 ** 31;
    return x / 2 ** 31;
  };
}

describe('roundBuilder', () => {
  it('arma rondas de 16 casos distintos sin mutar el catálogo', () => {
    const before = RECOGNITION_CHALLENGES.map((c) => c.id);
    const round = buildRound(RECOGNITION_CHALLENGES, seeded(7));
    expect(round).toHaveLength(ROUND_SIZE);
    expect(new Set(round.map((c) => c.id)).size).toBe(ROUND_SIZE);
    expect(RECOGNITION_CHALLENGES.map((c) => c.id)).toEqual(before);
  });

  it('mezcla las opciones conservando exactamente una correcta', () => {
    for (const c of buildRound(RECOGNITION_CHALLENGES, seeded(42))) {
      expect(c.options).toHaveLength(4);
      expect(c.options.filter((o) => o.isCorrect)).toHaveLength(1);
    }
  });

  it('identityOrder es determinista (orden del catálogo)', () => {
    expect(buildRound(RECOGNITION_CHALLENGES, identityOrder).map((c) => c.id)).toEqual(
      RECOGNITION_CHALLENGES.slice(0, ROUND_SIZE).map((c) => c.id),
    );
  });

  it('shuffle es una permutación y tolera un RNG que devuelve 1', () => {
    const items = [1, 2, 3, 4, 5];
    expect([...shuffle(items, () => 1)].sort()).toEqual(items);
    expect([...shuffle(items, seeded(3))].sort()).toEqual(items);
  });
});
