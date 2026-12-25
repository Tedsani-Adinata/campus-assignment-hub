import { useEffect, useRef } from 'react';

/**
 * Subtle hardware-accelerated scroll parallax written directly to `ref.current.style.transform`
 * via requestAnimationFrame (zero React re-renders, zero inherited CSS variables).
 * Automatically disabled under prefers-reduced-motion and coarse touch devices.
 */
export function useSubtleParallax<T extends HTMLElement = HTMLDivElement>(maxShiftPx: number = 10) {
  const ref = useRef<T | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === 'undefined') return;

    const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    if (reduceQuery.matches || !finePointer.matches) {
      el.style.transform = '';
      return;
    }

    let rafId = 0;
    const update = () => {
      rafId = 0;
      const scrollY = window.scrollY;
      // Smoothly clamp parallax shift to [0, maxShiftPx] as the user scrolls past the top
      const shift = Math.min(maxShiftPx, Math.max(0, scrollY * 0.06));
      el.style.transform = shift > 0.2 ? `translate3d(0, ${shift.toFixed(1)}px, 0)` : '';
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
      el.style.transform = '';
    };
  }, [maxShiftPx]);

  return ref;
}
