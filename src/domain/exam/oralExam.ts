/**
 * Dominio puro del Simulador de Examen Oral Final (Paquete 6).
 *
 * Modela el sorteo de bolillas del final FIE (2 bolillas de unidades distintas), la selección de
 * preguntas, la rúbrica automática por puntos clave (palabras clave normalizadas + autoevaluación)
 * y la corrección de los pizarrones mudos. Sin React, DOM ni datos curados: todo se inyecta.
 */
import { PhysicsDomainError } from '../physics/errors';

export type ExamUnit = 1 | 2 | 3 | 4;

export type OralQuestionType = 'teoria' | 'calculo' | 'criterio' | 'regulacion';

export interface OralQuestion {
  readonly id: string;
  readonly unit: ExamUnit;
  readonly bolillaId: number;
  /** Fuente real de la pregunta (p. ej. `'Parcial 2017 #6'`, `'Guía 2021'`, `'CABFRA 2016'`). */
  readonly sourceTag: string;
  readonly type: OralQuestionType;
  readonly prompt: string;
  readonly keyPoints: readonly string[];
  /** Un grupo de términos/sinónimos por cada `keyPoint` (mismo largo que `keyPoints`). */
  readonly keywordGroups: readonly (readonly string[])[];
  readonly modelAnswer: string;
  readonly formulaLatex?: string;
  readonly relatedAssetId?: string;
}

export interface Bolilla {
  readonly id: number;
  readonly unit: ExamUnit;
  readonly title: string;
  readonly subtitle: string;
  readonly topics: readonly string[];
}

export type BlindBoardKind = 'ionosphere-hf' | 'fresnel-link' | 'sat-link-gt' | 'cellular-cluster' | 'cabfra-sheets';

export interface BlindBoardHotspot {
  readonly id: string;
  readonly markerNumber: number;
  readonly label: string;
  /** Coordenadas del marcador en el viewBox del pizarrón (0 0 640 360). */
  readonly x: number;
  readonly y: number;
  readonly description: string;
  /** Qué decirle al tribunal al señalar esta parte. */
  readonly examCue: string;
}

export interface BlindBoardDiagram {
  readonly id: string;
  readonly unit: ExamUnit;
  readonly title: string;
  readonly subtitle: string;
  readonly kind: BlindBoardKind;
  readonly hotspots: readonly BlindBoardHotspot[];
}

export type OralRubricGrade = 'PROMOCIONADO' | 'APROBADO' | 'A_REFORZAR';

export interface OralEvaluationResult {
  readonly matchedIndices: readonly number[];
  readonly missingKeyPoints: readonly string[];
  /** Cobertura de puntos clave en % (redondeada a 1 decimal). */
  readonly coveragePercent: number;
  readonly grade: OralRubricGrade;
}

export interface TribunalScore {
  readonly averagePercent: number;
  readonly finalGrade: OralRubricGrade;
  /** Respuestas con veredicto distinto de `A_REFORZAR`. */
  readonly passedCount: number;
  readonly totalCount: number;
}

export interface BlindBoardAttemptResult {
  readonly correctIds: readonly string[];
  readonly incorrectIds: readonly string[];
  readonly scorePercent: number;
  readonly allCorrect: boolean;
}

/** Umbral de promoción (≥ 80 %) y de aprobación (≥ 60 %) de la rúbrica oral. */
export const PROMOTION_THRESHOLD_PERCENT = 80;
export const PASS_THRESHOLD_PERCENT = 60;

/** Términos de al menos este largo (normalizados) coinciden también como prefijo de palabra. */
const PREFIX_MATCH_MIN_LENGTH = 5;

/**
 * Índice uniforme en `[0, n)` a partir de una fuente aleatoria inyectada. Acota valores fuera de
 * `[0, 1)` (p. ej. un mock que devuelve 1) para no salir del arreglo.
 */
function pickIndex(random: () => number, n: number): number {
  const r = random();
  const safe = Number.isFinite(r) ? Math.min(Math.max(r, 0), 1) : 0;
  return Math.min(n - 1, Math.floor(safe * n));
}

/** Toma `count` elementos distintos con un Fisher–Yates parcial (determinista para un `random` dado). */
function takeRandom<T>(items: readonly T[], count: number, random: () => number): T[] {
  const pool = [...items];
  const picked: T[] = [];
  while (picked.length < count && pool.length > 0) {
    const [item] = pool.splice(pickIndex(random, pool.length), 1);
    picked.push(item as T);
  }
  return picked;
}

