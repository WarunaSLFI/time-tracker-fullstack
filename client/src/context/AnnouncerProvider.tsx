/**
 * Renders a visually hidden ARIA live region and provides a function
 * for announcing status messages through it.
 */
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { AnnouncerContext } from './AnnouncerContext.ts';

export function AnnouncerProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState('');
  const timeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const announce = useCallback((text: string) => {
    // Clear the region first so that repeating the same message is announced again.
    setMessage('');
    clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => setMessage(text), 100);
  }, []);

  useEffect(() => () => clearTimeout(timeoutRef.current), []);

  return (
    <AnnouncerContext.Provider value={announce}>
      {children}
      <div className="visually-hidden" aria-live="polite" aria-atomic="true">
        {message}
      </div>
    </AnnouncerContext.Provider>
  );
}
