/**
 * React context for announcing short status messages to screen reader users
 * through an ARIA live region. The provider is implemented in AnnouncerProvider.tsx.
 */
import { createContext, useContext } from 'react';

export const AnnouncerContext = createContext<(message: string) => void>(() => {});

/** Returns a function that announces a message, e.g. announce('Task started'). */
export const useAnnouncer = () => useContext(AnnouncerContext);
