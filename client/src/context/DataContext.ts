/**
 * React context for the application data (tasks, tags, timestamps, and options)
 * and the actions that modify it. The provider is implemented in DataProvider.tsx.
 */
import { createContext, useContext } from 'react';
import type { DataContextValue } from '../types.ts';

export const DataContext = createContext<DataContextValue | null>(null);

/** Returns the application data and actions. Must be used inside <DataProvider>. */
export function useData(): DataContextValue {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData() must be used inside <DataProvider>.');
  }
  return context;
}
