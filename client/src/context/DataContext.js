/**
 * React context for the application data (tasks, tags, timestamps, and options)
 * and the actions that modify it. The provider is implemented in DataProvider.jsx.
 */
import { createContext, useContext } from 'react';

export const DataContext = createContext(null);

/** Returns the application data and actions. Must be used inside <DataProvider>. */
export function useData() {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData() must be used inside <DataProvider>.');
  }
  return context;
}
