import { describe, expect, it } from 'vitest';
import {
  calculateUrgency,
  computeReminderSchedule,
  isDeadlineInFuture,
  sortClosestDeadlineFirst,
} from '../date';
import { generateUniqueClassCode } from '../classCode';
import type { Assignment } from '../../types/models';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const NOW = new Date('2026-12-02T10:00:00.000Z').getTime();

describe('Urgensi otomatis berdasarkan tenggat', () => {
  it.each([
    [-1, 'merah', true], [0, 'merah', true], [DAY - 1, 'merah', false],
    [DAY, 'kuning', false], [DAY + 1, 'kuning', false],
    [3 * DAY - 1, 'kuning', false], [3 * DAY, 'kuning', false],
    [3 * DAY + 1, 'hijau', false], [6 * DAY, 'hijau', false],
  ] as const)('tenggat %i ms menghasilkan %s', (offset, level, overdue) => {
    const result = calculateUrgency(new Date(NOW + offset).toISOString(), false, NOW);
    expect(result.level).toBe(level);
    expect(result.isOverdue).toBe(overdue);
  });
  it('tugas terkumpul tidak ditandai lewat tenggat', () => {
    const result = calculateUrgency(new Date(NOW - DAY).toISOString(), true, NOW);
    expect(result.label).toBe('Dikumpulkan');
    expect(result.isOverdue).toBe(false);
  });
});

describe('Closest Deadline First & Validasi Tenggat', () => {
  it('mengurutkan tugas dari tenggat paling dekat ke paling jauh dan materi tanpa tenggat di akhir', () => {
    const makeTask = (id: string, offsetMs?: number): Assignment => ({
      id,
      courseId: 'k1',
      kind: offsetMs === undefined ? 'materi' : 'tugas',
      title: id,
      description: '',
      deadline: offsetMs === undefined ? undefined : new Date(NOW + offsetMs).toISOString(),
      attachments: [],
      createdAt: '',
      updatedAt: '',
    });

    const sorted = sortClosestDeadlineFirst([
      makeTask('far', 5 * DAY),
      makeTask('materi-no-deadline'),
      makeTask('overdue', -3 * HOUR),
      makeTask('soon', 6 * HOUR),
    ]);

    expect(sorted.map((a) => a.id)).toEqual(['overdue', 'soon', 'far', 'materi-no-deadline']);
  });

  it('menolak tenggat waktu yang sudah lewat atau sama dengan sekarang', () => {
    expect(isDeadlineInFuture(new Date(NOW - 60_000).toISOString(), NOW)).toBe(false);
    expect(isDeadlineInFuture(new Date(NOW).toISOString(), NOW)).toBe(false);
    expect(isDeadlineInFuture(new Date(NOW + 60_000).toISOString(), NOW)).toBe(true);
  });
});

describe('Generator Kode Kelas Unik & Jadwal Pengingat Bertingkat', () => {
  it('membangkitkan kode 6 karakter huruf besar/angka yang tidak duplikat', () => {
    const existing = ['PPL24A', 'WEB31B'];
    const code = generateUniqueClassCode(existing);
    expect(code).toMatch(/^[A-Z0-9]{6}$/);
    expect(existing).not.toContain(code);
  });

  it('menghitung jadwal pengingat bertingkat H-3, H-1, dan 2 jam sebelum tenggat', () => {
    const deadline = new Date(NOW + 20 * HOUR).toISOString();
    const schedule = computeReminderSchedule(deadline, NOW);
    expect(schedule.map((s) => s.tier)).toEqual(['H-3', 'H-1', '2_JAM']);
    expect(schedule[0].status).toBe('aktif'); // H-3 sudah masuk rentang
    expect(schedule[1].status).toBe('aktif'); // H-1 sudah masuk rentang (<24h)
    expect(schedule[2].status).toBe('mendatang'); // 2 jam belum tercapai
  });
});