/**
 * Sortea `count` bolillas distintas del catálogo con la fuente aleatoria inyectada.
 *
 * Regla del final FIE: si `count === 2` y el catálogo tiene al menos 2 unidades distintas, la
 * segunda bolilla se sortea solo entre las de otra unidad (garantiza unidades distintas).
 *
 * @throws PhysicsDomainError si `count` no es entero o no está en `[1, bolillas.length]`.
 */
export function drawExamBolillas(bolillas: readonly Bolilla[], random: () => number, count = 2): readonly Bolilla[] {
  if (!Number.isInteger(count) || count < 1) {
    throw new PhysicsDomainError('count', 'debe ser un entero >= 1', count);
  }
  if (count > bolillas.length) {
    throw new PhysicsDomainError('count', `debe ser <= la cantidad de bolillas (${bolillas.length})`, count);
  }
  const distinctUnits = new Set(bolillas.map((b) => b.unit)).size;
  if (count === 2 && distinctUnits >= 2) {
    const first = bolillas[pickIndex(random, bolillas.length)] as Bolilla;
    const others = bolillas.filter((b) => b.unit !== first.unit);
    const second = others[pickIndex(random, others.length)] as Bolilla;
    return [first, second];
  }
  return takeRandom(bolillas, count, random);
}

/**
 * Selecciona hasta `perBolilla` preguntas al azar de cada bolilla, en el orden de `bolillaIds` y
 * sin repetir IDs de pregunta (si una bolilla tiene menos preguntas, devuelve las que haya).
 *
 * @throws PhysicsDomainError si `perBolilla` no es un entero >= 1.
 */
export function selectQuestionsForBolillas(
  questions: readonly OralQuestion[],
  bolillaIds: readonly number[],
  perBolilla: number,
  random: () => number,
): readonly OralQuestion[] {
  if (!Number.isInteger(perBolilla) || perBolilla < 1) {
    throw new PhysicsDomainError('perBolilla', 'debe ser un entero >= 1', perBolilla);
  }
  const chosen: OralQuestion[] = [];
  const usedIds = new Set<string>();
  for (const bolillaId of bolillaIds) {
    const candidates = questions.filter((q) => q.bolillaId === bolillaId && !usedIds.has(q.id));
    const uniqueCandidates = candidates.filter((q, i) => candidates.findIndex((c) => c.id === q.id) === i);
    for (const q of takeRandom(uniqueCandidates, perBolilla, random)) {
      usedIds.add(q.id);
      chosen.push(q);
    }
  }
  return chosen;
}

/**
 * Normaliza texto oral para comparar palabras clave: minúsculas (`es-AR`), sin diacríticos (NFD),
 * todo lo que no sea letra, dígito o `/` pasa a espacio y se colapsan los espacios.
 * Así `"Relación C/I: 18,0 dB"` → `"relacion c/i 18 0 db"` (la coma y el punto decimal separan
 * los dígitos de la misma forma en la respuesta y en el término).
 */
