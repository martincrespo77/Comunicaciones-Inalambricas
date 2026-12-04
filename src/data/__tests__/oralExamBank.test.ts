import { describe, expect, it } from 'vitest';
import { drawExamBolillas, evaluateBlindBoardAttempt, evaluateOralResponse, normalizeOralText, selectQuestionsForBolillas, type ExamUnit } from '../../domain/exam/oralExam';
import { COURSE_ASSETS } from '../courseAssets';
import {
  BLIND_BOARDS,
  BLIND_BOARD_VIEWBOX,
  EXAM_BOLILLAS,
  ORAL_EXAM_QUESTIONS,
  ORAL_EXAM_SOURCE_DOC,
  ORAL_MISSIONS,
  ORAL_MISSION_IDS,
  QUESTIONS_PER_BOLILLA,
  drilledUnits,
  findOralQuestion,
  initialOralState,
  isStrongDefense,
  resetOralSection,
  type OralSimulatorState,
} from '../oralExamBank';

const UNITS: readonly ExamUnit[] = [1, 2, 3, 4];
const ASSET_IDS = new Set(COURSE_ASSETS.map((a) => a.id));
const mission = (id: string) => {
  const m = ORAL_MISSIONS.find((x) => x.id === id);
  if (!m) throw new Error(`misión ${id} inexistente`);
  return m;
};
const answerOf = (id: string) => {
  const q = findOralQuestion(id);
  if (!q) throw new Error(`pregunta ${id} inexistente`);
  return q;
};

