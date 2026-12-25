import { useLayoutEffect, useRef } from 'react';

/**
 * Progressive-enhancement one-shot scroll reveal.
 * Elements already visible in the initial viewport remain visible immediately.
 * Only below-the-fold sections animate once on scroll entry, and reduced-motion stays static.
 */
export function useInViewReveal<T extends HTMLElement = HTMLElement>() {
  const ref = useRef<T | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof window === 'undefined') return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.dataset.reveal = 'visible';
      return;
    }

    const rect = el.getBoundingClientRect();
    // Already visible in initial viewport: do not hide or delay it
    if (rect.top < window.innerHeight * 0.94) {
      el.dataset.reveal = 'visible';
      return;
    }

    if (typeof IntersectionObserver === 'undefined') {
      el.dataset.reveal = 'visible';
      return;
    }

    el.dataset.reveal = 'hidden';

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            el.dataset.reveal = 'visible';
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.06, rootMargin: '0px 0px -24px 0px' },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return ref;
}

/**
 * Non-uniform stagger delays (shrinking gaps, capped under ~160ms start delay)
 * so groups arrive as a smooth wave rather than a metronome.
 */
const STAGGER_STEPS_MS = [0, 45, 80, 108, 130, 148];

export function getStaggerDelayMs(index: number): string {
  const clamped = Math.min(Math.max(0, index), STAGGER_STEPS_MS.length - 1);
  return `${STAGGER_STEPS_MS[clamped]}ms`;
}