export function normalizeOralText(text: string): string {
  return text
    .toLocaleLowerCase('es-AR')
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .replace(/[^\p{L}\p{N}/]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * ¿Aparece `term` (ya normalizado) en `haystack` (normalizado y rodeado de espacios)?
 * Si la última palabra del término es corta (< 5 caracteres) se exige palabra/frase completa para
 * evitar falsos positivos (`"capa d"` no coincide con `"capa dominante"`); si es larga se admite
 * coincidencia de prefijo de palabra (`"difraccion"` cubre `"difracciones"`).
 */
function containsTerm(paddedHaystack: string, term: string): boolean {
  if (term.length === 0) return false;
  const lastWord = term.slice(term.lastIndexOf(' ') + 1);
  if (lastWord.length >= PREFIX_MATCH_MIN_LENGTH) return paddedHaystack.includes(` ${term}`);
  return paddedHaystack.includes(` ${term} `);
}

/** Veredicto de la rúbrica oral: ≥ 80 % promociona, ≥ 60 % aprueba, si no hay que reforzar. */
export function gradeFromPercent(percent: number): OralRubricGrade {
  if (percent >= PROMOTION_THRESHOLD_PERCENT) return 'PROMOCIONADO';
  if (percent >= PASS_THRESHOLD_PERCENT) return 'APROBADO';
  return 'A_REFORZAR';
}

const roundToTenth = (v: number) => Math.round(v * 10) / 10;

/**
 * Evalúa una respuesta oral contra los puntos clave de la pregunta. El punto `i` queda cubierto si
 * el alumno lo marcó en la autoevaluación (`selfCheckedIndices`) o si la respuesta contiene alguno
 * de los términos de `keywordGroups[i]` (comparación sobre texto normalizado).
 *
 * @throws PhysicsDomainError si la pregunta no tiene puntos clave, si `keywordGroups` no tiene el
 *   mismo largo que `keyPoints` o si un índice autoevaluado está fuera de rango.
 */
export function evaluateOralResponse(
  question: OralQuestion,
  userResponse: string,
  selfCheckedIndices: readonly number[] = [],
): OralEvaluationResult {
  const total = question.keyPoints.length;
  if (total === 0) {
    throw new PhysicsDomainError('question.keyPoints', 'debe tener al menos 1 punto clave', total);
  }
  if (question.keywordGroups.length !== total) {
    throw new PhysicsDomainError('question.keywordGroups', `debe tener el mismo largo que keyPoints (${total})`, question.keywordGroups.length);
  }
  for (const i of selfCheckedIndices) {
    if (!Number.isInteger(i) || i < 0 || i >= total) {
      throw new PhysicsDomainError('selfCheckedIndices', `deben ser enteros en [0, ${total - 1}]`, i);
    }
  }
  const padded = ` ${normalizeOralText(userResponse)} `;
  const selfChecked = new Set(selfCheckedIndices);
  const matchedIndices: number[] = [];
  const missingKeyPoints: string[] = [];
  question.keyPoints.forEach((point, i) => {
    const group = question.keywordGroups[i] ?? [];
    const covered = selfChecked.has(i) || group.some((term) => containsTerm(padded, normalizeOralText(term)));
    if (covered) matchedIndices.push(i);
    else missingKeyPoints.push(point);
  });
  const coveragePercent = roundToTenth((matchedIndices.length / total) * 100);
  return { matchedIndices, missingKeyPoints, coveragePercent, grade: gradeFromPercent(coveragePercent) };
}

/**
 * Nota del tribunal: promedio de coberturas, veredicto sobre ese promedio y cantidad de respuestas
 * aprobadas. Una mesa sin evaluaciones da `0 %` y `A_REFORZAR`.
 */
export function computeTribunalScore(evaluations: readonly OralEvaluationResult[]): TribunalScore {
  const totalCount = evaluations.length;
  if (totalCount === 0) return { averagePercent: 0, finalGrade: 'A_REFORZAR', passedCount: 0, totalCount: 0 };
  const averagePercent = roundToTenth(evaluations.reduce((acc, e) => acc + e.coveragePercent, 0) / totalCount);
  return {
    averagePercent,
    finalGrade: gradeFromPercent(averagePercent),
    passedCount: evaluations.filter((e) => e.grade !== 'A_REFORZAR').length,
    totalCount,
  };
}

/**
 * Corrige un intento de pizarrón mudo: cada marcador es correcto si se le asignó su propio
 * concepto (`assignments[hotspot.id] === hotspot.id`); los sin asignar cuentan como incorrectos.
 *
 * @throws PhysicsDomainError si el pizarrón no tiene marcadores.
 */
export function evaluateBlindBoardAttempt(
  board: BlindBoardDiagram,
  assignments: Readonly<Record<string, string | undefined>>,
): BlindBoardAttemptResult {
  const total = board.hotspots.length;
  if (total === 0) {
    throw new PhysicsDomainError('board.hotspots', 'debe tener al menos 1 marcador', total);
  }
  const correctIds: string[] = [];
  const incorrectIds: string[] = [];
  for (const h of board.hotspots) {
    if (Object.hasOwn(assignments, h.id) && assignments[h.id] === h.id) correctIds.push(h.id);
    else incorrectIds.push(h.id);
  }
  return {
    correctIds,
    incorrectIds,
    scorePercent: Math.round((correctIds.length / total) * 100),
    allCorrect: incorrectIds.length === 0,
  };
}
