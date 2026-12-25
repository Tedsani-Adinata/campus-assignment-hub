import { afterEach, describe, expect, it, vi } from 'vitest';
import { supportsBackdropUrlFilter } from '../liquidGlassEngine';

const reducedTransparency = '(prefers-reduced-transparency: reduce)';

function setBrowser(preview: boolean, queries: string[], userAgent = 'Chromium') {
  vi.stubGlobal('window', { matchMedia: (query: string) => ({ matches: queries.includes(query) }) });
  vi.stubGlobal('navigator', { userAgent });
  vi.stubGlobal('document', { documentElement: { dataset: preview ? { glassPreview: 'on' } : {} } });
}

afterEach(() => vi.unstubAllGlobals());

describe('Liquid Glass preview', () => {
  it('respects reduced transparency by default', () => {
    setBrowser(false, [reducedTransparency]);
    expect(supportsBackdropUrlFilter()).toBe(false);
  });

  it('allows refraction when the visitor explicitly enables the preview', () => {
    setBrowser(true, [reducedTransparency]);
    expect(supportsBackdropUrlFilter()).toBe(true);
  });

  it.each(['(prefers-contrast: more)', '(forced-colors: active)'])('still respects %s', (query) => {
    setBrowser(true, [reducedTransparency, query]);
    expect(supportsBackdropUrlFilter()).toBe(false);
  });

  it('leaves SVG disabled on Firefox', () => {
    setBrowser(true, [reducedTransparency], 'Firefox');
    expect(supportsBackdropUrlFilter()).toBe(false);
  });
});
