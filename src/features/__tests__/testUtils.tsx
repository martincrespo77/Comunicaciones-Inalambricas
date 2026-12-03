import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { ProgressProvider } from '../progress/ProgressProvider';
import type { KeyValueStorage } from '../progress/progressStore';

export class MemoryStorage implements KeyValueStorage {
  private readonly data = new Map<string, string>();
  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }
}

export function renderWithProgress(ui: ReactElement, storage: KeyValueStorage = new MemoryStorage()) {
  return { storage, ...render(<ProgressProvider storage={storage}>{ui}</ProgressProvider>) };
}
