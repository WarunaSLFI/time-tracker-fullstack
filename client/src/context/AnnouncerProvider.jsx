/**
 * Renders a visually hidden ARIA live region and provides a function
 * for announcing status messages through it.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { AnnouncerContext } from './AnnouncerContext.js';

export function AnnouncerProvider({ children }) {
  const [message, setMessage] = useState('');
  const timeoutRef = useRef(null);

  const announce = useCallback((text) => {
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
