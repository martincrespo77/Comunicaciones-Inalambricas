import { describe, expect, it } from 'vitest';
import { PhysicsDomainError } from '../../physics/errors';
import {
  computeTribunalScore,
  drawExamBolillas,
  evaluateBlindBoardAttempt,
  evaluateOralResponse,
  gradeFromPercent,
  normalizeOralText,
  selectQuestionsForBolillas,
  type BlindBoardDiagram,
  type Bolilla,
  type ExamUnit,
  type OralEvaluationResult,
  type OralQuestion,
} from '../oralExam';

const bolilla = (id: number, unit: ExamUnit): Bolilla => ({ id, unit, title: `B${id}`, subtitle: '', topics: [] });
const CATALOG: readonly Bolilla[] = [bolilla(1, 1), bolilla(2, 1), bolilla(3, 2), bolilla(4, 2), bolilla(5, 3), bolilla(6, 3), bolilla(7, 4), bolilla(8, 4)];

/** Fuente determinista que devuelve la secuencia dada en ciclo. */
const seq = (...values: number[]) => {
  let i = 0;
  return () => values[i++ % values.length] as number;
};

/** Generador congruencial lineal reproducible para barridos. */
function lcg(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

const question = (id: string, bolillaId: number, overrides: Partial<OralQuestion> = {}): OralQuestion => ({
  id,
  unit: 1,
  bolillaId,
  sourceTag: 'Parcial 2017 #6',
  type: 'teoria',
  prompt: '¿?',
  keyPoints: ['Difracción', 'Refracción', 'Reflexión', 'Absorción'],
  keywordGroups: [['difraccion'], ['refraccion', 'se curva'], ['reflexion', 'rebota'], ['absorcion', 'absorbe']],
  modelAnswer: '',
  ...overrides,
});

describe('drawExamBolillas', () => {
  it('sortea 2 bolillas de unidades distintas aunque el azar apunte a la misma unidad', () => {
    // 0 → bolilla 1 (U1); 0 en el subconjunto de otras unidades → bolilla 3 (U2), nunca la 2 (U1).
    const drawn = drawExamBolillas(CATALOG, seq(0, 0));
    expect(drawn.map((b) => b.id)).toEqual([1, 3]);
    expect(drawn[0]?.unit).not.toBe(drawn[1]?.unit);
  });

  it('es determinista para la misma secuencia y respeta la regla en 500 sorteos', () => {
    expect(drawExamBolillas(CATALOG, seq(0.5, 0.9))).toEqual(drawExamBolillas(CATALOG, seq(0.5, 0.9)));
    const rnd = lcg(42);
    const seen = new Set<number>();
    for (let k = 0; k < 500; k += 1) {
      const [a, b] = drawExamBolillas(CATALOG, rnd);
      expect(a?.unit).not.toBe(b?.unit);
      expect(a?.id).not.toBe(b?.id);
      seen.add(a?.id ?? -1).add(b?.id ?? -1);
    }
    expect(seen.size).toBe(8);
  });

  it('acota valores del azar fuera de [0, 1)', () => {
    const drawn = drawExamBolillas(CATALOG, seq(1, 1));
    expect(drawn.map((b) => b.id)).toEqual([8, 6]);
    expect(drawExamBolillas(CATALOG, seq(-3, Number.NaN)).map((b) => b.id)).toEqual([1, 3]);
  });

  it('con una sola unidad o count ≠ 2 devuelve bolillas distintas sin exigir unidades', () => {
    const sameUnit = [bolilla(1, 1), bolilla(2, 1)];
    expect(drawExamBolillas(sameUnit, seq(0)).map((b) => b.id)).toEqual([1, 2]);
    const three = drawExamBolillas(CATALOG, lcg(7), 3);
    expect(new Set(three.map((b) => b.id)).size).toBe(3);
    expect(drawExamBolillas(CATALOG, lcg(1), 8)).toHaveLength(8);
    expect(drawExamBolillas(CATALOG, seq(0.99), 1).map((b) => b.id)).toEqual([8]);
  });

  it('rechaza count inválido con PhysicsDomainError', () => {
    for (const bad of [0, -1, 1.5, Number.NaN, 9]) {
      expect(() => drawExamBolillas(CATALOG, seq(0), bad)).toThrow(PhysicsDomainError);
    }
    expect(() => drawExamBolillas([], seq(0), 1)).toThrow(/count debe ser <= la cantidad de bolillas \(0\)/);
    expect(() => drawExamBolillas(CATALOG, seq(0), 0)).toThrow(/count debe ser un entero >= 1/);
  });
});

describe('selectQuestionsForBolillas', () => {
  const bank = [question('a1', 1), question('a2', 1), question('a3', 1), question('b1', 3), question('b2', 3), question('c1', 5)];

  it('elige hasta perBolilla preguntas por bolilla, en el orden pedido', () => {
    const chosen = selectQuestionsForBolillas(bank, [3, 1], 2, seq(0));
    expect(chosen.map((q) => q.id)).toEqual(['b1', 'b2', 'a1', 'a2']);
    const random = selectQuestionsForBolillas(bank, [1, 3], 2, lcg(3));
    expect(random.slice(0, 2).every((q) => q.bolillaId === 1)).toBe(true);
    expect(random.slice(2).every((q) => q.bolillaId === 3)).toBe(true);
  });

  it('no duplica IDs aunque se repita la bolilla o el banco tenga IDs repetidos', () => {
    const withDup = [...bank, question('a1', 1)];
    const chosen = selectQuestionsForBolillas(withDup, [1, 1], 3, lcg(9));
    expect(chosen).toHaveLength(3);
    expect(new Set(chosen.map((q) => q.id)).size).toBe(3);
  });

  it('devuelve las disponibles si la bolilla tiene menos preguntas y nada si no existe', () => {
    expect(selectQuestionsForBolillas(bank, [5], 4, seq(0)).map((q) => q.id)).toEqual(['c1']);
    expect(selectQuestionsForBolillas(bank, [99], 2, seq(0))).toEqual([]);
  });

  it('rechaza perBolilla < 1 o no entero', () => {
    expect(() => selectQuestionsForBolillas(bank, [1], 0, seq(0))).toThrow(PhysicsDomainError);
    expect(() => selectQuestionsForBolillas(bank, [1], 1.5, seq(0))).toThrow(/perBolilla debe ser un entero >= 1/);
  });
});

describe('normalizeOralText', () => {
  it('pasa a minúsculas y quita tildes, diéresis y eñes', () => {
    expect(normalizeOralText('REFRACCIÓN Difracción Pingüino Señal')).toBe('refraccion difraccion pinguino senal');
  });

  it('separa puntuación, conserva dígitos y la barra de magnitudes', () => {
    expect(normalizeOralText('  Relación C/I:   18,0 dB  (AMPS).')).toBe('relacion c/i 18 0 db amps');
    expect(normalizeOralText('G/T = 8,87 dB/K')).toBe('g/t 8 87 db/k');
    expect(normalizeOralText('128.37')).toBe(normalizeOralText('128,37'));
  });

  it('conserva letras griegas y devuelve vacío para solo símbolos', () => {
    expect(normalizeOralText('Δh = λ·d/(4·h)')).toBe('δh λ d/ 4 h');
    expect(normalizeOralText('¡¿...?!')).toBe('');
  });
});

describe('evaluateOralResponse', () => {
  const q = question('p', 1);

  it('detecta palabras clave sin importar tildes ni mayúsculas', () => {
    const r = evaluateOralResponse(q, 'Hay DIFRACCIÓN en los bordes, el haz se curva por refracción y rebota en el suelo.');
    expect(r.matchedIndices).toEqual([0, 1, 2]);
    expect(r.missingKeyPoints).toEqual(['Absorción']);
    expect(r.coveragePercent).toBe(75);
    expect(r.grade).toBe('APROBADO');
  });

  it('suma la autoevaluación a las palabras clave y promociona con ≥ 80 %', () => {
    const r = evaluateOralResponse(q, 'difracción, refracción y reflexión', [3]);
    expect(r.matchedIndices).toEqual([0, 1, 2, 3]);
    expect(r.coveragePercent).toBe(100);
    expect(r.grade).toBe('PROMOCIONADO');
    expect(evaluateOralResponse(q, '', [0, 0, 1]).matchedIndices).toEqual([0, 1]);
  });

  it('respuesta vacía o fuera de tema queda A_REFORZAR', () => {
    const r = evaluateOralResponse(q, 'No me acuerdo');
    expect(r.matchedIndices).toEqual([]);
    expect(r.coveragePercent).toBe(0);
    expect(r.grade).toBe('A_REFORZAR');
  });

  it('los términos cortos exigen palabra completa y los largos admiten prefijo', () => {
    const shortQ = question('s', 1, { keyPoints: ['Capa D', 'Difracción', 'C/I'], keywordGroups: [['capa d'], ['difraccion'], ['c/i']] });
    expect(evaluateOralResponse(shortQ, 'la capa dominante').matchedIndices).toEqual([]);
    expect(evaluateOralResponse(shortQ, 'la capa D absorbe').matchedIndices).toEqual([0]);
    expect(evaluateOralResponse(shortQ, 'hay difracciones; la C/I mejora').matchedIndices).toEqual([1, 2]);
    expect(evaluateOralResponse(shortQ, 'cinco interferentes').matchedIndices).toEqual([]);
  });

  it('reconoce valores numéricos con coma o punto decimal', () => {
    const numQ = question('n', 1, { keyPoints: ['A0 = 128,37 dB', 'No factible', 'Déficit 22 dB'], keywordGroups: [['128,37'], ['no es factible', 'no factible'], ['22 db', '22,37']] });
    const r = evaluateOralResponse(numQ, 'A0 = 128.37 dB, Pr = -92,37 dBm: el enlace NO es factible, faltan 22,37 dB.');
    expect(r.matchedIndices).toEqual([0, 1, 2]);
    expect(r.grade).toBe('PROMOCIONADO');
  });

  it('valida la estructura de la pregunta y los índices autoevaluados', () => {
    expect(() => evaluateOralResponse(question('x', 1, { keyPoints: [], keywordGroups: [] }), 'a')).toThrow(PhysicsDomainError);
    expect(() => evaluateOralResponse(question('x', 1, { keywordGroups: [['a']] }), 'a')).toThrow(/keywordGroups debe tener el mismo largo que keyPoints \(4\)/);
    expect(() => evaluateOralResponse(q, 'a', [4])).toThrow(/selfCheckedIndices/);
    expect(() => evaluateOralResponse(q, 'a', [-1])).toThrow(PhysicsDomainError);
    expect(() => evaluateOralResponse(q, 'a', [0.5])).toThrow(PhysicsDomainError);
  });

  it('redondea la cobertura a un decimal (2 de 3 = 66,7 %)', () => {
    const three = question('t', 1, { keyPoints: ['a', 'b', 'c'], keywordGroups: [['alfa'], ['beta'], ['gamma']] });
    const r = evaluateOralResponse(three, 'alfa beta');
    expect(r.coveragePercent).toBe(66.7);
    expect(r.grade).toBe('APROBADO');
  });
});

describe('gradeFromPercent y computeTribunalScore', () => {
  it('aplica los umbrales 80 / 60', () => {
    expect(gradeFromPercent(80)).toBe('PROMOCIONADO');
    expect(gradeFromPercent(79.9)).toBe('APROBADO');
    expect(gradeFromPercent(60)).toBe('APROBADO');
    expect(gradeFromPercent(59.9)).toBe('A_REFORZAR');
  });

  const ev = (coveragePercent: number): OralEvaluationResult => ({ matchedIndices: [], missingKeyPoints: [], coveragePercent, grade: gradeFromPercent(coveragePercent) });

  it('promedia la mesa y cuenta las respuestas aprobadas', () => {
    expect(computeTribunalScore([ev(100), ev(75), ev(50), ev(66.7)])).toEqual({ averagePercent: 72.9, finalGrade: 'APROBADO', passedCount: 3, totalCount: 4 });
    expect(computeTribunalScore([ev(100), ev(100), ev(75), ev(50)]).finalGrade).toBe('PROMOCIONADO');
    expect(computeTribunalScore([ev(25), ev(50)]).finalGrade).toBe('A_REFORZAR');
  });

  it('una mesa vacía da 0 % y A_REFORZAR', () => {
    expect(computeTribunalScore([])).toEqual({ averagePercent: 0, finalGrade: 'A_REFORZAR', passedCount: 0, totalCount: 0 });
  });
});

describe('evaluateBlindBoardAttempt', () => {
  const hotspot = (id: string, n: number) => ({ id, markerNumber: n, label: id, x: 10 * n, y: 10, description: '', examCue: '' });
  const board: BlindBoardDiagram = { id: 'b', unit: 1, title: '', subtitle: '', kind: 'ionosphere-hf', hotspots: [hotspot('d', 1), hotspot('e', 2), hotspot('f2', 3)] };

  it('corrige al 100 % cuando cada marcador recibe su concepto', () => {
    expect(evaluateBlindBoardAttempt(board, { d: 'd', e: 'e', f2: 'f2' })).toEqual({ correctIds: ['d', 'e', 'f2'], incorrectIds: [], scorePercent: 100, allCorrect: true });
  });

  it('marca errores y faltantes como incorrectos', () => {
    const r = evaluateBlindBoardAttempt(board, { d: 'e', e: 'e', f2: undefined });
    expect(r).toEqual({ correctIds: ['e'], incorrectIds: ['d', 'f2'], scorePercent: 33, allCorrect: false });
    expect(evaluateBlindBoardAttempt(board, {}).scorePercent).toBe(0);
  });

  it('ignora claves heredadas y rechaza pizarrones sin marcadores', () => {
    const proto = Object.create({ d: 'd' }) as Record<string, string>;
    expect(evaluateBlindBoardAttempt(board, proto).correctIds).toEqual([]);
    expect(() => evaluateBlindBoardAttempt({ ...board, hotspots: [] }, {})).toThrow(PhysicsDomainError);
  });
});
