import { useContext, useSyncExternalStore } from 'react';
import { ProgressContext } from './progressContext';
import type { ProgressState, ProgressStore } from './progressStore';

export function useProgressStore(): ProgressStore {
  const store = useContext(ProgressContext);
  if (!store) throw new Error('useProgress debe usarse dentro de <ProgressProvider>');
  return store;
}

export function useProgress(): ProgressState {
  const store = useProgressStore();
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
}
