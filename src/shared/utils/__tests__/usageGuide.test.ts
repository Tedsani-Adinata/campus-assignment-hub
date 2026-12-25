import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { hasDismissedGuide, dismissGuide, USAGE_GUIDES } from '../usageGuide';

beforeEach(() => {
  const entries = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => entries.set(key, value),
  });
});
afterEach(() => vi.unstubAllGlobals());

describe('usage guide', () => {
  it('dismisses the guide only for the current account', () => {
    expect(hasDismissedGuide('dosen-demo')).toBe(false);
    dismissGuide('dosen-demo');
    expect(hasDismissedGuide('dosen-demo')).toBe(true);
    expect(hasDismissedGuide('mahasiswa-demo')).toBe(false);
  });

  it('does not block dismissal when storage is unavailable', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => { throw new Error('unavailable'); },
      setItem: () => { throw new Error('unavailable'); },
    });
    expect(hasDismissedGuide('private-demo')).toBe(false);
    expect(() => dismissGuide('private-demo')).not.toThrow();
  });

  it('defines a bounded area of interest for every screenshot', () => {
    for (const guide of Object.values(USAGE_GUIDES)) {
      for (const slide of guide.slides) {
        const { x, y, width, height, label } = slide.focus;
        expect(x).toBeGreaterThanOrEqual(0);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(width).toBeGreaterThan(0);
        expect(height).toBeGreaterThan(0);
        expect(x + width).toBeLessThanOrEqual(100);
        expect(y + height).toBeLessThanOrEqual(100);
        expect(label).not.toBe('');
      }
    }
  });

  it('starts each role on an existing route with real image slides and control hints', () => {
    expect(USAGE_GUIDES.dosen.action.to).toBe('/dosen/buat-kelas');
    expect(USAGE_GUIDES.mahasiswa.action.to).toBe('/mahasiswa/kelas');
    expect(USAGE_GUIDES.admin.action.to).toBe('/admin/pengguna');

    for (const config of Object.values(USAGE_GUIDES)) {
      expect(config.slides.length).toBeGreaterThanOrEqual(3);
      for (const slide of config.slides) {
        expect(slide.image).toMatch(/^\/guide\/.+\.png$/);
        expect(slide.controls.length).toBeGreaterThanOrEqual(2);
      }
    }
  });
});
