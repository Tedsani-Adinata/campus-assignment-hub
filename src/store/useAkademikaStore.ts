import { create } from 'zustand';
import { akademikaRepository } from '../data/repository';
import { clearAllFileBlobs, deleteFileBlob } from '../data/fileStorage';
import { createDefaultNotificationPrefs } from '../data/seed';
import type {
  AkademikaSnapshot,
  Assignment,
  AssignmentKind,
  Attachment,
  Course,
  CourseTheme,
  NotificationLog,
  NotificationPreferences,

  ReminderTier,
  Role,
  Submission,
  ToastItem,
  User,
} from '../shared/types/models';
import { generateUniqueClassCode } from '../shared/utils/classCode';
import { isDeadlineInFuture } from '../shared/utils/date';

interface ActionResult<T = undefined> {
  ok: boolean;
  error?: string;
  data?: T;
}

export interface CreateCourseInput {
  name: string;
  code: string;
  sks: number;
  classGroup: string;
  schedule: string;
  room: string;
  theme: CourseTheme;
  lecturerId?: string;
}

export interface UserInput {
  name: string;
  role: Role;
  identifier: string;
  programStudi: string;
  email: string;
  phone: string;
  title: string;
}

export interface AssignmentInput {
  courseId: string;
  kind?: AssignmentKind;
  title: string;
  description: string;
  deadline?: string; // ISO string (wajib untuk 'tugas', kosong untuk 'materi')
  attachments: Attachment[];
}

interface AkademikaStore extends AkademikaSnapshot {
  toasts: ToastItem[];

  // Helpers
  getCurrentUser: () => User | null;
  getUserNotificationPrefs: (userId: string) => NotificationPreferences;

  // Auth
  loginByIdentifier: (role: Role, identifier: string) => ActionResult<User>;
  loginQuickDemo: (userId: string) => ActionResult<User>;
  logout: () => void;

  // Courses
  createCourse: (input: CreateCourseInput) => ActionResult<Course>;
  joinCourseByCode: (rawCode: string) => ActionResult<Course>;
  resetCourseJoinCode: (courseId: string) => ActionResult<Course>;
  toggleCourseJoinCodeLock: (courseId: string) => ActionResult<Course>;
  setCourseArchived: (courseId: string, archived: boolean) => ActionResult<Course>;

  // Admin: Users & Courses Management
  adminCreateUser: (input: UserInput) => ActionResult<User>;
  adminUpdateUser: (userId: string, input: UserInput) => ActionResult<User>;
  adminDeleteUser: (userId: string) => ActionResult;
  adminUpdateCourse: (courseId: string, input: CreateCourseInput) => ActionResult<Course>;
  adminDeleteCourse: (courseId: string) => ActionResult;
  adminAddStudentToCourse: (courseId: string, studentId: string) => ActionResult<Course>;
  adminRemoveStudentFromCourse: (courseId: string, studentId: string) => ActionResult<Course>;

  // Assignments
  createAssignment: (input: AssignmentInput) => ActionResult<Assignment>;
  updateAssignment: (assignmentId: string, input: AssignmentInput) => ActionResult<Assignment>;
  deleteAssignment: (assignmentId: string) => ActionResult;

  // Submissions
  submitAssignment: (
    assignmentId: string,
    note: string,
    attachments: Attachment[],
  ) => ActionResult<Submission>;

