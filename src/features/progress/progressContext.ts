import { createContext } from 'react';
import type { ProgressStore } from './progressStore';

export const ProgressContext = createContext<ProgressStore | null>(null);
