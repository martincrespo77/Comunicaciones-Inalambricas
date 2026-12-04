import { RECOGNITION_CHALLENGES } from '../../data/recognitionChallenges';
import { U1_MISSION_IDS } from '../../data/unit1Scenarios';
import { U2_MISSION_IDS } from '../../data/unit2Scenarios';
import { U3_MISSION_IDS } from '../../data/unit3Scenarios';
import { TRACKED_VIEWS } from '../navigation';
import { ALL_MISSION_IDS, ORAL_MISSION_IDS, U4_MISSION_IDS } from '../progress/missionCatalog';
import {
  DEFAULT_MISSION_POINTS,
  INITIAL_PROGRESS,
  PROGRESS_STORAGE_KEY,
  ProgressStore,
  campaignProgressPercent,
  parseProgress,
  recordAnswer,
  recordMissionCompleted,
  recordRoundFinished,
  recordVisit,
} from '../progress/progressStore';
import { MemoryStorage } from './testUtils';

const KNOWN = new Set(RECOGNITION_CHALLENGES.map((c) => c.id));
const MISSIONS = new Set(U1_MISSION_IDS);

describe('progressStore', () => {
  it('datos ausentes, JSON inválido o versión desconocida → estado inicial', () => {
    expect(parseProgress(null, KNOWN)).toEqual(INITIAL_PROGRESS);
    expect(parseProgress('{no json', KNOWN)).toEqual(INITIAL_PROGRESS);
    expect(parseProgress('{"version":2,"score":50}', KNOWN)).toEqual(INITIAL_PROGRESS);
    expect(parseProgress('"texto"', KNOWN)).toEqual(INITIAL_PROGRESS);
  });

  it('sanea valores manipulados en localStorage', () => {
    const tampered = JSON.stringify({
      version: 1,
      score: -50,
      streak: 3.7,
      bestStreak: 'mucho',
      bestRoundScore: Number.MAX_VALUE,
      roundsPlayed: null,
      visitedViews: ['satellites', 'admin', 42, 'satellites'],
      masteredChallengeIds: ['geo-polar', '<script>', 'geo-polar'],
    });
    const p = parseProgress(tampered, KNOWN);
    expect(p.score).toBe(0);
    expect(p.streak).toBe(3);
    expect(p.bestStreak).toBe(3);
    expect(p.bestRoundScore).toBe(1_000_000_000);
    expect(p.roundsPlayed).toBe(0);
    expect(p.visitedViews).toEqual(['satellites']);
    expect(p.masteredChallengeIds).toEqual(['geo-polar']);
  });

  it('recordAnswer suma puntos, racha y mejor racha', () => {
    let s = recordAnswer(INITIAL_PROGRESS, 'geo-polar', true);
    s = recordAnswer(s, 'molniya-apogeo', true);
    expect(s).toMatchObject({ score: 20, streak: 2, bestStreak: 2 });
    s = recordAnswer(s, 'latencia-geo', false);
    expect(s).toMatchObject({ score: 20, streak: 0, bestStreak: 2 });
    s = recordAnswer(s, 'geo-polar', true);
    expect(s.masteredChallengeIds).toEqual(['geo-polar', 'molniya-apogeo']);
  });

  it('recordVisit ignora el dashboard y duplicados', () => {
    const s = recordVisit(recordVisit(recordVisit(INITIAL_PROGRESS, 'dashboard'), 'gallery'), 'gallery');
    expect(s.visitedViews).toEqual(['gallery']);
  });

  it('recordRoundFinished conserva el mejor puntaje', () => {
    const s = recordRoundFinished(recordRoundFinished(INITIAL_PROGRESS, 120), 80);
    expect(s).toMatchObject({ roundsPlayed: 2, bestRoundScore: 120 });
  });

  it('porcentaje de campaña: 50 % módulos + 50 % casos dominados', () => {
    let s = INITIAL_PROGRESS;
    for (const v of TRACKED_VIEWS) s = recordVisit(s, v);
    expect(campaignProgressPercent(s, 24)).toBe(50);
    for (const c of RECOGNITION_CHALLENGES) s = recordAnswer(s, c.id, true);
    expect(campaignProgressPercent(s, RECOGNITION_CHALLENGES.length)).toBe(100);
  });

  it('ProgressStore persiste, notifica y tolera almacenamiento que falla', () => {
    const storage = new MemoryStorage();
    const store = new ProgressStore(storage, KNOWN);
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    store.update((s) => recordAnswer(s, 'geo-polar', true));
    expect(listener).toHaveBeenCalledTimes(1);
    expect(JSON.parse(storage.getItem(PROGRESS_STORAGE_KEY) ?? '{}')).toMatchObject({ score: 10 });
    store.update((s) => s); // sin cambios → sin notificación
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();

    const broken = {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('QuotaExceeded');
      },
    };
    const resilient = new ProgressStore(broken, KNOWN);
    expect(() => resilient.update((s) => recordAnswer(s, 'geo-polar', true))).not.toThrow();
    expect(resilient.getSnapshot().score).toBe(10);
  });

  it('retrocompatible: un registro v1 sin completedMissionIds se lee con []', () => {
    const legacy = JSON.stringify({
      version: 1, score: 40, streak: 1, bestStreak: 2, bestRoundScore: 30, roundsPlayed: 1,
      visitedViews: ['satellites'], masteredChallengeIds: ['geo-polar'],
    });
    const p = parseProgress(legacy, KNOWN, MISSIONS);
    expect(p.completedMissionIds).toEqual([]);
    expect(p).toMatchObject({ score: 40, visitedViews: ['satellites'], masteredChallengeIds: ['geo-polar'] });
  });

  it('sanea completedMissionIds: solo IDs conocidos, sin duplicados ni basura', () => {
    const tampered = JSON.stringify({ version: 1, completedMissionIds: ['u1-hf-storm', 'hack', 7, 'u1-hf-storm', 'x'.repeat(80)] });
    expect(parseProgress(tampered, KNOWN, MISSIONS).completedMissionIds).toEqual(['u1-hf-storm']);
    expect(parseProgress(JSON.stringify({ version: 1, completedMissionIds: 'u1-hf-storm' }), KNOWN, MISSIONS).completedMissionIds).toEqual([]);
    // Sin catálogo de misiones conocido, nada se acepta.
    expect(parseProgress(tampered, KNOWN).completedMissionIds).toEqual([]);
  });

  it('recordMissionCompleted suma puntos una sola vez por misión (idempotente) y no toca la racha', () => {
    const streaky = recordAnswer(INITIAL_PROGRESS, 'geo-polar', true);
    const once = recordMissionCompleted(streaky, 'u1-hf-storm');
    expect(once.score).toBe(10 + DEFAULT_MISSION_POINTS);
    expect(once.streak).toBe(1);
    expect(once.completedMissionIds).toEqual(['u1-hf-storm']);
    expect(recordMissionCompleted(once, 'u1-hf-storm')).toBe(once);
    const custom = recordMissionCompleted(once, 'u1-los-desert', 40);
    expect(custom.score).toBe(once.score + 40);
    expect(recordMissionCompleted(INITIAL_PROGRESS, 'u1-los-desert', -5).score).toBe(0);
  });

  it('porcentaje con misiones: reparto en tercios entre módulos, casos y misiones', () => {
    let s = INITIAL_PROGRESS;
    for (const id of U1_MISSION_IDS) s = recordMissionCompleted(s, id);
    expect(campaignProgressPercent(s, RECOGNITION_CHALLENGES.length, U1_MISSION_IDS.length)).toBe(33);
    expect(campaignProgressPercent(s, RECOGNITION_CHALLENGES.length)).toBe(0);
  });

  it('ProgressStore restaura misiones persistidas y no notifica al repetir una misión', () => {
    const storage = new MemoryStorage();
    const store = new ProgressStore(storage, KNOWN, MISSIONS);
    store.update((s) => recordMissionCompleted(s, 'u1-los-parcial-2017'));
    const listener = vi.fn();
    store.subscribe(listener);
    store.update((s) => recordMissionCompleted(s, 'u1-los-parcial-2017'));
    expect(listener).not.toHaveBeenCalled();
    const reloaded = new ProgressStore(storage, KNOWN, MISSIONS);
    expect(reloaded.getSnapshot()).toMatchObject({ score: DEFAULT_MISSION_POINTS, completedMissionIds: ['u1-los-parcial-2017'] });
  });
});

