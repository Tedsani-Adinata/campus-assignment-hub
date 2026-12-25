import { useLayoutEffect, useRef } from 'react';

interface SlidingClipOptions {
  /** Key whose change triggers a smooth slide to the active item. */
  activeKey: string | null;
  /** Border radius of the rounded inset clip (e.g. '9999px' or '16px'). */
  radius?: string;
  /** CSS selector to locate the active item inside the container. */
  selector?: string;
  /** Optional group key to animate seamlessly across route unmounts/remounts. */
  persistKey?: string;
}

const persistedClipState = new Map<string, { activeKey: string; clipPath: string }>();

/**
 * Animates a shared-element sliding indicator using GPU-composited `clip-path: inset(...)`.
 * Writes directly to the indicator element style (zero React re-renders, zero CSS variable inheritance).
 */
export function useSlidingClipIndicator<T extends HTMLElement = HTMLDivElement>({
  activeKey,
  radius = '9999px',
  selector = '[data-pill-active="true"]',
  persistKey,
}: SlidingClipOptions) {
  const containerRef = useRef<T | null>(null);
  const indicatorRef = useRef<HTMLDivElement | null>(null);
  const hasMeasured = useRef(false);

  useLayoutEffect(() => {
    const container = containerRef.current;
    const indicator = indicatorRef.current;
    if (!container || !indicator) return;

    const computeClip = (): string | null => {
      const target = container.querySelector<HTMLElement>(selector);
      if (!target || container.clientWidth === 0 || container.clientHeight === 0) {
        return null;
      }
      const top = target.offsetTop;
      const left = target.offsetLeft;
      const right = Math.max(0, container.clientWidth - (left + target.offsetWidth));
      const bottom = Math.max(0, container.clientHeight - (top + target.offsetHeight));
      return `inset(${top}px ${right}px ${bottom}px ${left}px round ${radius})`;
    };

    const applyClip = (instant: boolean, fromClip?: string) => {
      const nextClip = computeClip();
      if (!nextClip) {
        indicator.dataset.ready = 'false';
        if (persistKey && !activeKey) {
          persistedClipState.delete(persistKey);
        }
        return;
      }

      if (fromClip && !instant && fromClip !== nextClip) {
        indicator.dataset.instant = 'true';
        indicator.style.clipPath = fromClip;
        indicator.dataset.ready = 'true';
        void indicator.getBoundingClientRect();
        delete indicator.dataset.instant;
        indicator.style.clipPath = nextClip;
      } else {
        if (instant) {
          indicator.dataset.instant = 'true';
        } else {
          delete indicator.dataset.instant;
        }
        indicator.style.clipPath = nextClip;
        indicator.dataset.ready = 'true';
        if (instant) {
          void indicator.getBoundingClientRect();
          delete indicator.dataset.instant;
        }
      }

      if (persistKey && activeKey) {
        persistedClipState.set(persistKey, { activeKey, clipPath: nextClip });
      }
    };

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const cached = persistKey ? persistedClipState.get(persistKey) : undefined;
    const shouldAnimateFromCache =
      !hasMeasured.current &&
      !prefersReduced &&
      Boolean(cached && activeKey && cached.activeKey !== activeKey);

    if (shouldAnimateFromCache && cached) {
      applyClip(false, cached.clipPath);
    } else {
      applyClip(!hasMeasured.current || prefersReduced);
    }
    hasMeasured.current = true;

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => applyClip(true))
        : null;
    ro?.observe(container);
    const activeTarget = container.querySelector<HTMLElement>(selector);
    if (activeTarget) ro?.observe(activeTarget);

    const onResize = () => applyClip(true);
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', onResize);
    };
  }, [activeKey, radius, selector, persistKey]);

  return { containerRef, indicatorRef };
}
