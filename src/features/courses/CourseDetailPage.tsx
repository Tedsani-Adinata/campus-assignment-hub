import { TaskContextLink as Link } from '../../shared/components/TaskContextLink';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Archive,
  ArchiveRestore,
  BarChart3,
  BookOpen,
  CalendarClock,
  Check,
  ChevronRight,
  ClipboardList,
  ClipboardPlus,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  FileText,
  Link2,
  Lock,
  MapPin,
  Plus,
  RotateCcw,
  Trash2,
  Unlock,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react';
import { useAkademikaStore } from '../../store/useAkademikaStore';
import { downloadAttachment } from '../../data/fileStorage';
import type { Attachment } from '../../shared/types/models';
import { AppShell } from '../../shared/components/AppShell';
import { COURSE_THEMES } from '../../shared/utils/courseTheme';
import { AvatarBadge } from '../../shared/components/AvatarBadge';
import { EmptyState } from '../../shared/components/EmptyState';
import { SelectionDropdown } from '../../shared/components/SelectionDropdown';
import {
  SubmissionStatusBadge,
  getUrgencyStyles,
} from '../../shared/components/UrgencyBadge';
import {
  calculateUrgency,
  formatDateShortID,
  formatDateTimeID,
  formatFileSize,
  getCountdownInfo,
  sortClosestDeadlineFirst,
} from '../../shared/utils/date';
import { useSlidingClipIndicator } from '../../shared/hooks/useSlidingClipIndicator';
import { useSubtleParallax } from '../../shared/hooks/useSubtleParallax';

