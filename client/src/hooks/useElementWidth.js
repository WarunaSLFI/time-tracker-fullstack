import { useEffect, useRef, useState } from 'react';

/**
 * Measures the width of an element and keeps it up to date when the element
 * is resized (e.g. when the browser window is resized).
 * @param {number} initialWidth Width used before the first measurement.
 * @returns {[import('react').RefObject<HTMLElement>, number]} A ref to attach and the current width in pixels.
 */
export function useElementWidth(initialWidth) {
  const ref = useRef(null);
  const [width, setWidth] = useState(initialWidth);

  useEffect(() => {
    const element = ref.current;
    if (!element) {
      return undefined;
    }
    const observer = new ResizeObserver(([entry]) => {
      setWidth(Math.floor(entry.contentRect.width));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return [ref, width];
}
