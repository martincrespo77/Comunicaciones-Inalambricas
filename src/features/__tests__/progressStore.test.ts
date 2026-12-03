import { RECOGNITION_CHALLENGES } from '../../data/recognitionChallenges';
import {
  INITIAL_PROGRESS,
  PROGRESS_STORAGE_KEY,
  ProgressStore,
  campaignProgressPercent,
  parseProgress,
  recordAnswer,
  recordRoundFinished,
  recordVisit,
} from '../progress/progressStore';
import { MemoryStorage } from './testUtils';

const KNOWN = new Set(RECOGNITION_CHALLENGES.map((c) => c.id));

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
    for (const v of ['satellites', 'antennas', 'challenge', 'gallery'] as const) s = recordVisit(s, v);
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
});
