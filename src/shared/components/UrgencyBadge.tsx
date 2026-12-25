import type { SubmissionStatus, UrgencyLevel } from '../types/models';

export function getUrgencyStyles(level: UrgencyLevel) {
  switch (level) {
    case 'merah':
      return {
        strip: 'bg-rose-500',
        badge: 'bg-rose-100 text-rose-800',
        dot: 'bg-rose-500',
      };
    case 'kuning':
      return {
        strip: 'bg-amber-400',
        badge: 'bg-amber-100 text-amber-900',
        dot: 'bg-amber-500',
      };
    case 'hijau':
      return {
        strip: 'bg-emerald-500',
        badge: 'bg-emerald-100 text-emerald-800',
        dot: 'bg-emerald-500',
      };
  }
}

export function SubmissionStatusBadge({
  status,
}: {
  status: SubmissionStatus | 'belum_selesai';
}) {
  if (status === 'tepat_waktu') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
        Dikumpulkan
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-zinc-100 text-zinc-700">
      <span className="w-1.5 h-1.5 rounded-full bg-zinc-500" />
      Belum mengumpulkan
    </span>
  );
}
