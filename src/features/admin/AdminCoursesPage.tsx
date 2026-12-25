import { useMemo, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Archive,
  ArchiveRestore,
  BarChart3,
  BookOpen,
  CalendarClock,
  Check,
  Copy,
  Edit3,
  ExternalLink,
  Filter,
  Lock,
  MapPin,
  Plus,
  Save,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { useAkademikaStore } from '../../store/useAkademikaStore';
import type { Course, CourseTheme } from '../../shared/types/models';
import { AppShell } from '../../shared/components/AppShell';
import { EmptyState } from '../../shared/components/EmptyState';
import { SelectionDropdown } from '../../shared/components/SelectionDropdown';
import { COURSE_THEMES, COURSE_THEME_KEYS } from '../../shared/utils/courseTheme';
import { useSlidingClipIndicator } from '../../shared/hooks/useSlidingClipIndicator';

const SKS_OPTIONS = [1, 2, 3, 4, 6].map((n) => ({
  id: String(n),
  name: `${n} SKS`,
}));

export function AdminCoursesPage() {
  const users = useAkademikaStore((s) => s.users);
  const courses = useAkademikaStore((s) => s.courses);
  const assignments = useAkademikaStore((s) => s.assignments);
  const createCourse = useAkademikaStore((s) => s.createCourse);
  const adminUpdateCourse = useAkademikaStore((s) => s.adminUpdateCourse);
  const adminDeleteCourse = useAkademikaStore((s) => s.adminDeleteCourse);
  const setCourseArchived = useAkademikaStore((s) => s.setCourseArchived);
  const pushToast = useAkademikaStore((s) => s.pushToast);

  const lecturers = useMemo(() => users.filter((u) => u.role === 'dosen'), [users]);

  const [archiveTab, setArchiveTab] = useState<'aktif' | 'arsip'>('aktif');
  const [lecturerFilter, setLecturerFilter] = useState('semua');
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Course form fields
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [sks, setSks] = useState(3);
  const [classGroup, setClassGroup] = useState('');
  const [lecturerId, setLecturerId] = useState(lecturers[0]?.id ?? '');
  const [schedule, setSchedule] = useState('');
  const [room, setRoom] = useState('');
  const [theme, setTheme] = useState<CourseTheme>('yellow');
  const [error, setError] = useState('');
  const [errorSeq, setErrorSeq] = useState(0);

  const toggleBtnRef = useRef<HTMLButtonElement | null>(null);

  const activeCount = useMemo(() => courses.filter((c) => !c.archived).length, [courses]);
  const archivedCount = courses.length - activeCount;

  const archiveTabClip = useSlidingClipIndicator<HTMLDivElement>({
    activeKey: `${archiveTab}-${activeCount}-${archivedCount}`,
    radius: '9999px',
  });

  const filteredCourses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return courses.filter((c) => {
      const isArchived = Boolean(c.archived);
      if (archiveTab === 'aktif' && isArchived) return false;
      if (archiveTab === 'arsip' && !isArchived) return false;
      if (lecturerFilter !== 'semua' && c.lecturerId !== lecturerFilter) return false;
      if (!q) return true;
      const lecturer = users.find((u) => u.id === c.lecturerId);
      return (
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.classGroup.toLowerCase().includes(q) ||
        c.joinCode.toLowerCase().includes(q) ||
        (lecturer?.name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [courses, archiveTab, lecturerFilter, search, users]);

  const resetForm = () => {
    setEditingCourseId(null);
    setName('');
    setCode('');
    setSks(3);
    setClassGroup('');
    setLecturerId(lecturers[0]?.id ?? '');
    setSchedule('');
    setRoom('');
    setTheme('yellow');
    setError('');
  };

  const openCreateForm = () => {
    if (formOpen && !editingCourseId) {
      setFormOpen(false);
      return;
    }
    resetForm();
    setFormOpen(true);
  };

  const openEditForm = (course: Course) => {
    setEditingCourseId(course.id);
    setName(course.name);
    setCode(course.code);
    setSks(course.sks);
    setClassGroup(course.classGroup);
    setLecturerId(course.lecturerId);
    setSchedule(course.schedule);
    setRoom(course.room);
    setTheme(course.theme);
    setError('');
    setFormOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const closeForm = () => {
    toggleBtnRef.current?.focus();
    setFormOpen(false);
    resetForm();
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const payload = { name, code, sks, classGroup, lecturerId, schedule, room, theme };
    const result = editingCourseId
      ? adminUpdateCourse(editingCourseId, payload)
      : createCourse(payload);

    if (!result.ok) {
      setError(result.error ?? 'Gagal menyimpan kelas.');
      setErrorSeq((n) => n + 1);
      return;
    }
    closeForm();
  };

  const handleCopyCode = async (course: Course) => {
    try {
      await navigator.clipboard.writeText(course.joinCode);
    } catch {
      pushToast({
        title: 'Kode belum tersalin',
        description: `Salin kode ${course.joinCode} secara manual.`,
        variant: 'error',
      });
      return;
    }
    setCopiedId(course.id);
    window.setTimeout(() => setCopiedId((prev) => (prev === course.id ? null : prev)), 1500);
    pushToast({
      title: `Kode kelas ${course.joinCode} disalin`,
      description: `${course.name} (${course.classGroup})`,
      variant: 'info',
    });
  };

  return (
    <AppShell
      title="Kelola semua kelas"
      backTo="/admin/beranda"
      topBarActions={
        <button
          ref={toggleBtnRef}
          type="button"
          aria-expanded={formOpen}
          aria-controls="admin-course-form-panel"
          onClick={openCreateForm}
          className={`motion-press w-full sm:w-auto justify-center min-h-11 h-11 px-4 rounded-full text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 ${
            formOpen && !editingCourseId
              ? 'bg-white text-zinc-800 border border-zinc-200/80 hover:bg-zinc-100'
              : 'bg-brand text-white hover:bg-[#164694]'
          }`}
        >
          <Plus
            className={`w-4 h-4 transition-transform duration-200 ease-[var(--ease-out)] ${
              formOpen && !editingCourseId ? 'rotate-45' : ''
            }`}
          />
          <span>{formOpen && !editingCourseId ? 'Tutup form' : 'Buat kelas'}</span>
        </button>
      }
    >
      {/* Form Buat / Edit Kelas */}
      <div
        id="admin-course-form-panel"
        className="motion-reveal"
        data-open={formOpen}
        aria-hidden={!formOpen}
      >
        <div>
          <section className="lg-panel rounded-[28px] p-4 sm:p-6 mb-5">
            <h2 className="text-lg font-semibold text-zinc-900 mb-1">
              {editingCourseId ? 'Edit informasi kelas' : 'Buat kelas baru'}
            </h2>
            <p className="text-sm text-zinc-500 mb-5">
              Tetapkan dosen pengampu, jadwal, ruangan, dan warna identitas kelas
            </p>

            {lecturers.length === 0 ? (
              <p className="text-sm text-rose-700 bg-rose-50 rounded-2xl p-4 font-medium">
                Belum ada akun Dosen di sistem. Tambahkan akun Dosen terlebih dahulu di menu Pengguna.
              </p>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="ac-name" className="block text-sm font-medium text-zinc-700 mb-1.5">
                      Nama mata kuliah *
                    </label>
                    <input
                      id="ac-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Contoh: Arsitektur Perangkat Lunak"
                      className="w-full px-4 py-3 rounded-2xl border border-zinc-200 bg-zinc-50 text-base hover:border-zinc-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand transition-[border-color,background-color] duration-150"
                      required={formOpen}
                    />
                  </div>
                  <div>
                    <span aria-hidden="true" className="block text-sm font-medium text-zinc-700 mb-1.5">
                      Dosen pengampu *
                    </span>
                    <SelectionDropdown
                      label="Dosen pengampu *"
                      showLabel={false}
                      value={lecturerId}
                      onChange={setLecturerId}
                      items={lecturers.map((l) => ({
                        id: l.id,
                        name: l.name,
                        detail: `NIDN ${l.identifier} · ${l.programStudi}`,
                      }))}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label htmlFor="ac-code" className="block text-sm font-medium text-zinc-700 mb-1.5">
                      Kode mata kuliah *
                    </label>
                    <input
                      id="ac-code"
                      type="text"
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      placeholder="IF320"
                      className="w-full px-4 py-3 rounded-2xl border border-zinc-200 bg-zinc-50 text-base uppercase hover:border-zinc-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand transition-[border-color,background-color] duration-150"
                      required={formOpen}
                    />
                  </div>
                  <div>
                    <span aria-hidden="true" className="block text-sm font-medium text-zinc-700 mb-1.5">
                      SKS *
                    </span>
                    <SelectionDropdown
                      label="SKS *"
                      showLabel={false}
                      items={SKS_OPTIONS}
                      value={String(sks)}
                      onChange={(v) => setSks(Number(v))}
                    />
                  </div>
                  <div>
                    <label htmlFor="ac-group" className="block text-sm font-medium text-zinc-700 mb-1.5">
                      Rombongan kelas *
                    </label>
                    <input
                      id="ac-group"
                      type="text"
                      value={classGroup}
                      onChange={(e) => setClassGroup(e.target.value)}
                      placeholder="IF-C"
                      className="w-full px-4 py-3 rounded-2xl border border-zinc-200 bg-zinc-50 text-base uppercase hover:border-zinc-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand transition-[border-color,background-color] duration-150"
                      required={formOpen}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label htmlFor="ac-schedule" className="block text-sm font-medium text-zinc-700 mb-1.5">
                      Jadwal perkuliahan *
                    </label>
                    <input
                      id="ac-schedule"
                      type="text"
                      value={schedule}
                      onChange={(e) => setSchedule(e.target.value)}
                      placeholder="Selasa, 10.00 - 12.30"
                      className="w-full px-4 py-3 rounded-2xl border border-zinc-200 bg-zinc-50 text-base hover:border-zinc-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand transition-[border-color,background-color] duration-150"
                      required={formOpen}
                    />
                  </div>
                  <div>
                    <label htmlFor="ac-room" className="block text-sm font-medium text-zinc-700 mb-1.5">
                      Ruangan *
                    </label>
                    <input
                      id="ac-room"
                      type="text"
                      value={room}
                      onChange={(e) => setRoom(e.target.value)}
                      placeholder="Lab Rekayasa 1"
                      className="w-full px-4 py-3 rounded-2xl border border-zinc-200 bg-zinc-50 text-base hover:border-zinc-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand transition-[border-color,background-color] duration-150"
                      required={formOpen}
                    />
                  </div>
                </div>

                <div className="border-t border-zinc-100 pt-4">
                  <fieldset>
                    <legend className="text-sm font-medium text-zinc-700 mb-2.5">Warna kelas</legend>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                      {COURSE_THEME_KEYS.map((key) => {
                        const cfg = COURSE_THEMES[key];
                        const selected = theme === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setTheme(key)}
                            aria-pressed={selected}
                            className={`motion-press min-h-11 p-2.5 rounded-2xl ${cfg.cardBg} text-left flex items-center justify-between gap-2 cursor-pointer ${
                              selected ? 'font-bold opacity-100' : 'opacity-75 hover:opacity-100'
                            }`}
                          >
                            <span className="text-xs font-semibold text-zinc-900 truncate">
                              {cfg.label}
                            </span>
                            <span
                              className={`w-5 h-5 rounded-full shrink-0 flex items-center justify-center text-white ${
                                selected ? 'bg-brand' : cfg.dot
                              }`}
                            >
                              {selected && <Check className="w-3 h-3 motion-pop-in" />}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>
                </div>

                {error && (
                  <div
                    key={errorSeq}
                    role="alert"
                    className="motion-error-enter rounded-2xl bg-rose-50 p-3.5 text-sm font-semibold text-rose-700 flex items-center gap-2"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="pt-3 border-t border-zinc-100 flex flex-wrap items-center gap-2.5">
                  <button
                    type="submit"
                    className="motion-press min-h-11 px-6 py-2.5 rounded-full bg-brand text-white text-sm font-semibold hover:bg-[#164694] inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>{editingCourseId ? 'Simpan perubahan' : 'Buat kelas'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={closeForm}
                    className="motion-press min-h-11 px-5 py-2.5 rounded-full bg-zinc-100 text-zinc-700 text-sm font-semibold hover:bg-zinc-200 cursor-pointer"
                  >
                    Batal
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>
      </div>

      {/* Filter Bar */}
      <section className="lg-panel rounded-[28px] p-4 sm:p-6 mb-5 flex flex-col gap-4">
        <div
          ref={archiveTabClip.containerRef}
          className="relative inline-flex flex-wrap items-center gap-1.5 w-fit"
          role="group"
          aria-label="Status arsip kelas"
        >
          {(
            [
              { id: 'aktif', label: `Aktif (${activeCount})` },
              { id: 'arsip', label: `Diarsipkan (${archivedCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              data-pill-active={archiveTab === tab.id ? 'true' : undefined}
              aria-pressed={archiveTab === tab.id}
              onClick={() => setArchiveTab(tab.id)}
              className="motion-press min-h-11 whitespace-nowrap text-center px-4 py-2 rounded-full text-sm font-semibold cursor-pointer bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
            >
              {tab.label}
            </button>
          ))}
          <div
            ref={archiveTabClip.indicatorRef}
            aria-hidden="true"
            className="motion-clip-indicator flex flex-wrap items-center gap-1.5"
          >
            {(
              [
                { id: 'aktif', label: `Aktif (${activeCount})` },
                { id: 'arsip', label: `Diarsipkan (${archivedCount})` },
              ] as const
            ).map((tab) => (
              <span
                key={tab.id}
                className="min-h-11 inline-flex items-center whitespace-nowrap text-center px-4 py-2 rounded-full text-sm font-semibold bg-brand text-white"
              >
                {tab.label}
              </span>
            ))}
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="w-full md:w-80">
          <SelectionDropdown
            label="Filter dosen pengampu"
            showLabel={false}
            variant="filter"
            icon={Filter}
            neutral={lecturerFilter === 'semua'}
            value={lecturerFilter}
            onChange={setLecturerFilter}
            items={[
              {
                id: 'semua',
                name: 'Semua dosen pengampu',
                detail: `${courses.length} total kelas`,
                icon: BookOpen,
              },
              ...lecturers.map((l) => ({
                id: l.id,
                name: l.name,
                detail: `${courses.filter((c) => c.lecturerId === l.id).length} kelas`,
                icon: Users,
              })),
            ]}
          />
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="admin-course-search"
            name="admin-course-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kelas atau kode"
            aria-label="Cari kelas"
            className="w-full pl-10 pr-4 py-3 rounded-2xl border border-zinc-200 bg-zinc-50 text-sm text-zinc-900 placeholder:text-zinc-400 hover:border-zinc-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand transition-[border-color,background-color] duration-150"
          />
        </div>
        </div>
      </section>

      {/* Daftar Semua Kelas */}
      <div key={`${archiveTab}-${lecturerFilter}-${search}`} className="motion-panel-enter">
        {filteredCourses.length === 0 ? (
          <EmptyState
            title={archiveTab === 'arsip' ? 'Belum ada kelas yang diarsipkan' : 'Tidak ada kelas ditemukan'}
            description={
              archiveTab === 'arsip'
                ? 'Kelas yang diarsipkan akan tampil di sini dan dapat dipulihkan kapan saja.'
                : 'Coba ubah filter dosen atau kata kunci pencarian, atau buat kelas baru.'
            }
          />
        ) : (
          <div className="flex flex-col gap-3.5">
            {filteredCourses.map((course) => {
              const cfg = COURSE_THEMES[course.theme];
              const lecturer = users.find((u) => u.id === course.lecturerId);
              const tugasCount = assignments.filter(
                (a) => a.courseId === course.id && a.kind !== 'materi',
              ).length;
              const materiCount = assignments.filter(
                (a) => a.courseId === course.id && a.kind === 'materi',
              ).length;

              return (
                <article
                  key={course.id}
                  className="lg-panel rounded-[24px] p-4 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span
                        className={`px-3 py-1 rounded-full ${cfg.cardBg} text-zinc-900 text-xs font-semibold tabular-nums`}
                      >
                        {course.code} · {course.classGroup} · {course.sks} SKS
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleCopyCode(course)}
                        className="motion-press min-h-10 sm:min-h-7 px-3 py-1.5 sm:px-2.5 sm:py-1 rounded-full bg-zinc-100 hover:bg-brand hover:text-white text-xs font-semibold tabular-nums text-zinc-800 inline-flex items-center gap-1.5 cursor-pointer"
                        title="Salin kode gabung"
                      >
                        <span>{course.joinCode}</span>
                        {copiedId === course.id ? (
                          <Check className="w-3.5 h-3.5 motion-pop-in" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                      {course.joinCodeLocked && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-semibold">
                          <Lock className="w-3 h-3" />
                          Kode dikunci
                        </span>
                      )}
                      {course.archived && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-zinc-200 text-zinc-800 text-xs font-semibold">
                          <Archive className="w-3 h-3" />
                          Diarsipkan
                        </span>
                      )}
                    </div>

                    <h3 className="text-lg font-semibold text-zinc-900">{course.name}</h3>
                    <p className="text-sm text-zinc-700 font-medium mt-0.5">
                      Dosen: <span className="font-semibold text-zinc-950">{lecturer?.name ?? '-'}</span>
                    </p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-sm text-zinc-500">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarClock className="w-4 h-4" />
                        {course.schedule}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-4 h-4" />
                        {course.room}
                      </span>
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <Users className="w-4 h-4" />
                        {course.studentIds.length} mahasiswa · {tugasCount} tugas
                        {materiCount > 0 ? ` · ${materiCount} materi` : ''}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Link
                      to={`/kelas/${course.id}`}
                      className="motion-press group min-h-11 px-4 py-2.5 rounded-full bg-brand text-white text-sm font-semibold hover:bg-[#164694] inline-flex items-center gap-1.5"
                    >
                      <span>Buka kelas</span>
                      <ExternalLink className="w-3.5 h-3.5 motion-arrow-glide" />
                    </Link>
                    <Link
                      to={`/admin/monitoring?kelasId=${course.id}`}
                      className="motion-press min-h-11 px-3.5 py-2.5 rounded-full bg-zinc-100 text-zinc-800 hover:bg-zinc-200 text-sm font-semibold inline-flex items-center gap-1.5"
                    >
                      <BarChart3 className="w-3.5 h-3.5" />
                      <span>Monitoring</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => setCourseArchived(course.id, !course.archived)}
                      className="motion-press min-h-11 px-3.5 py-2.5 rounded-full bg-zinc-100 text-zinc-700 hover:bg-zinc-200 text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      title={course.archived ? 'Pulihkan Kelas' : 'Arsipkan Kelas'}
                    >
                      {course.archived ? (
                        <>
                          <ArchiveRestore className="w-3.5 h-3.5" />
                          <span>Pulihkan</span>
                        </>
                      ) : (
                        <>
                          <Archive className="w-3.5 h-3.5" />
                          <span>Arsipkan</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditForm(course)}
                      className="motion-press w-11 h-11 sm:w-10 sm:h-10 rounded-full bg-zinc-100 text-zinc-700 hover:bg-zinc-200 flex items-center justify-center cursor-pointer"
                      title="Edit Kelas"
                      aria-label={`Edit kelas ${course.name}`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>

                    {confirmDeleteId === course.id ? (
                      <div className="motion-item-enter flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            adminDeleteCourse(course.id);
                            setConfirmDeleteId(null);
                          }}
                          className="motion-press min-h-11 px-3 py-2.5 rounded-full bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 cursor-pointer"
                        >
                          Hapus?
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="motion-press min-h-11 px-2.5 py-2.5 rounded-full bg-zinc-100 text-zinc-700 text-sm font-semibold hover:bg-zinc-200 cursor-pointer"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(course.id)}
                        className="motion-press w-11 h-11 sm:w-10 sm:h-10 rounded-full bg-zinc-100 text-zinc-600 hover:bg-rose-100 hover:text-rose-700 flex items-center justify-center cursor-pointer"
                        title="Hapus Kelas"
                        aria-label={`Hapus kelas ${course.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
