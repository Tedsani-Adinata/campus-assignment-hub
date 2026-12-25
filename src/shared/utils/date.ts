import type { Assignment, ReminderTier, UrgencyLevel } from '../types/models';

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

export interface UrgencyResult {
  level: UrgencyLevel;
  label: string;
  reason: string;
  isOverdue: boolean;
  remainingMs: number;
}

/** Urgensi otomatis dari tenggat; tepat 24 jam dan 3 hari termasuk kuning. */
export function calculateUrgency(
  deadlineIso: string,
  isCompleted: boolean,
  nowMs: number = Date.now(),
): UrgencyResult {
  const remainingMs = new Date(deadlineIso).getTime() - nowMs;
  if (isCompleted) return { level: 'hijau', label: 'Dikumpulkan', reason: 'Tugas sudah dikumpulkan', isOverdue: false, remainingMs };
  if (remainingMs <= 0) return { level: 'merah', label: 'Lewat Tenggat', reason: 'Tenggat waktu sudah terlewati', isOverdue: true, remainingMs };
  if (remainingMs < DAY_MS) return { level: 'merah', label: 'Mendesak', reason: 'Sisa waktu kurang dari 24 jam', isOverdue: false, remainingMs };
  if (remainingMs <= 3 * DAY_MS) return { level: 'kuning', label: 'Mendekat', reason: 'Sisa waktu 1 sampai 3 hari', isOverdue: false, remainingMs };
  return { level: 'hijau', label: 'Aman', reason: 'Sisa waktu lebih dari 3 hari', isOverdue: false, remainingMs };
}

export function sortClosestDeadlineFirst(assignments: Assignment[]): Assignment[] {
  return [...assignments].sort((a, b) => {
    const aMs = a.deadline ? new Date(a.deadline).getTime() : Number.POSITIVE_INFINITY;
    const bMs = b.deadline ? new Date(b.deadline).getTime() : Number.POSITIVE_INFINITY;
    if (aMs !== bMs) return aMs - bMs;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

export function isDeadlineInFuture(deadlineIso: string, nowMs: number = Date.now()): boolean {
  const parsed = new Date(deadlineIso).getTime();
  if (Number.isNaN(parsed)) return false;
  return parsed > nowMs;
}

export function formatDateTimeID(iso: string): string {
  const date = new Date(iso);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatDateShortID(iso: string): string {
  const date = new Date(iso);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatTimeID(iso: string): string {
  const date = new Date(iso);
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export interface CountdownInfo {
  isOverdue: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  compact: string;
  fullText: string;
}

export function getCountdownInfo(deadlineIso: string, nowMs: number = Date.now()): CountdownInfo {
  const diff = new Date(deadlineIso).getTime() - nowMs;
  const isOverdue = diff <= 0;
  const abs = Math.abs(diff);

  const days = Math.floor(abs / DAY_MS);
  const hours = Math.floor((abs % DAY_MS) / HOUR_MS);
  const minutes = Math.floor((abs % HOUR_MS) / (60 * 1000));
  const seconds = Math.floor((abs % (60 * 1000)) / 1000);

  const segments = days > 0 ? [`${days} hari`, ...(hours > 0 ? [`${hours} jam`] : [])]
    : hours > 0 ? [`${hours} jam`, ...(minutes > 0 ? [`${minutes} menit`] : [])]
    : minutes > 0 ? [`${minutes} menit`] : [`${seconds} detik`];
  const compact = isOverdue ? `Lewat ${segments.join(' ')}` : `${segments.join(' ')} lagi`;

  const parts: string[] = [];
  if (days > 0) parts.push(`${days} hari`);
  parts.push(`${hours} jam`);
  parts.push(`${minutes} menit`);
  parts.push(`${seconds} detik`);

  const fullText = isOverdue ? `Terlambat ${parts.join(' ')}` : `Tersisa ${parts.join(' ')}`;

  return { isOverdue, days, hours, minutes, seconds, compact, fullText };
}

export interface ReminderScheduleEntry {
  tier: ReminderTier;
  label: string;
  triggerAt: string;
  status: 'terlewat' | 'aktif' | 'mendatang';
}

export function computeReminderSchedule(
  deadlineIso: string,
  nowMs: number = Date.now(),
): ReminderScheduleEntry[] {
  const deadlineMs = new Date(deadlineIso).getTime();
  const defs: { tier: ReminderTier; label: string; offsetMs: number }[] = [
    { tier: 'H-3', label: 'H-3 (3 Hari Sebelum Tenggat)', offsetMs: 3 * DAY_MS },
    { tier: 'H-1', label: 'H-1 (24 Jam Sebelum Tenggat)', offsetMs: DAY_MS },
    { tier: '2_JAM', label: '2 Jam Sebelum Tenggat', offsetMs: 2 * HOUR_MS },
  ];

  return defs.map((d) => {
    const triggerMs = deadlineMs - d.offsetMs;
    let status: 'terlewat' | 'aktif' | 'mendatang';
    if (nowMs >= deadlineMs) {
      status = 'terlewat';
    } else if (nowMs >= triggerMs) {
      status = 'aktif';
    } else {
      status = 'mendatang';
    }
    return {
      tier: d.tier,
      label: d.label,
      triggerAt: new Date(triggerMs).toISOString(),
      status,
    };
  });
}

export function toDateTimeLocalValue(iso: string): string {
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function fromDateTimeLocalValue(value: string): string {
  return new Date(value).toISOString();
}

export function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return 'Tautan';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
