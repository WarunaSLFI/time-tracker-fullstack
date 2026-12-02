import { useEffect, useState } from 'react';

/**
 * Returns the current time (milliseconds since the epoch) and refreshes it
 * at the given interval, so that running timers and ongoing activity
 * intervals stay up to date on the screen.
 * @param {number} [intervalMs=1000]
 */
export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timerId = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timerId);
  }, [intervalMs]);

  return now;
}
