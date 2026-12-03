import { useState, type ReactNode } from 'react';
import { RECOGNITION_CHALLENGES } from '../../data/recognitionChallenges';
import { ProgressContext } from './progressContext';
import { ProgressStore, type KeyValueStorage } from './progressStore';

const KNOWN_CHALLENGE_IDS = new Set(RECOGNITION_CHALLENGES.map((c) => c.id));

function defaultStorage(): KeyValueStorage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function ProgressProvider({ children, storage }: { children: ReactNode; storage?: KeyValueStorage | null }) {
  const [store] = useState(() => new ProgressStore(storage === undefined ? defaultStorage() : storage, KNOWN_CHALLENGE_IDS));
  return <ProgressContext.Provider value={store}>{children}</ProgressContext.Provider>;
}
