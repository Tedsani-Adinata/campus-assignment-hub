import type { AkademikaSnapshot } from '../shared/types/models';
import { createDefaultNotificationPrefs, createSeedSnapshot, DEFAULT_ADMIN_USER } from './seed';

const STORAGE_KEY = 'akademika_ppl_storage_v1';

export interface AkademikaRepository {
  load(): AkademikaSnapshot;
  save(snapshot: AkademikaSnapshot): void;
  reset(): AkademikaSnapshot;
}

export class LocalStorageAkademikaRepository implements AkademikaRepository {
  private readonly storageKey: string;

  constructor(storageKey: string = STORAGE_KEY) {
    this.storageKey = storageKey;
  }

  load(): AkademikaSnapshot {
    try {
      const raw = window.localStorage.getItem(this.storageKey);
      if (!raw) {
        const seed = createSeedSnapshot();
        this.save(seed);
        return seed;
      }
      const parsed = JSON.parse(raw) as Partial<AkademikaSnapshot>;
      if (
        !parsed ||
        parsed.version !== 1 ||
        !Array.isArray(parsed.users) ||
        !Array.isArray(parsed.courses) ||
        !Array.isArray(parsed.assignments) ||
        !Array.isArray(parsed.submissions)
      ) {
        const seed = createSeedSnapshot();
        this.save(seed);
        return seed;
      }
      const hasAdmin = parsed.users.some((u) => u.role === 'admin');
      const users = hasAdmin ? parsed.users : [DEFAULT_ADMIN_USER, ...parsed.users];
      const notificationPrefs = { ...(parsed.notificationPrefs ?? {}) };
      if (!hasAdmin && !notificationPrefs[DEFAULT_ADMIN_USER.id]) {
        notificationPrefs[DEFAULT_ADMIN_USER.id] = createDefaultNotificationPrefs();
      }

      return {
        version: 1,
        users,
        courses: parsed.courses.map((course) => ({
          ...course,
          archived: Boolean(course.archived),
          joinCodeLocked: Boolean(course.joinCodeLocked),
        })),
        assignments: parsed.assignments.map((assignment) => {
          // Data lama tetap dipakai; prioritas manual dihapus dan default kind adalah 'tugas'.
          const clean = {
            ...assignment,
            kind: assignment.kind === 'materi' ? ('materi' as const) : ('tugas' as const),
          } as typeof assignment & { priority?: unknown };
          delete clean.priority;
          return clean;
        }),
        submissions: parsed.submissions.map((submission) => ({
          ...submission,
          status: 'tepat_waktu' as const,
        })),
        notifications: Array.isArray(parsed.notifications) ? parsed.notifications.map((notification) => ({
          ...notification,
          message:
            notification.message === 'Tugas melewati tenggat 7 jam lalu. Segera tandai selesai agar tercatat di sistem.' ||
            notification.message === 'Tugas melewati tenggat 7 jam lalu. Buka tugas dan kumpulkan pekerjaan Anda agar tercatat di sistem.'
              ? 'Tugas melewati tenggat 7 jam lalu. Pengumpulan sudah ditutup.'
              : notification.message,
        })) : [],
        notificationPrefs,
        currentUserId: parsed.currentUserId ?? null,
      };
    } catch {
      const seed = createSeedSnapshot();
      this.save(seed);
      return seed;
    }
  }

  save(snapshot: AkademikaSnapshot): void {
    try {
      window.localStorage.setItem(this.storageKey, JSON.stringify(snapshot));
    } catch {
      // Abaikan jika mode private browsing memblokir kuota penyimpanan
    }
  }

  reset(): AkademikaSnapshot {
    const fresh = createSeedSnapshot();
    this.save(fresh);
    return fresh;
  }
}

export const akademikaRepository: AkademikaRepository = new LocalStorageAkademikaRepository();