export function CourseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const currentUser = useAkademikaStore((s) =>
    s.users.find((u) => u.id === s.currentUserId) ?? null,
  );
  const users = useAkademikaStore((s) => s.users);
  const courses = useAkademikaStore((s) => s.courses);
  const assignments = useAkademikaStore((s) => s.assignments);
  const submissions = useAkademikaStore((s) => s.submissions);
  const deleteAssignment = useAkademikaStore((s) => s.deleteAssignment);
  const resetCourseJoinCode = useAkademikaStore((s) => s.resetCourseJoinCode);
  const toggleCourseJoinCodeLock = useAkademikaStore((s) => s.toggleCourseJoinCodeLock);
  const setCourseArchived = useAkademikaStore((s) => s.setCourseArchived);
  const adminAddStudentToCourse = useAkademikaStore((s) => s.adminAddStudentToCourse);
  const adminRemoveStudentFromCourse = useAkademikaStore((s) => s.adminRemoveStudentFromCourse);
  const pushToast = useAkademikaStore((s) => s.pushToast);

  const [activeTab, setActiveTab] = useState<'tugas' | 'anggota'>('tugas');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [studentToAdd, setStudentToAdd] = useState('');

  const tabClip = useSlidingClipIndicator<HTMLDivElement>({
    activeKey: `${activeTab}-${id ?? ''}`,
    radius: '9999px',
  });
  const bannerParallaxRef = useSubtleParallax<HTMLDivElement>(8);

  useEffect(() => {
    setActiveTab('tugas');
    setConfirmDeleteId(null);
    setCopiedCode(false);
  }, [id]);

  if (!currentUser) return null;

  const isAdmin = currentUser.role === 'admin';
  const isDosen = currentUser.role === 'dosen';
  const canManage = isAdmin || isDosen;
  const routePrefix = isAdmin ? '/admin' : '/dosen';
  const backRoute = isAdmin ? '/admin/kelas' : isDosen ? '/dosen/beranda' : '/mahasiswa/kelas';
  const course = courses.find((c) => c.id === id);

  const isAuthorized =
    course &&
    (isAdmin ||
      (isDosen && course.lecturerId === currentUser.id) ||
      (!canManage && course.studentIds.includes(currentUser.id)));

  if (!course || !isAuthorized) {
    return (
      <AppShell
        title="Detail Kelas"
        backTo={backRoute}
      >
        <EmptyState
          title="Kelas tidak ditemukan atau akses ditolak"
          description="Pastikan Anda adalah admin, dosen pengampu, atau mahasiswa yang sudah bergabung di kelas ini."
          action={
            <Link
              to={backRoute}
              className="motion-press px-5 py-2.5 rounded-full bg-brand text-white text-sm font-semibold hover:bg-[#164694]"
            >
              Kembali
            </Link>
          }
        />
      </AppShell>
    );
  }

  const theme = COURSE_THEMES[course.theme];
  const lecturer = users.find((u) => u.id === course.lecturerId);
  const enrolledStudents = users.filter((u) => course.studentIds.includes(u.id));
  const unenrolledStudents = users.filter(
    (u) => u.role === 'mahasiswa' && !course.studentIds.includes(u.id),
  );
  const effectiveStudentToAdd =
    unenrolledStudents.find((s) => s.id === studentToAdd)?.id ?? unenrolledStudents[0]?.id ?? '';
  const courseItems = assignments.filter((a) => a.courseId === course.id);
  const courseMaterials = [...courseItems]
    .filter((a) => a.kind === 'materi')
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const courseAssignments = sortClosestDeadlineFirst(
    courseItems.filter((a) => a.kind !== 'materi'),
  );
  const totalContentCount = courseMaterials.length + courseAssignments.length;

  const handleDownloadFile = async (att: Attachment) => {
    const ok = await downloadAttachment(att);
    if (ok) {
      pushToast({ title: 'Mengunduh berkas', description: att.name, variant: 'info' });
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(course.joinCode);
    } catch {
      pushToast({ title: 'Kode belum tersalin', description: 'Pilih dan salin kode kelas secara manual.', variant: 'error' });
      return;
    }
    setCopiedCode(true);
    pushToast({
      title: `Kode kelas ${course.joinCode} disalin`,
      description: 'Kode kelas siap dibagikan kepada mahasiswa.',
      variant: 'info',
    });
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  return (
    <AppShell
      title="Detail kelas"
      backTo={backRoute}
      headerActions={
        canManage ? (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setCourseArchived(course.id, !course.archived)}
              className="motion-press min-h-11 px-4 py-2.5 rounded-full bg-white text-zinc-800 hover:bg-zinc-100 text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {course.archived ? (
                <>
                  <ArchiveRestore className="w-4 h-4" />
                  <span>Pulihkan kelas</span>
                </>
              ) : (
                <>
                  <Archive className="w-4 h-4" />
                  <span>Arsipkan kelas</span>
                </>
              )}
            </button>
            <Link
              to={`${routePrefix}/buat-tugas?kelasId=${course.id}`}
              className="motion-press min-h-11 px-4 py-2.5 rounded-full bg-brand text-white text-sm font-semibold hover:bg-[#164694] inline-flex items-center gap-1.5"
            >
              <ClipboardPlus className="w-4 h-4" />
              <span>Buat tugas / materi</span>
            </Link>
          </div>
        ) : undefined
      }
    >
      {course.archived && (
        <div
          role="status"
          className="mb-5 rounded-[20px] bg-amber-100/90 text-amber-950 px-5 py-3.5 text-sm font-medium flex flex-wrap items-center justify-between gap-3"
        >
          <span className="inline-flex items-center gap-2">
            <Archive className="w-4 h-4 shrink-0" />
            Kelas ini sedang diarsipkan dan disembunyikan dari daftar kelas aktif. Pendaftaran baru ditutup.
          </span>
        </div>
      )}

      {/* Banner Informasi Kelas dengan efek parallax halus saat digulir */}
      <section className={`${theme.bannerBg} rounded-[28px] p-4 sm:p-6 md:p-7 mb-5 overflow-hidden`}>
        <div ref={bannerParallaxRef} className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="px-3 py-1 rounded-full bg-white/85 text-zinc-900 text-xs font-semibold tabular-nums">
                {course.code}
              </span>
              <span className="px-3 py-1 rounded-full bg-white/85 text-zinc-800 text-xs font-medium">
                Kelas {course.classGroup}
              </span>
              <span className="px-3 py-1 rounded-full bg-white/85 text-zinc-800 text-xs font-medium tabular-nums">
                {course.sks} SKS
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl leading-tight break-words font-semibold text-zinc-950 tracking-tight">{course.name}</h2>
            <p className="text-sm font-medium text-zinc-700 mt-1">
              Dosen pengampu: <span className="font-semibold text-zinc-950">{lecturer?.name ?? '-'}</span>
            </p>
            <div className="flex flex-wrap items-center gap-4 mt-3 text-sm text-zinc-700 font-medium">
              <span className="inline-flex flex-wrap items-center gap-1.5">
                <CalendarClock className="w-4 h-4" />
                {course.schedule}
              </span>
              <span className="inline-flex flex-wrap items-center gap-1.5">
                <MapPin className="w-4 h-4" />
                {course.room}
              </span>
              <span className="inline-flex flex-wrap items-center gap-1.5 tabular-nums">
                <Users className="w-4 h-4" />
                {enrolledStudents.length} mahasiswa
              </span>
            </div>
          </div>

          {/* Kode Kelas (Dosen & Admin) */}
          {canManage && (
            <div className="w-full sm:w-auto sm:min-w-[220px] pt-3 border-t border-zinc-900/10 sm:pt-0 sm:border-t-0 sm:border-l sm:pl-6">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-zinc-600">Kode kelas unik</p>
                {course.joinCodeLocked && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-xs font-semibold">
                    <Lock className="w-3 h-3" />
                    Dikunci
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 mt-1">
                <span className="whitespace-nowrap text-xl font-semibold tabular-nums tracking-[0.16em] text-zinc-950">
                  {course.joinCode}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="motion-press w-11 h-11 sm:w-10 sm:h-10 rounded-full bg-brand text-white flex items-center justify-center hover:bg-[#164694] cursor-pointer"
                    title="Salin kode kelas"
                    aria-label="Salin kode kelas"
                  >
                    {copiedCode ? (
                      <Check key="ok" className="w-3.5 h-3.5 motion-pop-in" />
                    ) : (
                      <Copy key="cp" className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => resetCourseJoinCode(course.id)}
                    className="motion-press w-11 h-11 sm:w-10 sm:h-10 rounded-full bg-white/85 text-zinc-800 hover:bg-white flex items-center justify-center cursor-pointer"
                    title="Reset kode kelas"
                    aria-label="Reset kode kelas"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleCourseJoinCodeLock(course.id)}
                    className={`motion-press w-11 h-11 sm:w-10 sm:h-10 rounded-full flex items-center justify-center cursor-pointer ${
                      course.joinCodeLocked
                        ? 'bg-amber-200 text-amber-950 hover:bg-amber-300'
                        : 'bg-white/85 text-zinc-800 hover:bg-white'
                    }`}
                    title={course.joinCodeLocked ? 'Buka kunci kode kelas' : 'Kunci kode kelas'}
                    aria-label={course.joinCodeLocked ? 'Buka kunci kode kelas' : 'Kunci kode kelas'}
                  >
                    {course.joinCodeLocked ? (
                      <Unlock className="w-3.5 h-3.5" />
                    ) : (
                      <Lock className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Pill Tabs: Tugas Kelas | Anggota (with GPU clip-path shared indicator) */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div
          ref={tabClip.containerRef}
          className="relative flex flex-wrap items-center gap-2 p-1.5 rounded-3xl bg-white"
        >
          <button
            type="button"
            data-pill-active={activeTab === 'tugas' ? 'true' : undefined}
            onClick={() => setActiveTab('tugas')}
            className="motion-press min-h-11 px-2.5 sm:px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 sm:gap-2 cursor-pointer text-zinc-600 hover:text-zinc-950"
          >
            <ClipboardList className="w-3.5 h-3.5 shrink-0" />
            <span>Tugas & Materi ({totalContentCount})</span>
          </button>
          <button
            type="button"
            data-pill-active={activeTab === 'anggota' ? 'true' : undefined}
            onClick={() => setActiveTab('anggota')}
            className="motion-press min-h-11 px-2.5 sm:px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 sm:gap-2 cursor-pointer text-zinc-600 hover:text-zinc-950"
          >
            <Users className="w-3.5 h-3.5 shrink-0" />
            <span>Anggota ({enrolledStudents.length})</span>
          </button>

          <div
            ref={tabClip.indicatorRef}
            aria-hidden="true"
            className="motion-clip-indicator flex flex-wrap items-center gap-2 p-1.5"
          >
            <span className="min-h-11 px-2.5 sm:px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 sm:gap-2 bg-brand text-white">
              <ClipboardList className="w-3.5 h-3.5 shrink-0" />
              <span>Tugas & Materi ({totalContentCount})</span>
            </span>
            <span className="min-h-11 px-2.5 sm:px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 sm:gap-2 bg-brand text-white">
              <Users className="w-3.5 h-3.5 shrink-0" />
              <span>Anggota ({enrolledStudents.length})</span>
            </span>
          </div>
        </div>

        {canManage && activeTab === 'tugas' && courseAssignments.length > 0 && (
          <Link
            to={`${routePrefix}/monitoring?kelasId=${course.id}`}
            className="motion-press min-h-11 px-4 py-2.5 rounded-full bg-white text-zinc-800 text-sm font-semibold hover:bg-zinc-100 inline-flex items-center gap-1.5"
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Pantau pengumpulan</span>
          </Link>
        )}
      </div>

      {/* TAB CONTENT (smooth cross-enter) */}
      <div key={activeTab} className="motion-panel-enter">
      {/* TAB 1: MATERI & TUGAS KELAS */}
      {activeTab === 'tugas' ? (
        totalContentCount === 0 ? (
          <EmptyState
            title="Belum ada tugas atau materi pada kelas ini"
            description={
              canManage
                ? 'Bagikan materi atau publikasikan tugas baru agar langsung tersedia bagi mahasiswa.'
                : 'Dosen belum membagikan materi atau tugas pada mata kuliah ini.'
            }
            action={
              canManage ? (
                <Link
                  to={`${routePrefix}/buat-tugas?kelasId=${course.id}`}
                  className="motion-press px-5 py-2.5 rounded-full bg-brand text-white text-sm font-semibold hover:bg-[#164694] inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Buat tugas / materi</span>
                </Link>
              ) : undefined
            }
          />
        ) : (
          <div className="flex flex-col gap-6">
            {/* Daftar Materi (tanpa tenggat & pengumpulan, lampiran langsung bisa diunduh) */}
            {courseMaterials.length > 0 && (
              <div className="flex flex-col gap-3.5">
                <h3 className="text-sm font-semibold tabular-nums text-zinc-700 px-1">
                  Materi kuliah ({courseMaterials.length})
                </h3>
                {courseMaterials.map((materi) => (
                  <article
                    key={materi.id}
                    className="lg-panel rounded-[24px] p-4 sm:p-6 flex flex-col gap-4"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-2">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-sky-100 text-sky-900">
                            <BookOpen className="w-3.5 h-3.5" />
                            Materi
                          </span>
                          <span className="text-sm text-zinc-500">
                            Dibagikan {formatDateShortID(materi.createdAt)}
                          </span>
                        </div>
                        <h4 className="text-lg font-semibold text-zinc-900">{materi.title}</h4>
                        <p className="text-sm text-zinc-600 mt-1.5 max-w-[72ch] leading-relaxed whitespace-pre-line">
                          {materi.description}
                        </p>
                      </div>

                      {canManage && (
                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <Link
                            to={`${routePrefix}/edit-tugas/${materi.id}`}
                            className="motion-press w-11 h-11 rounded-full bg-zinc-100 text-zinc-700 hover:bg-zinc-200 flex items-center justify-center"
                            title="Edit Materi"
                            aria-label="Edit materi"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </Link>
                          {confirmDeleteId === materi.id ? (
                            <div className="motion-item-enter flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  deleteAssignment(materi.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="motion-press min-h-11 px-3 py-2 rounded-full bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 cursor-pointer"
                              >
                                Hapus?
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="motion-press min-h-11 px-2.5 py-2 rounded-full bg-zinc-100 text-zinc-700 text-sm font-semibold hover:bg-zinc-200 cursor-pointer"
                              >
                                Batal
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(materi.id)}
                              className="motion-press w-11 h-11 rounded-full bg-zinc-100 text-zinc-600 hover:bg-rose-100 hover:text-rose-700 flex items-center justify-center cursor-pointer"
                              title="Hapus Materi"
                              aria-label="Hapus materi"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {materi.attachments.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-3 border-t border-zinc-100">
                        {materi.attachments.map((att) =>
                          att.kind === 'link' && att.url ? (
                            <a
                              key={att.id}
                              href={att.url}
                              target="_blank"
                              rel="noreferrer"
                              className="motion-press-subtle group max-w-full min-h-11 inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-zinc-100 hover:bg-brand hover:text-white text-sm font-semibold text-zinc-800"
                            >
                              <Link2 className="w-3.5 h-3.5 shrink-0" />
                              <span className="min-w-0 truncate">{att.name}</span>
                              <ExternalLink className="w-3.5 h-3.5 shrink-0 motion-arrow-glide" />
                            </a>
                          ) : (
                            <button
                              key={att.id}
                              type="button"
                              onClick={() => void handleDownloadFile(att)}
                              className="motion-press-subtle max-w-full min-h-11 inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-zinc-100 hover:bg-brand hover:text-white text-sm font-semibold text-zinc-800 cursor-pointer"
                            >
                              <FileText className="w-3.5 h-3.5 shrink-0" />
                              <span className="min-w-0 truncate">{att.name}</span>
                              <span className="text-xs opacity-75 shrink-0 whitespace-nowrap">({formatFileSize(att.sizeBytes)})</span>
                              <Download className="w-3.5 h-3.5 shrink-0" />
                            </button>
                          ),
                        )}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}

            {/* Daftar Tugas */}
            {courseAssignments.length > 0 && (
              <div className="flex flex-col gap-3.5">
                {courseMaterials.length > 0 && (
                  <h3 className="text-sm font-semibold tabular-nums text-zinc-700 px-1">
                    Tugas ({courseAssignments.length})
                  </h3>
                )}
                {courseAssignments.map((assignment) => {
                  const mySub = !canManage
                    ? submissions.find(
                        (s) => s.assignmentId === assignment.id && s.studentId === currentUser.id,
                      )
                    : undefined;

                  const doneCount = submissions.filter(
                    (s) => s.assignmentId === assignment.id && course.studentIds.includes(s.studentId),
                  ).length;
                  const pct =
                    enrolledStudents.length === 0
                      ? 0
                      : Math.round((doneCount / enrolledStudents.length) * 100);

                  const deadlineIso = assignment.deadline ?? assignment.createdAt;
                  const urgency = calculateUrgency(deadlineIso, Boolean(mySub));
                  const styles = getUrgencyStyles(urgency.level);
                  const countdown = getCountdownInfo(deadlineIso);

                  if (!canManage) {
                    return (
                      <Link
                        key={assignment.id}
                        to={`/mahasiswa/tugas/${assignment.id}`}
                        className="motion-press-subtle lg-panel hover:bg-white/85 rounded-[24px] p-4 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between items-start gap-4 lg:gap-8 group"
                      >
                        <div className="flex-1 min-w-0 w-full">
                          <h3 className="text-lg font-semibold text-zinc-900 group-hover:underline">
                            {assignment.title}
                          </h3>
                          <div className="flex flex-wrap items-center gap-2 mt-2 mb-1.5">
                            {mySub ? (
                              <SubmissionStatusBadge status={mySub.status} />
                            ) : (
                              <span className={`px-3 py-1 rounded-full text-xs font-semibold ${styles.badge}`}>
                                {countdown.isOverdue ? 'Pengumpulan ditutup' : urgency.label}
                              </span>
                            )}
                            <span className="text-sm font-medium tabular-nums text-zinc-500">
                              {mySub
                                ? `Dikumpulkan ${formatDateTimeID(mySub.submittedAt)}`
                                : `Tenggat ${formatDateTimeID(deadlineIso)} · ${countdown.compact}`}
                            </span>
                          </div>

                          <p className="text-sm text-zinc-600 mt-2 max-w-3xl line-clamp-2 leading-relaxed">
                            {assignment.description}
                          </p>
                        </div>

                        <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-zinc-800 group-hover:text-brand">
                          Lihat tugas <ChevronRight className="w-4 h-4 text-zinc-400 group-hover:text-brand motion-arrow-glide" aria-hidden="true" />
                        </span>
                      </Link>
                    );
                  }

                  return (
                    <article
                      key={assignment.id}
                      className="lg-panel rounded-[24px] p-4 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative overflow-hidden"
                    >
                      <div className="flex-1 min-w-0 w-full">
                        <h3 className="text-lg font-semibold text-zinc-900">{assignment.title}</h3>
                        <div className="flex flex-wrap items-center gap-2 mt-2 mb-1.5">
                          <span className="text-sm font-medium text-zinc-500">
                            Tenggat: {formatDateTimeID(deadlineIso)} · {countdown.compact}
                          </span>
                        </div>

                        <p className="text-sm text-zinc-600 mt-2 max-w-[72ch] line-clamp-2 leading-relaxed">
                          {assignment.description}
                        </p>
                      </div>

                      {/* Right Actions (Dosen) */}
                      <div className="flex flex-col gap-3 min-w-0 lg:w-64 lg:shrink-0">
                        <div className="min-w-[130px]">
                          <div className="flex flex-wrap items-center justify-between gap-3 text-sm mb-1.5">
                            <span className="text-zinc-500">Pengumpulan</span>
                            <span className="font-semibold tabular-nums text-zinc-900">
                              {doneCount}/{enrolledStudents.length} ({pct}%)
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-zinc-200 rounded-full overflow-hidden">
                            <div
                              className="h-full w-full bg-brand rounded-full motion-progress-fill"
                              style={{ transform: `scaleX(${pct / 100})` }}
                            />
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <Link
                            to={`${routePrefix}/monitoring?kelasId=${course.id}&tugasId=${assignment.id}`}
                            className="motion-press min-h-11 px-3.5 py-2 rounded-full bg-brand text-white text-sm font-semibold hover:bg-[#164694] inline-flex items-center gap-1"
                          >
                            <BarChart3 className="w-3.5 h-3.5" />
                            <span>Monitoring</span>
                          </Link>
                          <Link
                            to={`${routePrefix}/edit-tugas/${assignment.id}`}
                            className="motion-press w-11 h-11 rounded-full bg-zinc-100 text-zinc-700 hover:bg-zinc-200 flex items-center justify-center"
                            title="Edit Tugas"
                            aria-label="Edit tugas"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </Link>
                          {confirmDeleteId === assignment.id ? (
                            <div className="motion-item-enter flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  deleteAssignment(assignment.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="motion-press min-h-11 px-3 py-2 rounded-full bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 cursor-pointer"
                              >
                                Hapus?
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="motion-press min-h-11 px-2.5 py-2 rounded-full bg-zinc-100 text-zinc-700 text-sm font-semibold hover:bg-zinc-200 cursor-pointer"
                              >
                                Batal
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(assignment.id)}
                              className="motion-press w-11 h-11 rounded-full bg-zinc-100 text-zinc-600 hover:bg-rose-100 hover:text-rose-700 flex items-center justify-center cursor-pointer"
                              title="Hapus Tugas"
                              aria-label="Hapus tugas"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )
      ) : (
        /* TAB 2: ANGGOTA KELAS */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <section className="lg:col-span-4 lg-panel rounded-[28px] p-4 sm:p-6 h-fit">
            <h3 className="text-sm font-semibold text-zinc-900 mb-5">Dosen pengampu</h3>
            {lecturer && (
              <div className="flex items-center gap-3.5">
                <AvatarBadge name={lecturer.name} bg={lecturer.avatarBg} size="lg" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-zinc-900 truncate">{lecturer.name}</p>
                  <p className="text-sm tabular-nums text-zinc-500">NIDN {lecturer.identifier}</p>
                  <p className="text-sm text-zinc-500 truncate mt-0.5">{lecturer.email}</p>
                </div>
              </div>
            )}
          </section>

          <section className="lg:col-span-8 lg-panel rounded-[28px] p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <h3 className="text-sm font-semibold tabular-nums text-zinc-900">
                Daftar mahasiswa ({enrolledStudents.length})
              </h3>
              {canManage && (
                <span className="text-sm text-zinc-500">
                  Kode gabung: <span className="font-semibold tabular-nums text-zinc-900">{course.joinCode}</span>
                </span>
              )}
            </div>

            {/* Kontrol Admin: Tambah Mahasiswa langsung ke kelas */}
            {isAdmin && unenrolledStudents.length > 0 && (
              <div className="mb-5 pb-5 border-b border-zinc-100 flex flex-col sm:flex-row sm:items-end gap-3">
                <div className="flex-1 min-w-0">
                  <SelectionDropdown
                    label="Tambah mahasiswa ke kelas"
                    value={effectiveStudentToAdd}
                    onChange={setStudentToAdd}
                    items={unenrolledStudents.map((st) => ({
                      id: st.id,
                      name: st.name,
                      detail: `NIM ${st.identifier} · ${st.programStudi}`,
                    }))}
                  />
                </div>
                <button
                  type="button"
                  disabled={!effectiveStudentToAdd}
                  onClick={() => {
                    if (!effectiveStudentToAdd) return;
                    adminAddStudentToCourse(course.id, effectiveStudentToAdd);
                    setStudentToAdd('');
                  }}
                  className="motion-press min-h-12 px-5 py-3 rounded-full bg-brand text-white text-sm font-semibold hover:bg-[#164694] disabled:opacity-50 inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Tambahkan</span>
                </button>
              </div>
            )}

            {enrolledStudents.length === 0 ? (
              <p className="text-sm text-zinc-500 py-8 text-center">
                {canManage ? (
                  <>
                    Belum ada mahasiswa yang bergabung. Bagikan kode kelas{' '}
                    <strong>{course.joinCode}</strong>
                    {isAdmin ? ' atau tambahkan langsung di atas.' : '.'}
                  </>
                ) : (
                  'Belum ada mahasiswa lain yang terdaftar pada kelas ini.'
                )}
              </p>
            ) : (
              <div className="flex flex-col divide-y divide-zinc-100">
                {enrolledStudents.map((st) => {
                  const completedInCourse = canManage
                    ? submissions.filter(
                        (s) =>
                          s.studentId === st.id &&
                          courseAssignments.some((a) => a.id === s.assignmentId),
                      ).length
                    : 0;

                  return (
                    <div
                      key={st.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <AvatarBadge name={st.name} bg={st.avatarBg} size="md" />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-zinc-900 truncate">
                            {st.name}{' '}
                            {st.id === currentUser.id && (
                              <span className="text-emerald-600 font-medium">(Anda)</span>
                            )}
                          </p>
                          <p className="text-sm tabular-nums text-zinc-500 truncate">
                            NIM {st.identifier} · {st.programStudi}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {canManage && (
                          <span className="px-3 py-1 rounded-full bg-zinc-100 text-xs font-semibold tabular-nums text-zinc-700">
                            {completedInCourse}/{courseAssignments.length} tugas dikumpulkan
                          </span>
                        )}
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => adminRemoveStudentFromCourse(course.id, st.id)}
                            className="motion-press w-11 h-11 sm:w-9 sm:h-9 rounded-full bg-zinc-100 text-zinc-600 hover:bg-rose-100 hover:text-rose-700 flex items-center justify-center cursor-pointer"
                            title={`Keluarkan ${st.name} dari kelas`}
                            aria-label={`Keluarkan ${st.name} dari kelas`}
                          >
                            <UserMinus className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
      </div>
    </AppShell>
  );
}
