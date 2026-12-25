import { useEffect, useRef, type MutableRefObject } from 'react';
import {
  attachPointerSheen,
  attachRefraction,
  type LiquidGlassRefractOptions,
} from '../utils/liquidGlassEngine';
import { GLASS_PREVIEW_CHANGE } from '../utils/glassPreview';

export interface UseLiquidGlassOptions extends LiquidGlassRefractOptions {
  /** Enable real SVG bezel refraction on supported Chromium desktops. Default: true */
  refract?: boolean;
  /** Enable pointer-reactive radial specular sheen on fine pointers. Default: true */
  sheen?: boolean;
  /** Temporarily disable both refraction and sheen. Default: false */
  disabled?: boolean;
}

/**
 * React lifecycle hook around the Liquid Glass refraction & pointer sheen engine.
 * Automatically reacts to accessibility media preference changes and cleans up
 * SVG filter nodes on unmount.
 */
export function useLiquidGlass<T extends HTMLElement = HTMLElement>(
  options: UseLiquidGlassOptions = {},
): MutableRefObject<T | null> {
  const ref = useRef<T | null>(null);
  const {
    refract = true,
    sheen = true,
    bezel = 18,
    strength = 18,
    blur = 2,
    saturation = 185,
    chroma = 1.4,
    disabled = false,
  } = options;

  useEffect(() => {
    const el = ref.current;
    if (!el || disabled || typeof window === 'undefined') return;

    let detachRefract = () => {};
    let detachSheen = () => {};

    const sync = () => {
      detachRefract();
      detachSheen();
      detachRefract = refract
        ? attachRefraction(el, { bezel, strength, blur, saturation, chroma })
        : () => {};
      detachSheen = sheen ? attachPointerSheen(el) : () => {};
    };

    sync();

    const queries =
      typeof window.matchMedia === 'function'
        ? [
            window.matchMedia('(prefers-reduced-transparency: reduce)'),
            window.matchMedia('(prefers-contrast: more)'),
            window.matchMedia('(prefers-reduced-motion: reduce)'),
            window.matchMedia('(forced-colors: active)'),
          ]
        : [];

    for (const mq of queries) {
      mq.addEventListener('change', sync);
    }

    window.addEventListener(GLASS_PREVIEW_CHANGE, sync);

    return () => {
      window.removeEventListener(GLASS_PREVIEW_CHANGE, sync);
      for (const mq of queries) {
        mq.removeEventListener('change', sync);
      }
      detachRefract();
      detachSheen();
    };
  }, [refract, sheen, bezel, strength, blur, saturation, chroma, disabled]);

  return ref;
}