describe('Banco Real 2017–2025', () => {
  it('cita las fuentes del curso', () => {
    expect(ORAL_EXAM_SOURCE_DOC).toMatch(/Parciales 2017\/2022\/2025, Guía 2021, Apuntes de clase U1–U4, Telepuerto 602 y CABFRA 2016/);
  });

  it('tiene ≥ 64 preguntas con IDs únicos, ≥ 16 por unidad y ≥ 8 por bolilla', () => {
    expect(ORAL_EXAM_QUESTIONS.length).toBeGreaterThanOrEqual(64);
    expect(new Set(ORAL_EXAM_QUESTIONS.map((q) => q.id)).size).toBe(ORAL_EXAM_QUESTIONS.length);
    for (const unit of UNITS) {
      expect(ORAL_EXAM_QUESTIONS.filter((q) => q.unit === unit).length).toBeGreaterThanOrEqual(16);
    }
    for (const b of EXAM_BOLILLAS) {
      expect(ORAL_EXAM_QUESTIONS.filter((q) => q.bolillaId === b.id).length).toBeGreaterThanOrEqual(8);
    }
  });

  it('cada pregunta pertenece a una bolilla de su misma unidad y tiene 3–4 puntos clave con palabras clave', () => {
    for (const q of ORAL_EXAM_QUESTIONS) {
      const bolilla = EXAM_BOLILLAS.find((b) => b.id === q.bolillaId);
      expect(bolilla?.unit, q.id).toBe(q.unit);
      expect(q.keyPoints.length, q.id).toBeGreaterThanOrEqual(3);
      expect(q.keyPoints.length, q.id).toBeLessThanOrEqual(4);
      expect(q.keywordGroups).toHaveLength(q.keyPoints.length);
      for (const group of q.keywordGroups) {
        expect(group.length, q.id).toBeGreaterThan(0);
        for (const term of group) expect(normalizeOralText(term).length, `${q.id}: "${term}"`).toBeGreaterThan(0);
      }
      expect(q.prompt.trim().length).toBeGreaterThan(10);
      expect(q.modelAnswer.trim().length, q.id).toBeGreaterThan(80);
      expect(q.sourceTag.trim().length).toBeGreaterThan(0);
    }
  });

  it('suma 73 preguntas con las 3 del cuadro VLF–EHF y antenas en la Bolilla 1, con modelo al 100 %', () => {
    expect(ORAL_EXAM_QUESTIONS).toHaveLength(73);
    for (const id of ['b1-cuadro-bandas', 'b1-antenas-banda', 'b1-lambda-antena']) {
      const q = answerOf(id);
      expect([q.unit, q.bolillaId]).toEqual([1, 1]);
      expect(evaluateOralResponse(q, q.modelAnswer).coveragePercent, id).toBe(100);
    }
  });

  it('cubre los cuatro tipos de pregunta y regulación en la Unidad 4', () => {
    const types = new Set(ORAL_EXAM_QUESTIONS.map((q) => q.type));
    expect([...types].sort()).toEqual(['calculo', 'criterio', 'regulacion', 'teoria']);
    expect(ORAL_EXAM_QUESTIONS.filter((q) => q.unit === 4 && q.type === 'regulacion').length).toBeGreaterThanOrEqual(12);
  });

  it('solo referencia figuras existentes en COURSE_ASSETS', () => {
    const withAsset = ORAL_EXAM_QUESTIONS.filter((q) => q.relatedAssetId !== undefined);
    expect(withAsset.length).toBeGreaterThanOrEqual(15);
    for (const q of withAsset) expect(ASSET_IDS.has(q.relatedAssetId as string), `${q.id} → ${q.relatedAssetId}`).toBe(true);
  });

  it('la respuesta modelo de cada pregunta cubre al menos el 60 % de sus propios puntos clave', () => {
    for (const q of ORAL_EXAM_QUESTIONS) {
      const r = evaluateOralResponse(q, q.modelAnswer);
      expect(r.coveragePercent, `${q.id}: faltan ${r.missingKeyPoints.join(' | ')}`).toBeGreaterThanOrEqual(60);
    }
  });

  it('una respuesta vacía o fuera de tema no aprueba ninguna pregunta', () => {
    for (const q of ORAL_EXAM_QUESTIONS) {
      expect(evaluateOralResponse(q, '').grade).toBe('A_REFORZAR');
      expect(evaluateOralResponse(q, 'No sé, no estudié este tema.').grade, q.id).toBe('A_REFORZAR');
    }
  });

  it('conserva los valores de referencia de los parciales y de CLAUDE.md', () => {
    expect(answerOf('b2-factibilidad').modelAnswer).toMatch(/128,37 dB.*−92,37 dBm.*NO es factible/s);
    expect(answerOf('b2-diversidad-agua').modelAnswer).toMatch(/7,35 m.*4,90 m/s);
    expect(answerOf('b3-cno-subida').modelAnswer).toMatch(/578,6 K.*8,87 dB\/K.*103,5 dB-Hz/s);
    expect(answerOf('b3-diametro').modelAnswer).toMatch(/0,81 m/);
    expect(answerOf('b3-kepler').modelAnswer).toMatch(/42 164 km.*6378 km.*35 786 km/s);
    expect(answerOf('b4-bw-scpc').modelAnswer).toMatch(/57,6 kHz/);
    expect(answerOf('b4-bw-dvb').modelAnswer).toMatch(/2,7 MHz.*3,2 MHz/s);
    expect(answerOf('b5-cdma').modelAnswer).toMatch(/260 usuarios.*1326.*1310/s);
    expect(answerOf('b5-ci-amps').modelAnswer).toMatch(/18,66 dB.*18 dB/s);
    expect(answerOf('b5-sector-n3').modelAnswer).toMatch(/17,52 dB.*22,73 dB/s);
    expect(answerOf('b5-amps-usuarios').modelAnswer).toMatch(/59 canales/);
    expect(answerOf('b6-campo-cercano').formulaLatex).toContain('\\dfrac{\\lambda}{2\\pi}');
    expect(answerOf('b7-dec764').keyPoints).toHaveLength(4);
    expect(answerOf('b7-enacom').modelAnswer).toMatch(/Decreto 267\/2015/);
    expect(answerOf('b8-c25e').modelAnswer).toMatch(/solo atribuye MÓVIL TERRESTRE/);
    expect(answerOf('b8-c45').modelAnswer).toMatch(/secundaria/);
    expect(answerOf('b8-c57').modelAnswer).toMatch(/55,78–57 GHz y 64–66 GHz/);
  });

  it('cubre las bandas CABFRA clave C25E, C26, C32, C35, C44, C45, C46 y C57', () => {
    const tags = ORAL_EXAM_QUESTIONS.filter((q) => q.bolillaId === 8).map((q) => q.sourceTag).join(' ');
    for (const c of ['C25E', 'C26', 'C32', 'C35', 'C44', 'C45', 'C46', 'C57']) expect(tags).toContain(c);
  });
});