describe('progressStore — misiones U2 (Paquete 3)', () => {
  const ALL = new Set(ALL_MISSION_IDS);

  it('ALL_MISSION_IDS registra U1 + U2 + U3 + U4 + Oral sin duplicados', () => {
    expect(ALL_MISSION_IDS).toEqual([...U1_MISSION_IDS, ...U2_MISSION_IDS, ...U3_MISSION_IDS, ...U4_MISSION_IDS, ...ORAL_MISSION_IDS]);
    expect(U4_MISSION_IDS).toHaveLength(4);
    expect(ORAL_MISSION_IDS).toHaveLength(4);
    expect(ALL.size).toBe(26);
  });

  it('acepta IDs U2 persistidos y conserva la retrocompatibilidad con registros solo-U1', () => {
    const saved = JSON.stringify({ version: 1, score: 50, completedMissionIds: ['u1-hf-storm', 'u2-dvb-bandwidth', 'u2-hack'] });
    expect(parseProgress(saved, KNOWN, ALL).completedMissionIds).toEqual(['u1-hf-storm', 'u2-dvb-bandwidth']);
    // Con el catálogo anterior (solo U1) los IDs U2 se descartan sin romper la lectura
    expect(parseProgress(saved, KNOWN, MISSIONS).completedMissionIds).toEqual(['u1-hf-storm']);
  });

  it('porcentaje con las 26 misiones: completar las 6 de U2 aporta 6/26 del tercio de misiones', () => {
    let s = INITIAL_PROGRESS;
    for (const id of U2_MISSION_IDS) s = recordMissionCompleted(s, id);
    expect(campaignProgressPercent(s, RECOGNITION_CHALLENGES.length, ALL_MISSION_IDS.length)).toBe(8);
  });
});

