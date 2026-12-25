import { useEffect, useRef, useState, type RefObject } from "react";

/**
 * True once the sentinel element has scrolled above the viewport.
 * Uses IntersectionObserver, so nothing runs while scrolling.
 */
export function useScrolledPast<T extends Element>(): [RefObject<T | null>, boolean] {
  const ref = useRef<T | null>(null);
  const [past, setPast] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => {
      setPast(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return [ref, past];
}
