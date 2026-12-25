import type { CourseTheme } from '../types/models';

export interface CourseThemeStyle {
  label: string;
  cardBg: string;
  border: string;
  barFill: string;
  pillBorder: string;
  dot: string;
  avatarRing: string;
  bannerBg: string;
}

export const COURSE_THEMES: Record<CourseTheme, CourseThemeStyle> = {
  yellow: {
    label: 'Kuning Mentega',
    cardBg: 'bg-cardyellow',
    border: 'border-amber-200/80',
    barFill: 'bg-amber-400',
    pillBorder: 'border-amber-200/90',
    dot: 'bg-amber-400',
    avatarRing: 'border-cardyellow',
    bannerBg: 'bg-cardyellow',
  },
  blue: {
    label: 'Biru Langit',
    cardBg: 'bg-cardblue',
    border: 'border-blue-200/80',
    barFill: 'bg-skyaccent',
    pillBorder: 'border-blue-200/90',
    dot: 'bg-skyaccent',
    avatarRing: 'border-cardblue',
    bannerBg: 'bg-cardblue',
  },
  pink: {
    label: 'Merah Muda',
    cardBg: 'bg-cardpink',
    border: 'border-rose-200/80',
    barFill: 'bg-rose-400',
    pillBorder: 'border-rose-200/90',
    dot: 'bg-rose-400',
    avatarRing: 'border-cardpink',
    bannerBg: 'bg-cardpink',
  },
  mint: {
    label: 'Hijau Mint',
    cardBg: 'bg-cardmint',
    border: 'border-emerald-200/80',
    barFill: 'bg-emerald-500',
    pillBorder: 'border-emerald-200/90',
    dot: 'bg-emerald-500',
    avatarRing: 'border-cardmint',
    bannerBg: 'bg-cardmint',
  },
  lavender: {
    label: 'Ungu Lavender',
    cardBg: 'bg-cardlavender',
    border: 'border-violet-200/80',
    barFill: 'bg-violet-500',
    pillBorder: 'border-violet-200/90',
    dot: 'bg-violet-500',
    avatarRing: 'border-cardlavender',
    bannerBg: 'bg-cardlavender',
  },
  peach: {
    label: 'Persik Hangat',
    cardBg: 'bg-cardpeach',
    border: 'border-orange-200/80',
    barFill: 'bg-orange-400',
    pillBorder: 'border-orange-200/90',
    dot: 'bg-orange-400',
    avatarRing: 'border-cardpeach',
    bannerBg: 'bg-cardpeach',
  },
};

export const COURSE_THEME_KEYS: CourseTheme[] = [
  'yellow',
  'blue',
  'pink',
  'mint',
  'lavender',
  'peach',
];

export function getInitials(name: string): string {
  const clean = name.replace(/^(Dr\.|Prof\.|Ir\.)\s*/i, '').replace(/,.*$/, '').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AK';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}
