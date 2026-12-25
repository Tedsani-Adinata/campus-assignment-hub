/**
 * Cross-browser Liquid Glass optical refraction & pointer-reactive sheen engine.
 *
 * - Refraction uses a convex circular bezel displacement map computed from a
 *   rounded-rectangle signed distance field (exact edge normal with clamped
 *   corner field to avoid diagonal creases), rendered to a PNG data URL and
 *   fed into an inline SVG filter with subtle 3-channel RGB chromatic dispersion.
 * - On Chromium desktop (with no accessibility transparency/contrast opt-outs),
 *   it applies `backdrop-filter: url(#lg-refract-<id>) blur(...) saturate(...)`
 *   using `filterUnits="userSpaceOnUse"` sized to the element's exact box.
 * - On Safari, Firefox, touch devices, or reduced-transparency/high-contrast/
 *   forced-colors environments, it leaves the CSS paired `-webkit-backdrop-filter`
 *   / `backdrop-filter` blur fallback untouched.
 * - Every map regeneration mints a fresh unique filter `id` (avoids Safari cache
 *   freezes) and cleans up the previous `<svg>` node immediately.
 */

import { isGlassPreviewEnabled } from './glassPreview';

export interface LiquidGlassRefractOptions {
  /** Width of the curved lens bezel in CSS px. Default: 20 */
  bezel?: number;
  /** Displacement strength in px (feDisplacementMap scale). Default: 28 */
  strength?: number;
  /** Frost blur radius while refraction is active (px). Default: 2.5 */
  blur?: number;
  /** Backdrop saturation percentage. Default: 190 */
  saturation?: number;
  /** Chromatic aberration offset strength in px (0 disables). Default: 2.5 */
  chroma?: number;
}

interface NavigatorUADataBrand {
  brand: string;
  version: string;
}

interface NavigatorWithUAData extends Navigator {
  userAgentData?: {
    brands?: NavigatorUADataBrand[];
  };
}

const SVG_NS = 'http://www.w3.org/2000/svg';
const MAX_MAP_DIMENSION = 420;
let filterSeq = 0;

function hasRestrictedGlassPrefs(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return true;
  }
  return (
    (!isGlassPreviewEnabled() && window.matchMedia('(prefers-reduced-transparency: reduce)').matches) ||
    window.matchMedia('(prefers-contrast: more)').matches ||
    window.matchMedia('(forced-colors: active)').matches
  );
}

/**
 * Feature-detects Chromium desktop support for `backdrop-filter: url(#...)`.
 * Mirrors the liquid-glass v4 approach: checks `userAgentData.brands` first,
 * then UA regex (excluding Firefox and Safari-only), without relying on
 * `CSS.supports('backdrop-filter', 'url(#...)')` which can return false in
 * some Chromium builds / embedded webviews.
 */
export function supportsBackdropUrlFilter(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  if (hasRestrictedGlassPrefs()) return false;

  const isTouchOnly =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(hover: none) and (any-pointer: coarse)').matches &&
    !window.matchMedia('(any-pointer: fine)').matches;
  if (isTouchOnly) return false;

  const brands = (navigator as NavigatorWithUAData).userAgentData?.brands;
  const hasChromiumBrand = Boolean(
    brands && brands.some((b) => /Chromium|Google Chrome|Microsoft Edge/i.test(b.brand)),
  );
  const ua = navigator.userAgent;
  const isChromiumUA = /Chrome|Chromium|Edg\//i.test(ua) && !/OPR/i.test(ua);
  const isFirefox = /Firefox/i.test(ua);
  const isSafariOnly = /Safari/i.test(ua) && !isChromiumUA;

  if (isFirefox || isSafariOnly) return false;
  return hasChromiumBrand || isChromiumUA;
}

/**
 * Builds a convex circular bezel displacement map of a rounded rectangle.
 * Inside the bezel each pixel samples the backdrop further inward along the
 * rounded edge normal; flat center stays neutral (128, 128) so text stays sharp.
 */