  // Notifications
  updateNotificationPrefs: (patch: Partial<NotificationPreferences>) => void;
  toggleReminderTier: (tier: ReminderTier) => void;
  triggerSimulatedReminder: (assignmentId: string, tier: ReminderTier) => ActionResult;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  // Demo Reset & Toasts
  resetDemoData: () => void;
  pushToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const AVATAR_PALETTE = [
  '#fde68a',
  '#bfdbfe',
  '#fecdd3',
  '#a7f3d0',
  '#ddd6fe',
  '#fed7aa',
  '#c7d2fe',
];

function roleLabel(role: Role): string {
  if (role === 'admin') return 'Admin';
  if (role === 'dosen') return 'Dosen';
  return 'Mahasiswa';
}

function identifierLabel(role: Role): string {
  if (role === 'admin') return 'ID Admin';
  if (role === 'dosen') return 'NIDN';
  return 'NIM';
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function toSnapshot(state: AkademikaSnapshot): AkademikaSnapshot {
  return {
    version: state.version,
    users: state.users,
    courses: state.courses,
    assignments: state.assignments,
    submissions: state.submissions,
    notifications: state.notifications,
    notificationPrefs: state.notificationPrefs,
    currentUserId: state.currentUserId,
  };
}

const initialSnapshot = akademikaRepository.load();

export const useAkademikaStore = create<AkademikaStore>((set, get) => {
  const persist = () => {
    akademikaRepository.save(toSnapshot(get()));
  };

  return {
    ...initialSnapshot,
    toasts: [],

    getCurrentUser: () => {
      const { users, currentUserId } = get();
      if (!currentUserId) return null;
      return users.find((u) => u.id === currentUserId) ?? null;
    },

    getUserNotificationPrefs: (userId: string) => {
      return get().notificationPrefs[userId] ?? createDefaultNotificationPrefs();
    },

    pushToast: (toast) => {
      const id = makeId('toast');
      set((s) => ({ toasts: [...s.toasts.slice(-3), { ...toast, id }] }));
      window.setTimeout(() => {
        set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
      }, 4200);
    },

    dismissToast: (id) => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    },

    loginByIdentifier: (role, identifier) => {
      const cleaned = identifier.trim();
      if (!cleaned) {
        return {
          ok: false,
          error: `Masukkan ${identifierLabel(role)} terlebih dahulu.`,
        };
      }
      const matched = get().users.find(
        (u) => u.role === role && u.identifier.toLowerCase() === cleaned.toLowerCase(),
      );
      if (!matched) {
        return {
          ok: false,
          error: `${identifierLabel(role)} "${cleaned}" tidak terdaftar pada data Akademika.`,
        };
      }
      set({ currentUserId: matched.id });
      persist();
      get().pushToast({
        title: `Selamat datang, ${matched.name}`,
        description: `Masuk sebagai ${roleLabel(matched.role)}.`,
        variant: 'success',
      });
      return { ok: true, data: matched };
    },

    loginQuickDemo: (userId) => {
      const matched = get().users.find((u) => u.id === userId);
      if (!matched) {
        return { ok: false, error: 'Akun demo tidak ditemukan.' };
      }
      set({ currentUserId: matched.id });
      persist();
      get().pushToast({
        title: `Masuk sebagai ${matched.name}`,
        description: `${identifierLabel(matched.role)} ${matched.identifier}`,
        variant: 'success',
      });
      return { ok: true, data: matched };
    },

    logout: () => {
      set({ currentUserId: null });
      persist();
      get().pushToast({
        title: 'Berhasil keluar',
        description: 'Silakan pilih peran atau akun demo lain untuk melanjutkan.',
        variant: 'info',
      });
    },

    createCourse: (input) => {
      const user = get().getCurrentUser();
      if (!user || (user.role !== 'dosen' && user.role !== 'admin')) {
        return { ok: false, error: 'Hanya dosen atau admin yang dapat membuat kelas.' };
      }
      if (!input.name.trim() || !input.code.trim() || !input.classGroup.trim()) {
        return { ok: false, error: 'Nama mata kuliah, kode MK, dan kelas wajib diisi.' };
      }
      if (!input.schedule.trim() || !input.room.trim()) {
        return { ok: false, error: 'Jadwal dan ruangan kelas wajib diisi.' };
      }
      if (input.sks < 1 || input.sks > 6) {
        return { ok: false, error: 'Jumlah SKS harus antara 1 sampai 6.' };
      }

      let lecturerId = user.id;
      if (user.role === 'admin') {
        const assignedLecturer = get().users.find(
          (u) => u.id === input.lecturerId && u.role === 'dosen',
        );
        if (!assignedLecturer) {
          return { ok: false, error: 'Pilih dosen pengampu yang valid untuk kelas ini.' };
        }
        lecturerId = assignedLecturer.id;
      }

      const existingCodes = get().courses.map((c) => c.joinCode);
      const joinCode = generateUniqueClassCode(existingCodes);
      const newCourse: Course = {
        id: makeId('kls'),
        name: input.name.trim(),
        code: input.code.trim().toUpperCase(),
        sks: input.sks,
        classGroup: input.classGroup.trim().toUpperCase(),
        schedule: input.schedule.trim(),
        room: input.room.trim(),
        theme: input.theme,
        joinCode,
        lecturerId,
        studentIds: [],
        createdAt: new Date().toISOString(),
      };

      set((s) => ({ courses: [newCourse, ...s.courses] }));
      persist();
      get().pushToast({
        title: 'Kelas berhasil dibuat',
        description: `Kode kelas unik: ${joinCode}`,
        variant: 'success',
      });
      return { ok: true, data: newCourse };
    },

    adminCreateUser: (input) => {
      const current = get().getCurrentUser();
      if (!current || current.role !== 'admin') {
        return { ok: false, error: 'Hanya admin yang dapat menambah pengguna.' };
      }
      const name = input.name.trim();
      const identifier = input.identifier.trim();
      const programStudi = input.programStudi.trim();
      const email = input.email.trim();
      if (!name || !identifier || !programStudi || !email) {
        return { ok: false, error: 'Nama, nomor identitas, program studi, dan email wajib diisi.' };
      }
      const duplicate = get().users.find(
        (u) => u.identifier.toLowerCase() === identifier.toLowerCase(),
      );
      if (duplicate) {
        return {
          ok: false,
          error: `Nomor identitas "${identifier}" sudah terdaftar atas nama ${duplicate.name}.`,
        };
      }

      const prefix = input.role === 'admin' ? 'adm' : input.role === 'dosen' ? 'dsn' : 'mhs';
      const newUser: User = {
        id: makeId(prefix),
        name,
        role: input.role,
        identifier,
        programStudi,
        email,
        phone: input.phone.trim() || '-',
        title:
          input.title.trim() ||
          (input.role === 'admin'
            ? 'Administrator Sistem'
            : input.role === 'dosen'
              ? `Dosen Pengampu — ${programStudi}`
              : `Mahasiswa ${programStudi}`),
        avatarBg: AVATAR_PALETTE[get().users.length % AVATAR_PALETTE.length],
      };

      set((s) => ({
        users: [...s.users, newUser],
        notificationPrefs: {
          ...s.notificationPrefs,
          [newUser.id]: createDefaultNotificationPrefs(),
        },
      }));
      persist();
      get().pushToast({
        title: 'Pengguna berhasil ditambahkan',
        description: `${newUser.name} (${roleLabel(newUser.role)} • ${newUser.identifier})`,
        variant: 'success',
      });
      return { ok: true, data: newUser };
    },

    adminUpdateUser: (userId, input) => {
      const current = get().getCurrentUser();
      if (!current || current.role !== 'admin') {
        return { ok: false, error: 'Hanya admin yang dapat mengubah data pengguna.' };
      }
      const existing = get().users.find((u) => u.id === userId);
      if (!existing) {
        return { ok: false, error: 'Pengguna tidak ditemukan.' };
      }
      const name = input.name.trim();
      const identifier = input.identifier.trim();
      const programStudi = input.programStudi.trim();
      const email = input.email.trim();
      if (!name || !identifier || !programStudi || !email) {
        return { ok: false, error: 'Nama, nomor identitas, program studi, dan email wajib diisi.' };
      }
      const duplicate = get().users.find(
        (u) => u.id !== userId && u.identifier.toLowerCase() === identifier.toLowerCase(),
      );
      if (duplicate) {
        return {
          ok: false,
          error: `Nomor identitas "${identifier}" sudah digunakan oleh ${duplicate.name}.`,
        };
      }
      if (existing.role === 'admin' && input.role !== 'admin') {
        const adminCount = get().users.filter((u) => u.role === 'admin').length;
        if (existing.id === current.id || adminCount <= 1) {
          return {
            ok: false,
            error: 'Tidak dapat mengubah peran akun admin aktif atau satu-satunya admin.',
          };
        }
      }
      if (existing.role === 'dosen' && input.role !== 'dosen') {
        const ownsCourse = get().courses.some((c) => c.lecturerId === existing.id);
        if (ownsCourse) {
          return {
            ok: false,
            error: 'Dosen ini masih mengampu kelas. Pindahkan dosen pengampu kelas terlebih dahulu.',
          };
        }
      }

      const updated: User = {
        ...existing,
        name,
        role: input.role,
        identifier,
        programStudi,
        email,
        phone: input.phone.trim() || '-',
        title: input.title.trim() || existing.title,
      };

      set((s) => ({
        users: s.users.map((u) => (u.id === userId ? updated : u)),
      }));
      persist();
      get().pushToast({
        title: 'Data pengguna diperbarui',
        description: updated.name,
        variant: 'success',
      });
      return { ok: true, data: updated };
    },

    adminDeleteUser: (userId) => {
      const current = get().getCurrentUser();
      if (!current || current.role !== 'admin') {
        return { ok: false, error: 'Hanya admin yang dapat menghapus pengguna.' };
      }
      const target = get().users.find((u) => u.id === userId);
      if (!target) {
        return { ok: false, error: 'Pengguna tidak ditemukan.' };
      }
      if (target.id === current.id) {
        return { ok: false, error: 'Anda tidak dapat menghapus akun yang sedang digunakan.' };
      }
      if (target.role === 'admin' && get().users.filter((u) => u.role === 'admin').length <= 1) {
        return { ok: false, error: 'Harus tersisa minimal satu akun admin di sistem.' };
      }
      if (target.role === 'dosen') {
        const ownedCourses = get().courses.filter((c) => c.lecturerId === target.id);
        if (ownedCourses.length > 0) {
          return {
            ok: false,
            error: `Dosen ini masih mengampu ${ownedCourses.length} kelas. Ganti dosen pengampu atau hapus kelasnya terlebih dahulu.`,
          };
        }
      }

      const targetSubs = get().submissions.filter((sub) => sub.studentId === target.id);
      targetSubs.forEach((sub) => {
        sub.attachments
          .filter((att) => att.kind === 'file')
          .forEach((att) => void deleteFileBlob(att.id));
      });

      set((s) => {
        const nextPrefs = { ...s.notificationPrefs };
        delete nextPrefs[target.id];
        return {
          users: s.users.filter((u) => u.id !== target.id),
          courses: s.courses.map((c) => ({
            ...c,
            studentIds: c.studentIds.filter((sid) => sid !== target.id),
          })),
          submissions: s.submissions.filter((sub) => sub.studentId !== target.id),
          notifications: s.notifications.filter((n) => n.userId !== target.id),
          notificationPrefs: nextPrefs,
        };
      });
      persist();
      get().pushToast({
        title: 'Pengguna dihapus',
        description: `${target.name} telah dihapus dari sistem.`,
        variant: 'info',
      });
      return { ok: true };
    },

    adminUpdateCourse: (courseId, input) => {
      const current = get().getCurrentUser();
      if (!current || current.role !== 'admin') {
        return { ok: false, error: 'Hanya admin yang dapat mengubah data kelas.' };
      }
      const existing = get().courses.find((c) => c.id === courseId);
      if (!existing) {
        return { ok: false, error: 'Kelas tidak ditemukan.' };
      }
      if (!input.name.trim() || !input.code.trim() || !input.classGroup.trim()) {
        return { ok: false, error: 'Nama mata kuliah, kode MK, dan kelas wajib diisi.' };
      }
      if (!input.schedule.trim() || !input.room.trim()) {
        return { ok: false, error: 'Jadwal dan ruangan kelas wajib diisi.' };
      }
      if (input.sks < 1 || input.sks > 6) {
        return { ok: false, error: 'Jumlah SKS harus antara 1 sampai 6.' };
      }
      const lecturerId = input.lecturerId ?? existing.lecturerId;
      const validLecturer = get().users.find((u) => u.id === lecturerId && u.role === 'dosen');
      if (!validLecturer) {
        return { ok: false, error: 'Dosen pengampu yang dipilih tidak valid.' };
      }

      const updated: Course = {
        ...existing,
        name: input.name.trim(),
        code: input.code.trim().toUpperCase(),
        sks: input.sks,
        classGroup: input.classGroup.trim().toUpperCase(),
        schedule: input.schedule.trim(),
        room: input.room.trim(),
        theme: input.theme,
        lecturerId,
      };

      set((s) => ({
        courses: s.courses.map((c) => (c.id === courseId ? updated : c)),
      }));
      persist();
      get().pushToast({
        title: 'Perubahan kelas disimpan',
        description: `${updated.name} (${updated.classGroup})`,
        variant: 'success',
      });
      return { ok: true, data: updated };
    },

    adminDeleteCourse: (courseId) => {
      const current = get().getCurrentUser();
      if (!current || current.role !== 'admin') {
        return { ok: false, error: 'Hanya admin yang dapat menghapus kelas.' };
      }
      const target = get().courses.find((c) => c.id === courseId);
      if (!target) {
        return { ok: false, error: 'Kelas tidak ditemukan.' };
      }

      const courseAssignmentIds = new Set(
        get()
          .assignments.filter((a) => a.courseId === courseId)
          .map((a) => a.id),
      );
      const relatedAssignments = get().assignments.filter((a) => courseAssignmentIds.has(a.id));
      const relatedSubs = get().submissions.filter((sub) =>
        courseAssignmentIds.has(sub.assignmentId),
      );
      [
        ...relatedAssignments.flatMap((a) => a.attachments),
        ...relatedSubs.flatMap((s) => s.attachments),
      ]
        .filter((att) => att.kind === 'file')
        .forEach((att) => void deleteFileBlob(att.id));

      set((s) => ({
        courses: s.courses.filter((c) => c.id !== courseId),
        assignments: s.assignments.filter((a) => a.courseId !== courseId),
        submissions: s.submissions.filter((sub) => !courseAssignmentIds.has(sub.assignmentId)),
        notifications: s.notifications.filter(
          (n) => !n.assignmentId || !courseAssignmentIds.has(n.assignmentId),
        ),
      }));
      persist();
      get().pushToast({
        title: 'Kelas dihapus',
        description: `${target.name} (${target.classGroup}) beserta seluruh kontennya telah dihapus.`,
        variant: 'info',
      });
      return { ok: true };
    },

    adminAddStudentToCourse: (courseId, studentId) => {
      const current = get().getCurrentUser();
      if (!current || current.role !== 'admin') {
        return { ok: false, error: 'Hanya admin yang dapat menambah anggota kelas.' };
      }
      const course = get().courses.find((c) => c.id === courseId);
      if (!course) return { ok: false, error: 'Kelas tidak ditemukan.' };
      const student = get().users.find((u) => u.id === studentId && u.role === 'mahasiswa');
      if (!student) return { ok: false, error: 'Mahasiswa tidak ditemukan.' };
      if (course.studentIds.includes(studentId)) {
        return { ok: false, error: `${student.name} sudah terdaftar di kelas ini.` };
      }

      const updated: Course = {
        ...course,
        studentIds: [...course.studentIds, studentId],
      };
      set((s) => ({
        courses: s.courses.map((c) => (c.id === courseId ? updated : c)),
      }));
      persist();
      get().pushToast({
        title: 'Mahasiswa ditambahkan ke kelas',
        description: `${student.name} bergabung ke ${course.name}.`,
        variant: 'success',
      });
      return { ok: true, data: updated };
    },

    adminRemoveStudentFromCourse: (courseId, studentId) => {
      const current = get().getCurrentUser();
      if (!current || current.role !== 'admin') {
        return { ok: false, error: 'Hanya admin yang dapat mengeluarkan anggota kelas.' };
      }
      const course = get().courses.find((c) => c.id === courseId);
      if (!course) return { ok: false, error: 'Kelas tidak ditemukan.' };
      const student = get().users.find((u) => u.id === studentId);
      if (!course.studentIds.includes(studentId)) {
        return { ok: false, error: 'Mahasiswa tidak terdaftar di kelas ini.' };
      }

      const courseAssignmentIds = new Set(
        get()
          .assignments.filter((a) => a.courseId === courseId)
          .map((a) => a.id),
      );
      get()
        .submissions.filter(
          (sub) => sub.studentId === studentId && courseAssignmentIds.has(sub.assignmentId),
        )
        .flatMap((sub) => sub.attachments)
        .filter((att) => att.kind === 'file')
        .forEach((att) => void deleteFileBlob(att.id));

      const updated: Course = {
        ...course,
        studentIds: course.studentIds.filter((id) => id !== studentId),
      };
      set((s) => ({
        courses: s.courses.map((c) => (c.id === courseId ? updated : c)),
        submissions: s.submissions.filter(
          (sub) => !(sub.studentId === studentId && courseAssignmentIds.has(sub.assignmentId)),
        ),
      }));
      persist();
      get().pushToast({
        title: 'Mahasiswa dikeluarkan dari kelas',
        description: `${student?.name ?? 'Mahasiswa'} dikeluarkan dari ${course.name}.`,
        variant: 'info',
      });
      return { ok: true, data: updated };
    },

    joinCourseByCode: (rawCode) => {
      const user = get().getCurrentUser();
      if (!user || user.role !== 'mahasiswa') {
        return { ok: false, error: 'Hanya mahasiswa yang dapat bergabung ke kelas.' };
      }
      const code = rawCode.trim().toUpperCase();
      if (code.length !== 6) {
        return { ok: false, error: 'Kode kelas harus terdiri dari 6 karakter.' };
      }
      const target = get().courses.find((c) => c.joinCode.toUpperCase() === code);
      if (!target) {
        return { ok: false, error: `Kode kelas "${code}" tidak ditemukan. Periksa kembali kode dari dosen.` };
      }
      if (target.archived) {
        return {
          ok: false,
          error: `Kelas ${target.name} (${target.classGroup}) sedang diarsipkan dan tidak menerima pendaftaran baru.`,
        };
      }
      if (target.joinCodeLocked) {
        return {
          ok: false,
          error: `Kode kelas "${code}" sedang dinonaktifkan. Hubungi dosen atau admin untuk membuka pendaftaran.`,
        };
      }
      if (target.studentIds.includes(user.id)) {
        return { ok: false, error: `Anda sudah bergabung di kelas ${target.name} (${target.classGroup}).` };
      }

      const updated: Course = {
        ...target,
        studentIds: [...target.studentIds, user.id],
      };

      set((s) => ({
        courses: s.courses.map((c) => (c.id === target.id ? updated : c)),
      }));
      persist();
      get().pushToast({
        title: 'Berhasil bergabung ke kelas',
        description: `${target.name} (${target.classGroup}) ditambahkan ke daftar kelas Anda.`,
        variant: 'success',
      });
      return { ok: true, data: updated };
    },

    resetCourseJoinCode: (courseId) => {
      const user = get().getCurrentUser();
      if (!user || (user.role !== 'dosen' && user.role !== 'admin')) {
        return { ok: false, error: 'Hanya dosen pengampu atau admin yang dapat mereset kode kelas.' };
      }
      const target = get().courses.find(
        (c) => c.id === courseId && (user.role === 'admin' || c.lecturerId === user.id),
      );
      if (!target) {
        return { ok: false, error: 'Kelas tidak ditemukan atau Anda tidak memiliki akses.' };
      }
      const existingCodes = get().courses.map((c) => c.joinCode);
      const joinCode = generateUniqueClassCode(existingCodes);
      const updated: Course = { ...target, joinCode };
      set((s) => ({
        courses: s.courses.map((c) => (c.id === courseId ? updated : c)),
      }));
      persist();
      get().pushToast({
        title: 'Kode kelas direset',
        description: `Kode baru untuk ${target.name}: ${joinCode}`,
        variant: 'info',
      });
      return { ok: true, data: updated };
    },

    toggleCourseJoinCodeLock: (courseId) => {
      const user = get().getCurrentUser();
      if (!user || (user.role !== 'dosen' && user.role !== 'admin')) {
        return { ok: false, error: 'Hanya dosen pengampu atau admin yang dapat mengunci kode kelas.' };
      }
      const target = get().courses.find(
        (c) => c.id === courseId && (user.role === 'admin' || c.lecturerId === user.id),
      );
      if (!target) {
        return { ok: false, error: 'Kelas tidak ditemukan atau Anda tidak memiliki akses.' };
      }
      const nextLocked = !target.joinCodeLocked;
      const updated: Course = { ...target, joinCodeLocked: nextLocked };
      set((s) => ({
        courses: s.courses.map((c) => (c.id === courseId ? updated : c)),
      }));
      persist();
      get().pushToast({
        title: nextLocked ? 'Kode kelas dikunci' : 'Kode kelas dibuka kembali',
        description: nextLocked
          ? `Mahasiswa baru tidak dapat bergabung ke ${target.name} menggunakan kode.`
          : `Pendaftaran dengan kode ${target.joinCode} kembali aktif.`,
        variant: nextLocked ? 'warning' : 'success',
      });
      return { ok: true, data: updated };
    },

    setCourseArchived: (courseId, archived) => {
      const user = get().getCurrentUser();
      if (!user || (user.role !== 'dosen' && user.role !== 'admin')) {
        return { ok: false, error: 'Hanya dosen pengampu atau admin yang dapat mengarsipkan kelas.' };
      }
      const target = get().courses.find(
        (c) => c.id === courseId && (user.role === 'admin' || c.lecturerId === user.id),
      );
      if (!target) {
        return { ok: false, error: 'Kelas tidak ditemukan atau Anda tidak memiliki akses.' };
      }
      const updated: Course = { ...target, archived };
      set((s) => ({
        courses: s.courses.map((c) => (c.id === courseId ? updated : c)),
      }));
      persist();
      get().pushToast({
        title: archived ? 'Kelas diarsipkan' : 'Kelas dipulihkan',
        description: archived
          ? `${target.name} dipindahkan ke Arsip.`
          : `${target.name} kembali aktif.`,
        variant: 'info',
      });
      return { ok: true, data: updated };
    },

    createAssignment: (input) => {
      const user = get().getCurrentUser();
      if (!user || (user.role !== 'dosen' && user.role !== 'admin')) {
        return { ok: false, error: 'Hanya dosen atau admin yang dapat memublikasikan tugas atau materi.' };
      }
      const course = get().courses.find(
        (c) => c.id === input.courseId && (user.role === 'admin' || c.lecturerId === user.id),
      );
      if (!course) {
        return {
          ok: false,
          error: user.role === 'admin' ? 'Pilih kelas yang valid.' : 'Pilih kelas yang Anda ampu.',
        };
      }
      const kind: AssignmentKind = input.kind === 'materi' ? 'materi' : 'tugas';
      if (!input.title.trim() || !input.description.trim()) {
        return {
          ok: false,
          error:
            kind === 'materi'
              ? 'Judul dan deskripsi materi wajib diisi.'
              : 'Judul dan instruksi tugas wajib diisi.',
        };
      }
      if (kind === 'tugas' && (!input.deadline || !isDeadlineInFuture(input.deadline))) {
        return {
          ok: false,
          error: 'Tenggat waktu tidak valid. Tanggal dan jam tenggat harus lebih besar dari waktu sekarang.',
        };
      }

      const nowIso = new Date().toISOString();
      const newAssignment: Assignment = {
        id: makeId(kind === 'materi' ? 'mtr' : 'tgs'),
        courseId: course.id,
        kind,
        title: input.title.trim(),
        description: input.description.trim(),
        deadline: kind === 'tugas' ? input.deadline : undefined,
        attachments: input.attachments,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      set((s) => ({ assignments: [newAssignment, ...s.assignments] }));
      persist();
      get().pushToast({
        title: kind === 'materi' ? 'Materi berhasil dipublikasikan' : 'Tugas berhasil dipublikasikan',
        description: `${newAssignment.title} di kelas ${course.name}.`,
        variant: 'success',
      });
      return { ok: true, data: newAssignment };
    },

    updateAssignment: (assignmentId, input) => {
      const user = get().getCurrentUser();
      if (!user || (user.role !== 'dosen' && user.role !== 'admin')) {
        return { ok: false, error: 'Hanya dosen atau admin yang dapat mengubah tugas atau materi.' };
      }
      const existing = get().assignments.find((a) => a.id === assignmentId);
      if (!existing) {
        return { ok: false, error: 'Konten tidak ditemukan.' };
      }
      const course = get().courses.find(
        (c) => c.id === input.courseId && (user.role === 'admin' || c.lecturerId === user.id),
      );
      if (!course) {
        return {
          ok: false,
          error:
            user.role === 'admin'
              ? 'Kelas yang dipilih tidak valid.'
              : 'Kelas yang dipilih tidak valid atau bukan kelas Anda.',
        };
      }
      const kind: AssignmentKind = input.kind ?? existing.kind ?? 'tugas';
      if (!input.title.trim() || !input.description.trim()) {
        return {
          ok: false,
          error:
            kind === 'materi'
              ? 'Judul dan deskripsi materi wajib diisi.'
              : 'Judul dan instruksi tugas wajib diisi.',
        };
      }
      if (kind === 'tugas' && (!input.deadline || !isDeadlineInFuture(input.deadline))) {
        return {
          ok: false,
          error: 'Tenggat waktu tidak valid. Tanggal dan jam tenggat harus lebih besar dari waktu sekarang.',
        };
      }

      const updated: Assignment = {
        ...existing,
        courseId: course.id,
        kind,
        title: input.title.trim(),
        description: input.description.trim(),
        deadline: kind === 'tugas' ? input.deadline : undefined,
        attachments: input.attachments,
        updatedAt: new Date().toISOString(),
      };

      set((s) => ({
        assignments: s.assignments.map((a) => (a.id === assignmentId ? updated : a)),
      }));
      persist();
      get().pushToast({
        title: kind === 'materi' ? 'Perubahan materi disimpan' : 'Perubahan tugas disimpan',
        description: updated.title,
        variant: 'success',
      });
      return { ok: true, data: updated };
    },

    deleteAssignment: (assignmentId) => {
      const user = get().getCurrentUser();
      if (!user || (user.role !== 'dosen' && user.role !== 'admin')) {
        return { ok: false, error: 'Hanya dosen atau admin yang dapat menghapus tugas atau materi.' };
      }
      const target = get().assignments.find((a) => a.id === assignmentId);
      if (!target) {
        return { ok: false, error: 'Konten tidak ditemukan.' };
      }
      const ownerCourse = get().courses.find(
        (c) => c.id === target.courseId && (user.role === 'admin' || c.lecturerId === user.id),
      );
      if (!ownerCourse) {
        return { ok: false, error: 'Anda tidak memiliki izin menghapus konten ini.' };
      }

      const relatedSubs = get().submissions.filter((sub) => sub.assignmentId === assignmentId);
      const blobIds = [
        ...target.attachments.filter((att) => att.kind === 'file').map((att) => att.id),
        ...relatedSubs.flatMap((sub) =>
          sub.attachments.filter((att) => att.kind === 'file').map((att) => att.id),
        ),
      ];
      blobIds.forEach((blobId) => {
        void deleteFileBlob(blobId);
      });

      set((s) => ({
        assignments: s.assignments.filter((a) => a.id !== assignmentId),
        submissions: s.submissions.filter((sub) => sub.assignmentId !== assignmentId),
      }));
      persist();
      get().pushToast({
        title: target.kind === 'materi' ? 'Materi dihapus' : 'Tugas dihapus',
        description: `${target.title} telah dihapus dari kelas ${ownerCourse.name}.`,
        variant: 'info',
      });
      return { ok: true };
    },

    submitAssignment: (assignmentId, note, attachments) => {
      const user = get().getCurrentUser();
      if (!user || user.role !== 'mahasiswa') {
        return { ok: false, error: 'Hanya mahasiswa yang dapat mengumpulkan tugas.' };
      }
      const assignment = get().assignments.find((a) => a.id === assignmentId);
      if (!assignment) {
        return { ok: false, error: 'Tugas tidak ditemukan.' };
      }
      if (assignment.kind === 'materi') {
        return { ok: false, error: 'Materi tidak memerlukan pengumpulan tugas.' };
      }
      const enrolledCourse = get().courses.find(
        (c) => c.id === assignment.courseId && c.studentIds.includes(user.id),
      );
      if (!enrolledCourse) {
        return { ok: false, error: 'Anda tidak terdaftar pada kelas tugas ini.' };
      }

      const alreadySubmitted = get().submissions.find(
        (s) => s.assignmentId === assignmentId && s.studentId === user.id,
      );
      if (alreadySubmitted) {
        return { ok: false, error: 'Tugas ini sudah dikumpulkan sebelumnya.' };
      }

      const submittedAt = new Date().toISOString();
      if (
        assignment.deadline &&
        new Date(submittedAt).getTime() > new Date(assignment.deadline).getTime()
      ) {
        return {
          ok: false,
          error: 'Tenggat waktu sudah terlewati. Tugas tidak dapat dikumpulkan lagi.',
        };
      }

      const submission: Submission = {
        id: makeId('sub'),
        assignmentId,
        studentId: user.id,
        note: note.trim(),
        attachments,
        submittedAt,
        status: 'tepat_waktu',
      };

      set((s) => ({ submissions: [submission, ...s.submissions] }));
      persist();
      get().pushToast({
        title: 'Tugas berhasil dikumpulkan',
        description: 'Tercatat di sistem dan dipindahkan ke tab Dikumpulkan.',
        variant: 'success',
      });
      return { ok: true, data: submission };
    },

    updateNotificationPrefs: (patch) => {
      const user = get().getCurrentUser();
      if (!user) return;
      const current = get().getUserNotificationPrefs(user.id);
      set((s) => ({
        notificationPrefs: {
          ...s.notificationPrefs,
          [user.id]: { ...current, ...patch },
        },
      }));
      persist();
    },

    toggleReminderTier: (tier) => {
      const user = get().getCurrentUser();
      if (!user) return;
      const current = get().getUserNotificationPrefs(user.id);
      set((s) => ({
        notificationPrefs: {
          ...s.notificationPrefs,
          [user.id]: {
            ...current,
            tiers: {
              ...current.tiers,
              [tier]: !current.tiers[tier],
            },
          },
        },
      }));
      persist();
    },

    triggerSimulatedReminder: (assignmentId, tier) => {
      const user = get().getCurrentUser();
      if (!user) return { ok: false, error: 'Silakan login terlebih dahulu.' };
      const assignment = get().assignments.find((a) => a.id === assignmentId);
      if (!assignment) return { ok: false, error: 'Tugas tidak ditemukan.' };
      const course = get().courses.find((c) => c.id === assignment.courseId);
      const prefs = get().getUserNotificationPrefs(user.id);

      const tierText =
        tier === 'H-3'
          ? 'H-3 (3 hari sebelum tenggat)'
          : tier === 'H-1'
            ? 'H-1 (24 jam sebelum tenggat)'
            : '2 Jam Sebelum Tenggat';

      const title = `Pengingat ${tierText}: ${assignment.title}`;
      const message = `${course ? `${course.name} (${course.classGroup}) — ` : ''}Jangan lupa menyelesaikan tugas sebelum tenggat berakhir.`;

      const log: NotificationLog = {
        id: makeId('ntf'),
        userId: user.id,
        assignmentId: assignment.id,
        title,
        message,
        tier,
        createdAt: new Date().toISOString(),
        read: false,
      };

      set((s) => ({ notifications: [log, ...s.notifications] }));
      persist();

      // Panggil Browser Web Notifications API jika diizinkan dan tidak dinonaktifkan
      let sentBrowserNotification = false;
      if (
        !prefs.mutedByUser &&
        prefs.enabled &&
        typeof window !== 'undefined' &&
        'Notification' in window &&
        window.Notification.permission === 'granted'
      ) {
        try {
          new window.Notification(title, { body: message });
          sentBrowserNotification = true;
        } catch {
          sentBrowserNotification = false;
        }
      }

      get().pushToast({
        title: sentBrowserNotification ? `${title} (Browser + In-App)` : title,
        description: message,
        variant: tier === '2_JAM' ? 'warning' : 'info',
      });
      return { ok: true };
    },

    markNotificationRead: (id) => {
      set((s) => ({
        notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
      }));
      persist();
    },

    markAllNotificationsRead: () => {
      const user = get().getCurrentUser();
      if (!user) return;
      set((s) => ({
        notifications: s.notifications.map((n) =>
          n.userId === user.id ? { ...n, read: true } : n,
        ),
      }));
      persist();
    },

    resetDemoData: () => {
      void clearAllFileBlobs();
      const currentUserId = get().currentUserId;
      const fresh = akademikaRepository.reset();
      const preservedUser =
        currentUserId && fresh.users.some((u) => u.id === currentUserId) ? currentUserId : null;
      const nextSnapshot: AkademikaSnapshot = { ...fresh, currentUserId: preservedUser };
      akademikaRepository.save(nextSnapshot);
      set({ ...nextSnapshot });
      get().pushToast({
        title: 'Data demo dikembalikan ke awal',
        description: 'Seluruh kelas, tugas, dan pengumpulan dikembalikan ke data contoh awal.',
        variant: 'info',
      });
    },
  };
});
