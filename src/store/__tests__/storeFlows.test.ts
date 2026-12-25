import { beforeEach, describe, expect, it, vi } from 'vitest';

// Mock localStorage & window before importing store
const memoryStorage = new Map<string, string>();
const localStorageMock = {
  getItem: (key: string) => memoryStorage.get(key) ?? null,
  setItem: (key: string, value: string) => {
    memoryStorage.set(key, value);
  },
  removeItem: (key: string) => {
    memoryStorage.delete(key);
  },
  clear: () => {
    memoryStorage.clear();
  },
};

vi.stubGlobal('window', {
  localStorage: localStorageMock,
  setTimeout: globalThis.setTimeout.bind(globalThis),
});

describe('Alur Bisnis Store Akademika (Dosen & Mahasiswa)', () => {
  it('memuat data lama tanpa prioritas/kind dan menormalkan pengumpulan lama', async () => {
    const { createSeedSnapshot } = await import('../../data/seed');
    const { LocalStorageAkademikaRepository } = await import('../../data/repository');
    const { calculateUrgency } = await import('../../shared/utils/date');
    const snapshot = createSeedSnapshot();
    const firstTugas = snapshot.assignments.find((a) => a.kind === 'tugas')!;
    firstTugas.deadline = new Date(Date.now() + 5 * 86400000).toISOString();
    const legacy = {
      ...snapshot,
      assignments: snapshot.assignments.map((task) => {
        const clone = { ...task, priority: 'tinggi' } as Record<string, unknown>;
        if (task.kind === 'tugas') delete clone.kind;
        return clone;
      }),
      submissions: snapshot.submissions.map((sub, idx) =>
        idx === 0 ? { ...sub, status: 'terlambat' } : sub,
      ),
    };
    memoryStorage.set('legacy-test', JSON.stringify(legacy));
    const loaded = new LocalStorageAkademikaRepository('legacy-test').load();
    expect(loaded.assignments).toEqual(snapshot.assignments);
    expect(loaded.submissions).toEqual(snapshot.submissions);
    expect(loaded.assignments[0]).not.toHaveProperty('priority');
    const loadedTugas = loaded.assignments.find((a) => a.id === firstTugas.id)!;
    expect(loadedTugas.kind).toBe('tugas');
    expect(calculateUrgency(loadedTugas.deadline!, false).level).toBe('hijau');
  });
  beforeEach(async () => {
    memoryStorage.clear();
    const { useAkademikaStore } = await import('../useAkademikaStore');
    useAkademikaStore.getState().resetDemoData();
    useAkademikaStore.getState().logout();
  });

  it('validasi login NIM/NIDN dan menolak peran yang salah', async () => {
    const { useAkademikaStore } = await import('../useAkademikaStore');
    const store = useAkademikaStore.getState();

    // NIDN dosen tidak bisa masuk via peran mahasiswa
    const wrongRole = store.loginByIdentifier('mahasiswa', '0014058102');
    expect(wrongRole.ok).toBe(false);

    // Login NIDN dosen berhasil
    const dosenOk = store.loginByIdentifier('dosen', '0014058102');
    expect(dosenOk.ok).toBe(true);
    expect(useAkademikaStore.getState().getCurrentUser()?.role).toBe('dosen');
  });

  it('dosen dapat membuat kelas dengan kode unik & mahasiswa dapat bergabung', async () => {
    const { useAkademikaStore } = await import('../useAkademikaStore');
    useAkademikaStore.getState().loginQuickDemo('dsn-1');

    const created = useAkademikaStore.getState().createCourse({
      name: 'Pengujian Perangkat Lunak',
      code: 'IF401',
      sks: 3,
      classGroup: 'IF-A',
      schedule: 'Selasa, 08.00 - 10.30',
      room: 'Lab QA',
      theme: 'lavender',
    });

    expect(created.ok).toBe(true);
    expect(created.data?.joinCode).toMatch(/^[A-Z0-9]{6}$/);

    // Beralih ke mahasiswa Raka & gabung kelas dengan kode baru
    useAkademikaStore.getState().loginQuickDemo('mhs-1');
    const invalidJoin = useAkademikaStore.getState().joinCourseByCode('XXXXXX');
    expect(invalidJoin.ok).toBe(false);

    const validJoin = useAkademikaStore.getState().joinCourseByCode(created.data!.joinCode);
    expect(validJoin.ok).toBe(true);

    // Duplikat gabung kelas harus ditolak
    const duplicateJoin = useAkademikaStore.getState().joinCourseByCode(created.data!.joinCode);
    expect(duplicateJoin.ok).toBe(false);
  });

  it('menolak publikasi tugas lampau, mengizinkan materi tanpa tenggat, dan memblokir pengumpulan lewat tenggat', async () => {
    const { useAkademikaStore } = await import('../useAkademikaStore');
    useAkademikaStore.getState().loginQuickDemo('dsn-1');

    const pastResult = useAkademikaStore.getState().createAssignment({
      courseId: 'kls-ppl',
      kind: 'tugas',
      title: 'Tugas Lampau',
      description: 'Harus ditolak',
      deadline: new Date(Date.now() - 60_000).toISOString(),
      attachments: [],
    });
    expect(pastResult.ok).toBe(false);

    const materiResult = useAkademikaStore.getState().createAssignment({
      courseId: 'kls-ppl',
      kind: 'materi',
      title: 'Slide Pertemuan 8',
      description: 'Materi tanpa tenggat',
      attachments: [
        {
          id: 'att-test-pdf',
          name: 'Pertemuan8.pdf',
          kind: 'file',
          sizeBytes: 1024,
          mimeType: 'application/pdf',
        },
      ],
    });
    expect(materiResult.ok).toBe(true);
    expect(materiResult.data?.kind).toBe('materi');
    expect(materiResult.data?.deadline).toBeUndefined();

    const futureResult = useAkademikaStore.getState().createAssignment({
      courseId: 'kls-ppl',
      kind: 'tugas',
      title: 'Tugas Valid',
      description: 'Harus diterima',
      deadline: new Date(Date.now() + 3600_000).toISOString(),
      attachments: [],
    });
    expect(futureResult.ok).toBe(true);

    // Mahasiswa Raka mengumpulkan tugas valid sebelum tenggat -> Berhasil
    useAkademikaStore.getState().loginQuickDemo('mhs-1');
    const subOk = useAkademikaStore
      .getState()
      .submitAssignment(futureResult.data!.id, 'Sudah tuntas', []);
    expect(subOk.ok).toBe(true);
    expect(subOk.data?.status).toBe('tepat_waktu');

    // Mahasiswa Raka mencoba mengumpulkan tugas tgs-4 (sudah lewat tenggat) -> Ditolak
    const subLate = useAkademikaStore.getState().submitAssignment('tgs-4', 'Maaf telat', []);
    expect(subLate.ok).toBe(false);

    // Mahasiswa Raka mencoba mengumpulkan Materi -> Ditolak
    const subMateri = useAkademikaStore
      .getState()
      .submitAssignment(materiResult.data!.id, 'Coba kirim', []);
    expect(subMateri.ok).toBe(false);
  });

  it('migrasi data lama otomatis menyuntikkan akun Admin default jika belum ada', async () => {
    const { createSeedSnapshot } = await import('../../data/seed');
    const { LocalStorageAkademikaRepository } = await import('../../data/repository');
    const snapshot = createSeedSnapshot();
    const withoutAdmin = {
      ...snapshot,
      users: snapshot.users.filter((u) => u.role !== 'admin'),
    };
    memoryStorage.set('no-admin-legacy', JSON.stringify(withoutAdmin));
    const loaded = new LocalStorageAkademikaRepository('no-admin-legacy').load();
    expect(loaded.users.some((u) => u.role === 'admin' && u.identifier === 'ADM001')).toBe(true);
  });

  it('admin dapat login, mengelola pengguna, kelas, anggota kelas, serta tugas/materi lintas dosen', async () => {
    const { useAkademikaStore } = await import('../useAkademikaStore');

    // Login Admin via ID Admin
    const admLogin = useAkademikaStore.getState().loginByIdentifier('admin', 'ADM001');
    expect(admLogin.ok).toBe(true);
    expect(useAkademikaStore.getState().getCurrentUser()?.role).toBe('admin');

    // Tambah mahasiswa baru & tolak duplikat NIM
    const createdUser = useAkademikaStore.getState().adminCreateUser({
      name: 'Salsa Kirana',
      role: 'mahasiswa',
      identifier: '22051204099',
      programStudi: 'Teknik Informatika',
      email: 'salsa@student.akademika.ac.id',
      phone: '0812-0000-1111',
      title: 'Mahasiswa Semester 6',
    });
    expect(createdUser.ok).toBe(true);
    const dupUser = useAkademikaStore.getState().adminCreateUser({
      name: 'Duplikat',
      role: 'mahasiswa',
      identifier: '22051204099',
      programStudi: 'TI',
      email: 'dup@akademika.ac.id',
      phone: '',
      title: '',
    });
    expect(dupUser.ok).toBe(false);

    // Tolak hapus akun admin sendiri & dosen yang masih mengampu kelas
    expect(useAkademikaStore.getState().adminDeleteUser('adm-1').ok).toBe(false);
    expect(useAkademikaStore.getState().adminDeleteUser('dsn-1').ok).toBe(false);

    // Admin buat kelas baru untuk dsn-2, tambahkan mahasiswa, lalu terbitkan materi di kelas tsb
    const createdCourse = useAkademikaStore.getState().createCourse({
      name: 'Keamanan Informasi',
      code: 'IF410',
      sks: 3,
      classGroup: 'IF-A',
      schedule: 'Kamis, 13.00 - 15.30',
      room: 'Lab Jaringan',
      theme: 'lavender',
      lecturerId: 'dsn-2',
    });
    expect(createdCourse.ok).toBe(true);
    expect(createdCourse.data?.lecturerId).toBe('dsn-2');

    const added = useAkademikaStore
      .getState()
      .adminAddStudentToCourse(createdCourse.data!.id, createdUser.data!.id);
    expect(added.ok).toBe(true);
    expect(added.data?.studentIds).toContain(createdUser.data!.id);

    const adminMateri = useAkademikaStore.getState().createAssignment({
      courseId: createdCourse.data!.id,
      kind: 'materi',
      title: 'Silabus Keamanan Informasi',
      description: 'Materi pembuka semester.',
      attachments: [],
    });
    expect(adminMateri.ok).toBe(true);

    // Reassign dosen pengampu ke dsn-1, keluarkan mahasiswa, hapus kelas & hapus user baru
    const reassigned = useAkademikaStore.getState().adminUpdateCourse(createdCourse.data!.id, {
      name: 'Keamanan Informasi Lanjut',
      code: 'IF410',
      sks: 3,
      classGroup: 'IF-A',
      schedule: 'Kamis, 13.00 - 15.30',
      room: 'Lab Jaringan',
      theme: 'mint',
      lecturerId: 'dsn-1',
    });
    expect(reassigned.ok).toBe(true);
    expect(reassigned.data?.lecturerId).toBe('dsn-1');

    expect(
      useAkademikaStore
        .getState()
        .adminRemoveStudentFromCourse(createdCourse.data!.id, createdUser.data!.id).ok,
    ).toBe(true);

    expect(useAkademikaStore.getState().adminDeleteCourse(createdCourse.data!.id).ok).toBe(true);
    expect(
      useAkademikaStore.getState().assignments.some((a) => a.id === adminMateri.data!.id),
    ).toBe(false);

    expect(useAkademikaStore.getState().adminDeleteUser(createdUser.data!.id).ok).toBe(true);
  });

  it('reset/kunci kode kelas dan arsip kelas berfungsi dengan validasi peran', async () => {
    const { useAkademikaStore } = await import('../useAkademikaStore');

    // Mahasiswa tidak boleh reset/kunci/arsip kelas
    useAkademikaStore.getState().loginQuickDemo('mhs-1');
    expect(useAkademikaStore.getState().resetCourseJoinCode('kls-imk').ok).toBe(false);
    expect(useAkademikaStore.getState().toggleCourseJoinCodeLock('kls-imk').ok).toBe(false);
    expect(useAkademikaStore.getState().setCourseArchived('kls-imk', true).ok).toBe(false);

    // Dosen non-pengampu (dsn-1) tidak boleh mengubah kls-imk (milik dsn-2)
    useAkademikaStore.getState().loginQuickDemo('dsn-1');
    expect(useAkademikaStore.getState().resetCourseJoinCode('kls-imk').ok).toBe(false);
    expect(useAkademikaStore.getState().setCourseArchived('kls-imk', true).ok).toBe(false);

    // Admin boleh reset kode kelas kls-imk
    useAkademikaStore.getState().loginQuickDemo('adm-1');
    const oldCode = useAkademikaStore.getState().courses.find((c) => c.id === 'kls-imk')!.joinCode;
    const resetRes = useAkademikaStore.getState().resetCourseJoinCode('kls-imk');
    expect(resetRes.ok).toBe(true);
    const newCode = resetRes.data!.joinCode;
    expect(newCode).toMatch(/^[A-Z0-9]{6}$/);
    expect(newCode).not.toBe(oldCode);

    // Mahasiswa tidak bisa masuk memakai kode lama
    useAkademikaStore.getState().loginQuickDemo('mhs-1');
    expect(useAkademikaStore.getState().joinCourseByCode(oldCode).ok).toBe(false);

    // Dosen pengampu (dsn-2) mengunci kode -> mahasiswa ditolak bergabung memakai kode baru
    useAkademikaStore.getState().loginQuickDemo('dsn-2');
    const lockRes = useAkademikaStore.getState().toggleCourseJoinCodeLock('kls-imk');
    expect(lockRes.ok).toBe(true);
    expect(lockRes.data?.joinCodeLocked).toBe(true);

    useAkademikaStore.getState().loginQuickDemo('mhs-1');
    expect(useAkademikaStore.getState().joinCourseByCode(newCode).ok).toBe(false);

    // Buka kunci kode, tetapi arsipkan kelas -> mahasiswa tetap ditolak
    useAkademikaStore.getState().loginQuickDemo('dsn-2');
    expect(useAkademikaStore.getState().toggleCourseJoinCodeLock('kls-imk').data?.joinCodeLocked).toBe(false);
    expect(useAkademikaStore.getState().setCourseArchived('kls-imk', true).data?.archived).toBe(true);

    useAkademikaStore.getState().loginQuickDemo('mhs-1');
    expect(useAkademikaStore.getState().joinCourseByCode(newCode).ok).toBe(false);

    // Pulihkan kelas -> mahasiswa dapat bergabung memakai kode baru
    useAkademikaStore.getState().loginQuickDemo('adm-1');
    expect(useAkademikaStore.getState().setCourseArchived('kls-imk', false).data?.archived).toBe(false);

    useAkademikaStore.getState().loginQuickDemo('mhs-1');
    expect(useAkademikaStore.getState().joinCourseByCode(newCode).ok).toBe(true);
  });
});