export function generateBezelDisplacementMap(
  cssWidth: number,
  cssHeight: number,
  borderRadius: number,
  bezelWidth: number,
): string | null {
  if (typeof document === 'undefined' || cssWidth <= 0 || cssHeight <= 0) return null;

  const maxSide = Math.max(cssWidth, cssHeight);
  const scaleFactor = maxSide > MAX_MAP_DIMENSION ? MAX_MAP_DIMENSION / maxSide : 1;
  const w = Math.max(8, Math.round(cssWidth * scaleFactor));
  const h = Math.max(8, Math.round(cssHeight * scaleFactor));
  const hw = w / 2;
  const hh = h / 2;
  const r = Math.max(0, Math.min(borderRadius * scaleFactor, Math.min(hw, hh)));
  const bezel = Math.max(4, bezelWidth * scaleFactor);
  // Keep normal field corner at least as round as the bezel to prevent diagonal creases
  const field = Math.max(r, Math.min(bezel, hw, hh));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const img = ctx.createImageData(w, h);
  const d = img.data;

  for (let y = 0; y < h; y++) {
    const py = y + 0.5 - hh;
    const ay = Math.abs(py);
    const sy = py < 0 ? -1 : 1;
    const qy = ay - (hh - r);
    const fy = ay - (hh - field);

    for (let x = 0; x < w; x++) {
      const px = x + 0.5 - hw;
      const ax = Math.abs(px);
      const sx = px < 0 ? -1 : 1;
      const qx = ax - (hw - r);

      const dist = qx > 0 && qy > 0 ? r - Math.hypot(qx, qy) : r - Math.max(qx, qy);
      let dx = 0;
      let dy = 0;

      if (dist > 0 && dist < bezel) {
        const fx = ax - (hw - field);
        let nx = 0;
        let ny = 0;
        if (fx > 0 && fy > 0) {
          const l = Math.hypot(fx, fy) || 1;
          nx = (fx / l) * sx;
          ny = (fy / l) * sy;
        } else if (fx > fy) {
          nx = sx;
        } else {
          ny = sy;
        }
        // Convex circular bezel profile: strongest slope/bend right at the rim
        const t = 1 - dist / bezel;
        const mag = 1 - Math.sqrt(Math.max(0, 1 - t * t));
        dx = -nx * mag * 127;
        dy = -ny * mag * 127;
      }

      const i = (y * w + x) * 4;
      d[i] = 128 + dx;
      d[i + 1] = 128 + dy;
      d[i + 2] = 128;
      d[i + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL('image/png');
}

function parseComputedRadius(el: HTMLElement, width: number, height: number): number {
  const raw = window.getComputedStyle(el).borderTopLeftRadius;
  const parsed = Number.parseFloat(raw);
  if (!Number.isFinite(parsed)) return Math.min(width, height) / 2;
  return Math.min(parsed, Math.min(width, height) / 2);
}

function createRefractionSvg(
  id: string,
  mapUrl: string,
  width: number,
  height: number,
  strength: number,
  chroma: number,
): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.position = 'absolute';
  svg.style.width = '0';
  svg.style.height = '0';
  svg.style.overflow = 'hidden';
  svg.style.pointerEvents = 'none';

  const scaleR = (strength + chroma).toFixed(2);
  const scaleG = strength.toFixed(2);
  const scaleB = Math.max(0, strength - chroma).toFixed(2);

  const filterBody =
    chroma > 0
      ? `
        <feImage href="${mapUrl}" result="lg-map" preserveAspectRatio="none" x="0" y="0" width="${width}" height="${height}" />
        <feDisplacementMap in="SourceGraphic" in2="lg-map" scale="${scaleR}" xChannelSelector="R" yChannelSelector="G" result="lg-disp-r" />
        <feColorMatrix in="lg-disp-r" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="lg-r" />
        <feDisplacementMap in="SourceGraphic" in2="lg-map" scale="${scaleG}" xChannelSelector="R" yChannelSelector="G" result="lg-disp-g" />
        <feColorMatrix in="lg-disp-g" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="lg-g" />
        <feDisplacementMap in="SourceGraphic" in2="lg-map" scale="${scaleB}" xChannelSelector="R" yChannelSelector="G" result="lg-disp-b" />
        <feColorMatrix in="lg-disp-b" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="lg-b" />
        <feBlend in="lg-r" in2="lg-g" mode="screen" result="lg-rg" />
        <feBlend in="lg-rg" in2="lg-b" mode="screen" />
      `
      : `
        <feImage href="${mapUrl}" result="lg-map" preserveAspectRatio="none" x="0" y="0" width="${width}" height="${height}" />
        <feDisplacementMap in="SourceGraphic" in2="lg-map" scale="${scaleG}" xChannelSelector="R" yChannelSelector="G" />
      `;

  svg.innerHTML = `<filter id="${id}" x="0" y="0" width="${width}" height="${height}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">${filterBody}</filter>`;
  return svg;
}

/**
 * Attaches real SVG bezel refraction to an element on supported Chromium desktops.
 * Regenerates the displacement map only when the element's size changes by >= 2px.
 * Returns a cleanup function that disconnects observers and removes the `<svg>` node.
 */
export function attachRefraction(
  el: HTMLElement,
  options: LiquidGlassRefractOptions = {},
): () => void {
  if (!supportsBackdropUrlFilter()) return () => {};

  const bezel = options.bezel ?? 20;
  const strength = options.strength ?? 28;
  const blur = options.blur ?? 2.5;
  const saturation = options.saturation ?? 190;
  const chroma = options.chroma ?? 2.5;

  let lastW = 0;
  let lastH = 0;
  let currentSvg: SVGSVGElement | null = null;
  let disposed = false;

  const removeCurrentSvg = () => {
    if (currentSvg) {
      currentSvg.remove();
      currentSvg = null;
    }
  };

  const applyFilter = (width: number, height: number) => {
    if (disposed || width < 4 || height < 4) return;
    if (Math.abs(width - lastW) < 2 && Math.abs(height - lastH) < 2 && currentSvg) {
      return;
    }

    lastW = width;
    lastH = height;

    const radius = parseComputedRadius(el, width, height);
    const mapUrl = generateBezelDisplacementMap(width, height, radius, bezel);
    if (!mapUrl) return;

    const id = `lg-refract-${++filterSeq}`;
    const nextSvg = createRefractionSvg(id, mapUrl, width, height, strength, chroma);
    document.body.appendChild(nextSvg);

    const filterValue = `url(#${id}) blur(${blur}px) saturate(${saturation}%)`;
    el.style.setProperty('-webkit-backdrop-filter', filterValue);
    el.style.setProperty('backdrop-filter', filterValue);

    // Swap atomically: drop previous SVG only after the element references the new id
    removeCurrentSvg();
    currentSvg = nextSvg;
  };

  const rect = el.getBoundingClientRect();
  applyFilter(Math.round(rect.width), Math.round(rect.height));

  const ro =
    typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver((entries) => {
          const entry = entries[0];
          if (!entry) return;
          const nextRect = entry.target.getBoundingClientRect();
          applyFilter(Math.round(nextRect.width), Math.round(nextRect.height));
        })
      : null;
  ro?.observe(el);

  return () => {
    disposed = true;
    ro?.disconnect();
    el.style.removeProperty('-webkit-backdrop-filter');
    el.style.removeProperty('backdrop-filter');
    removeCurrentSvg();
  };
}

/**
 * Attaches a pointer-reactive specular sheen by writing `--lg-mx` and `--lg-my`
 * directly to the element's inline style inside a single rAF throttle (no React state).
 * Active only on fine pointers with hover and when reduced motion is off.
 */
export function attachPointerSheen(el: HTMLElement): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => {};
  }
  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!canHover || reducedMotion) return () => {};

  let rafId = 0;
  let lastX = 30;
  let lastY = 0;

  const commit = () => {
    rafId = 0;
    el.style.setProperty('--lg-mx', `${lastX.toFixed(1)}%`);
    el.style.setProperty('--lg-my', `${lastY.toFixed(1)}%`);
  };

  const onMove = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    lastX = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    lastY = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    if (!rafId) {
      rafId = window.requestAnimationFrame(commit);
    }
  };

  el.addEventListener('pointermove', onMove, { passive: true });
  return () => {
    el.removeEventListener('pointermove', onMove);
    if (rafId) window.cancelAnimationFrame(rafId);
    el.style.removeProperty('--lg-mx');
    el.style.removeProperty('--lg-my');
  };
}