describe('progressStore — misiones U3 (Paquete 4)', () => {
  const ALL = new Set(ALL_MISSION_IDS);
  const U1_U2 = new Set([...U1_MISSION_IDS, ...U2_MISSION_IDS]);

  it('acepta IDs U3 persistidos; con el catálogo U1 + U2 se descartan sin romper la lectura', () => {
    const saved = JSON.stringify({ version: 1, score: 75, completedMissionIds: ['u2-dvb-bandwidth', 'u3-nf-tech-match', 'u3-cel-sector-rescue', 'u3-fake'] });
    expect(parseProgress(saved, KNOWN, ALL).completedMissionIds).toEqual(['u2-dvb-bandwidth', 'u3-nf-tech-match', 'u3-cel-sector-rescue']);
    expect(parseProgress(saved, KNOWN, U1_U2).completedMissionIds).toEqual(['u2-dvb-bandwidth']);
  });

  it('completar las 26 misiones llena el tercio de misiones (33 %) y repetir una U3 no suma puntos', () => {
    let s = INITIAL_PROGRESS;
    for (const id of ALL_MISSION_IDS) s = recordMissionCompleted(s, id);
    expect(campaignProgressPercent(s, RECOGNITION_CHALLENGES.length, ALL_MISSION_IDS.length)).toBe(33);
    expect(s.score).toBe(26 * DEFAULT_MISSION_POINTS);
    expect(recordMissionCompleted(s, 'u3-nf-tech-match')).toBe(s);
  });
});

describe('progressStore — misiones U4 (Paquete 5)', () => {
  it('acepta IDs U4 persistidos y descarta desconocidos; el catálogo previo los ignora', () => {
    const saved = JSON.stringify({ version: 1, score: 50, completedMissionIds: ['u3-nf-tech-match', 'u4-cabfra-lookup', 'u4-orgs-match', 'u4-fake'] });
    expect(parseProgress(saved, KNOWN, new Set(ALL_MISSION_IDS)).completedMissionIds).toEqual(['u3-nf-tech-match', 'u4-cabfra-lookup', 'u4-orgs-match']);
    expect(parseProgress(saved, KNOWN, new Set(U3_MISSION_IDS)).completedMissionIds).toEqual(['u3-nf-tech-match']);
  });
});

describe('progressStore — misiones del Examen Oral (Paquete 6)', () => {
  it('acepta IDs oral-* persistidos y descarta desconocidos; el catálogo U1–U4 los ignora', () => {
    const saved = JSON.stringify({ version: 1, score: 50, completedMissionIds: ['u4-orgs-match', 'oral-tribunal-pass', 'oral-bank-drill', 'oral-fake'] });
    expect(parseProgress(saved, KNOWN, new Set(ALL_MISSION_IDS)).completedMissionIds).toEqual(['u4-orgs-match', 'oral-tribunal-pass', 'oral-bank-drill']);
    const previous = new Set([...U1_MISSION_IDS, ...U2_MISSION_IDS, ...U3_MISSION_IDS, ...U4_MISSION_IDS]);
    expect(parseProgress(saved, KNOWN, previous).completedMissionIds).toEqual(['u4-orgs-match']);
  });
});
