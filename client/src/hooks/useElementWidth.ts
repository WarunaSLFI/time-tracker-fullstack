import { type RefObject, useEffect, useRef, useState } from 'react';

/**
 * Measures the width of an element and keeps it up to date when the element
 * is resized (e.g. when the browser window is resized).
 * @param initialWidth Width used before the first measurement.
 * @returns A ref to attach and the current width in pixels.
 */
export function useElementWidth<T extends HTMLElement>(initialWidth: number): [RefObject<T | null>, number] {
  const ref = useRef<T>(null);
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