describe('Bolillas', () => {
  it('son 8, con IDs 1–8 y 2 por unidad en orden', () => {
    expect(EXAM_BOLILLAS.map((b) => b.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(EXAM_BOLILLAS.map((b) => b.unit)).toEqual([1, 1, 2, 2, 3, 3, 4, 4]);
    for (const b of EXAM_BOLILLAS) {
      expect(b.title.length).toBeGreaterThan(10);
      expect(b.topics.length).toBeGreaterThanOrEqual(4);
    }
    expect(EXAM_BOLILLAS[0]?.title).toBe('Ionosfera, HF y Modos de Propagación');
    expect(EXAM_BOLILLAS[7]?.title).toBe('CABFRA H1/H2 y Arbitraje Primario vs Secundario');
  });

  it('cualquier sorteo de 2 bolillas arma una mesa de 4 preguntas sin repetir', () => {
    let seed = 11;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let k = 0; k < 200; k += 1) {
      const drawn = drawExamBolillas(EXAM_BOLILLAS, random);
      expect(drawn[0]?.unit).not.toBe(drawn[1]?.unit);
      const qs = selectQuestionsForBolillas(ORAL_EXAM_QUESTIONS, drawn.map((b) => b.id), QUESTIONS_PER_BOLILLA, random);
      expect(qs).toHaveLength(4);
      expect(new Set(qs.map((q) => q.id)).size).toBe(4);
    }
  });
});

describe('Pizarrones mudos', () => {
  it('son 5 con los cinco tipos, 5–6 marcadores numerados 1..N y coordenadas dentro del viewBox', () => {
    expect(BLIND_BOARDS).toHaveLength(5);
    expect(BLIND_BOARDS.map((b) => b.kind)).toEqual(['ionosphere-hf', 'fresnel-link', 'sat-link-gt', 'cellular-cluster', 'cabfra-sheets']);
    expect(new Set(BLIND_BOARDS.map((b) => b.id)).size).toBe(5);
    const allHotspotIds = BLIND_BOARDS.flatMap((b) => b.hotspots.map((h) => h.id));
    expect(new Set(allHotspotIds).size).toBe(allHotspotIds.length);
    for (const b of BLIND_BOARDS) {
      expect(b.hotspots.length).toBeGreaterThanOrEqual(5);
      expect(b.hotspots.length).toBeLessThanOrEqual(6);
      expect(b.hotspots.map((h) => h.markerNumber)).toEqual(b.hotspots.map((_, i) => i + 1));
      for (const h of b.hotspots) {
        expect(h.x).toBeGreaterThanOrEqual(0);
        expect(h.x).toBeLessThanOrEqual(BLIND_BOARD_VIEWBOX.width);
        expect(h.y).toBeGreaterThanOrEqual(0);
        expect(h.y).toBeLessThanOrEqual(BLIND_BOARD_VIEWBOX.height);
        expect(h.label.length).toBeGreaterThan(3);
        expect(h.description.length).toBeGreaterThan(20);
        expect(h.examCue.length).toBeGreaterThan(10);
      }
      const all = Object.fromEntries(b.hotspots.map((h) => [h.id, h.id]));
      expect(evaluateBlindBoardAttempt(b, all).allCorrect).toBe(true);
    }
  });

  it('mantiene los marcadores separados para que no se superpongan', () => {
    for (const b of BLIND_BOARDS) {
      for (const [i, a] of b.hotspots.entries()) {
        for (const c of b.hotspots.slice(i + 1)) {
          expect(Math.hypot(a.x - c.x, a.y - c.y), `${a.id} / ${c.id}`).toBeGreaterThanOrEqual(26);
        }
      }
    }
  });

  it('respeta los criterios de cátedra en los marcadores', () => {
    const cue = (boardIdx: number, id: string) => BLIND_BOARDS[boardIdx]?.hotspots.find((h) => h.id === id);
    expect(cue(1, 'fr-despejamiento')?.label).toMatch(/100 % R₁ \(K = 4\/3\) \/ 30 % R₁ \(K = 4\/5\)/);
    expect(cue(2, 'sat-antena')?.label).toMatch(/η ≈ 0,85/);
    expect(cue(2, 'sat-transpondedor')?.label).toMatch(/35 786 km/);
    expect(cue(3, 'cel-sector')?.label).toMatch(/2 interferentes/);
    expect(cue(4, 'cab-primario')?.label).toMatch(/MAYÚSCULAS = primario/);
    expect(cue(4, 'cab-secundario')?.label).toMatch(/minúsculas = secundario/);
  });
});

describe('Misiones del Examen Oral', () => {
  const base = initialOralState();
  const withState = (patch: Partial<OralSimulatorState>): OralSimulatorState => ({ ...base, ...patch });

  it('son 4 con los IDs oral-* y ninguna arranca cumplida', () => {
    expect(ORAL_MISSION_IDS).toEqual(['oral-tribunal-pass', 'oral-blind-board-clear', 'oral-bank-drill', 'oral-voice-or-defense']);
    for (const m of ORAL_MISSIONS) {
      expect(m.points).toBe(25);
      expect(m.isAccomplished(m.startState())).toBe(false);
    }
  });

  it('oral-tribunal-pass exige una mesa con promedio ≥ 60 %', () => {
    const m = mission('oral-tribunal-pass');
    expect(m.isAccomplished(withState({ tribunalAverages: [59.9, 40] }))).toBe(false);
    expect(m.isAccomplished(withState({ tribunalAverages: [40, 60] }))).toBe(true);
  });

  it('oral-blind-board-clear exige 2 pizarrones distintos al 100 %', () => {
    const m = mission('oral-blind-board-clear');
    expect(m.isAccomplished(withState({ clearedBoardIds: ['board-ionosfera'] }))).toBe(false);
    expect(m.isAccomplished(withState({ clearedBoardIds: ['board-ionosfera', 'board-cabfra'] }))).toBe(true);
  });

  it('oral-bank-drill exige 4 preguntas de al menos 2 unidades', () => {
    const m = mission('oral-bank-drill');
    const u1 = ORAL_EXAM_QUESTIONS.filter((q) => q.unit === 1).slice(0, 4).map((q) => q.id);
    expect(m.isAccomplished(withState({ drilledQuestionIds: u1 }))).toBe(false);
    expect(drilledUnits(withState({ drilledQuestionIds: u1 }))).toEqual([1]);
    const mixed = [...u1.slice(0, 3), 'b8-c45'];
    expect(drilledUnits(withState({ drilledQuestionIds: mixed }))).toEqual([1, 4]);
    expect(m.isAccomplished(withState({ drilledQuestionIds: mixed }))).toBe(true);
    expect(m.isAccomplished(withState({ drilledQuestionIds: ['b8-c45', 'b1-capas', 'x', 'y'] }))).toBe(true);
  });

  it('oral-voice-or-defense acepta respuesta + autoevaluación o ≥ 80 %', () => {
    const m = mission('oral-voice-or-defense');
    const attempt = { questionId: 'b1-capas', hasResponse: true, usedVoice: false, selfCheckedCount: 0, coveragePercent: 75 };
    expect(isStrongDefense(attempt)).toBe(false);
    expect(isStrongDefense({ ...attempt, hasResponse: false, selfCheckedCount: 2 })).toBe(false);
    expect(isStrongDefense({ ...attempt, selfCheckedCount: 1 })).toBe(true);
    expect(isStrongDefense({ ...attempt, hasResponse: false, coveragePercent: 80 })).toBe(true);
    expect(m.isAccomplished(withState({ defenses: [attempt] }))).toBe(false);
    expect(m.isAccomplished(withState({ defenses: [attempt, { ...attempt, usedVoice: true, selfCheckedCount: 1 }] }))).toBe(true);
  });

  it('resetOralSection limpia solo la sección pedida y la enfoca', () => {
    const full = withState({ tribunalAverages: [70], clearedBoardIds: ['board-fresnel'], drilledQuestionIds: ['b1-capas'], defenses: [] });
    expect(resetOralSection(full, 'board')).toEqual({ ...full, clearedBoardIds: [], focus: 'board' });
    expect(resetOralSection(full, 'tribunal')).toEqual({ ...full, tribunalAverages: [], focus: 'tribunal' });
    expect(resetOralSection(full, 'bank')).toMatchObject({ drilledQuestionIds: [], defenses: [], tribunalAverages: [70], focus: 'bank' });
  });
});
