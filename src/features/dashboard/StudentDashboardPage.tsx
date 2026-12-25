import { TaskContextLink as Link } from '../../shared/components/TaskContextLink';
import { CourseFilter } from './CourseFilter';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  FileText,
  Link2,
} from 'lucide-react';
import { useAkademikaStore } from '../../store/useAkademikaStore';
import { AppShell } from '../../shared/components/AppShell';
import { AvatarBadge } from '../../shared/components/AvatarBadge';
import { getUrgencyStyles, SubmissionStatusBadge } from '../../shared/components/UrgencyBadge';
import { DeadlineCalendar, type CalendarAssignmentItem } from '../../shared/components/DeadlineCalendar';
import { ActivityInbox, type ActivityInboxItem } from '../../shared/components/ActivityInbox';
import { EmptyState } from '../../shared/components/EmptyState';
import { useSlidingClipIndicator } from '../../shared/hooks/useSlidingClipIndicator';
import { useInViewReveal } from '../../shared/hooks/useInViewReveal';
import {
  calculateUrgency,
  formatDateTimeID,
  formatTimeID,
  getCountdownInfo,
  sortClosestDeadlineFirst,
} from '../../shared/utils/date';

type TaskTab = 'ditugaskan' | 'terlewat' | 'selesai';

export function StudentDashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const currentUser = useAkademikaStore((s) =>
    s.users.find((u) => u.id === s.currentUserId) ?? null,
  );
  const courses = useAkademikaStore((s) => s.courses);
  const assignments = useAkademikaStore((s) => s.assignments);
  const submissions = useAkademikaStore((s) => s.submissions);
  const notifications = useAkademikaStore((s) => s.notifications);

  const courseFilter = searchParams.get('kelas') || 'semua';
  const updateFilters = (updates: Record<string, string>) => {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      Object.entries(updates).forEach(([key, value]) => {
        if (value === 'semua' || value === 'ditugaskan') next.delete(key);
        else next.set(key, value);
      });
      return next;
    }, { replace: true });
  };
  const setCourseFilter = (value: string) => updateFilters({ kelas: value });
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [remindersOpen, setRemindersOpen] = useState(false);

  const rawTab = searchParams.get('tab');
  const activeTab: TaskTab =
    rawTab === 'terlewat' || rawTab === 'selesai' ? rawTab : 'ditugaskan';

  const setActiveTab = (tab: TaskTab) => updateFilters({ tab });

  const taskTabsClip = useSlidingClipIndicator<HTMLDivElement>({
    activeKey: `${activeTab}-${courseFilter}`,
    radius: '9999px',
  });
  const remindersRevealRef = useInViewReveal<HTMLDivElement>();

  // Perbarui sisa waktu setiap 30 detik agar countdown pada beranda selalu akurat
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const myCourses = useMemo(
    () =>
      currentUser
        ? courses.filter((c) => c.studentIds.includes(currentUser.id) && !c.archived)
        : [],
    [courses, currentUser],
  );
  const myCourseMap = useMemo(() => new Map(myCourses.map((c) => [c.id, c])), [myCourses]);

  const mySubmissionsByAssignment = useMemo(() => {
    if (!currentUser) return new Map<string, boolean>();
    return new Map(
      submissions
        .filter((s) => s.studentId === currentUser.id)
        .map((s) => [s.assignmentId, true]),
    );
  }, [submissions, currentUser]);

  const allMyAssignments = useMemo(
    () =>
      sortClosestDeadlineFirst(
        assignments.filter(
          (a) => myCourseMap.has(a.courseId) && a.kind !== 'materi' && Boolean(a.deadline),
        ),
      ),
    [assignments, myCourseMap],
  );

  // Tugas aktif (belum dikumpulkan) terurut otomatis dari tenggat terdekat
  const activeAssignments = useMemo(() => {
    return allMyAssignments
      .filter((a) => !mySubmissionsByAssignment.has(a.id) && Boolean(a.deadline))
      .map((assignment) => {
        const deadlineIso = assignment.deadline!;
        return {
          assignment,
          deadlineIso,
          course: myCourseMap.get(assignment.courseId),
          urgency: calculateUrgency(deadlineIso, false, nowMs),
          countdown: getCountdownInfo(deadlineIso, nowMs),
        };
      });
  }, [allMyAssignments, mySubmissionsByAssignment, myCourseMap, nowMs]);

  // Tugas selesai (padanan tab "Dikumpulkan" di Google Classroom)
  const completedAssignments = useMemo(() => {
    if (!currentUser) return [];
    return submissions
      .filter((s) => s.studentId === currentUser.id)
      .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())
      .map((submission) => {
        const assignment = assignments.find((a) => a.id === submission.assignmentId);
        const course = assignment ? courses.find((c) => c.id === assignment.courseId) : undefined;
        return { submission, assignment, course };
      })
      .filter((item): item is {
        submission: (typeof submissions)[number];
        assignment: (typeof assignments)[number];
        course: (typeof courses)[number] | undefined;
      } => Boolean(item.assignment));
  }, [currentUser, submissions, assignments, courses]);

  const assignedAllCount = useMemo(
    () => activeAssignments.filter((i) => !i.countdown.isOverdue).length,
    [activeAssignments],
  );
  const missingAllCount = useMemo(
    () => activeAssignments.filter((i) => i.countdown.isOverdue).length,
    [activeAssignments],
  );

  const filteredAssigned = useMemo(
    () =>
      activeAssignments.filter(
        (item) =>
          !item.countdown.isOverdue &&
          (courseFilter === 'semua' || item.assignment.courseId === courseFilter),
      ),
    [activeAssignments, courseFilter],
  );

  const filteredMissing = useMemo(
    () =>
      activeAssignments.filter(
        (item) =>
          item.countdown.isOverdue &&
          (courseFilter === 'semua' || item.assignment.courseId === courseFilter),
      ),
    [activeAssignments, courseFilter],
  );

  const filteredDone = useMemo(
    () =>
      completedAssignments.filter(
        (item) => courseFilter === 'semua' || item.assignment.courseId === courseFilter,
      ),
    [completedAssignments, courseFilter],
  );

  const calendarItems: CalendarAssignmentItem[] = useMemo(() => {
    return allMyAssignments.map((assignment) => ({
      assignment,
      course: myCourseMap.get(assignment.courseId),
      isCompleted: mySubmissionsByAssignment.has(assignment.id),
      linkTo: `/mahasiswa/tugas/${assignment.id}`,
    }));
  }, [allMyAssignments, myCourseMap, mySubmissionsByAssignment]);

  const inboxItems: ActivityInboxItem[] = useMemo(() => {
    if (!currentUser) return [];
    const myLogs = notifications.filter((n) => n.userId === currentUser.id);
    if (myLogs.length > 0) {
      return myLogs.slice(0, 4).map((n) => {
        const assignment = assignments.find((a) => a.id === n.assignmentId);
        const course = assignment ? myCourseMap.get(assignment.courseId) : undefined;
        return {
          id: n.id,
          title: n.tier ? `Pengingat ${n.tier.replace('_', ' ')}` : 'Notifikasi',
          subtitle: course ? `${course.name} (${course.classGroup})` : n.title,
          body: n.message,
          avatarName: course?.name ?? 'Akademika',
          avatarBg: n.tier === '2_JAM' ? '#fecdd3' : n.tier === 'H-1' ? '#fde68a' : '#bfdbfe',
          meta: formatTimeID(n.createdAt),
          linkTo: n.assignmentId ? `/mahasiswa/tugas/${n.assignmentId}` : '/mahasiswa/notifikasi',
        };
      });
    }
    // Fallback: tampilkan 3 tugas paling mendesak jika belum ada log notifikasi
    return activeAssignments.slice(0, 3).map((item) => ({
      id: item.assignment.id,
      title: item.assignment.title,
      subtitle: item.course?.name ?? 'Kelas',
      body: `Tenggat ${formatDateTimeID(item.deadlineIso)} WIB`,
      avatarName: item.course?.name ?? 'Tugas',
      avatarBg:
        item.urgency.level === 'merah'
          ? '#fecdd3'
          : item.urgency.level === 'kuning'
            ? '#fde68a'
            : '#a7f3d0',
      meta: item.countdown.compact,
      linkTo: `/mahasiswa/tugas/${item.assignment.id}`,
    }));
  }, [currentUser, notifications, assignments, myCourseMap, activeAssignments]);

  if (!currentUser) return null;

  const completedCount = mySubmissionsByAssignment.size;
  const currentActiveList = activeTab === 'terlewat' ? filteredMissing : filteredAssigned;

  return (
    <AppShell>
      {/* Top Overview Strip: Profil Ringkas + Statistik Utama */}
      <section className="lg-panel rounded-[28px] p-4 sm:p-5 md:px-6 mb-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex items-center gap-4 min-w-0">
          <AvatarBadge
            name={currentUser.name}
            bg={currentUser.avatarBg}
            size="lg"
          />
          <div className="min-w-0">
            <h1 className="text-lg font-semibold text-zinc-900 break-words">{currentUser.name}</h1>
            <p className="text-sm text-zinc-500 tabular-nums break-words">
              {currentUser.programStudi} · NIM {currentUser.identifier}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-y-4 sm:divide-x divide-zinc-100 lg:min-w-[440px]">
          <button
            type="button"
            onClick={() => setActiveTab('ditugaskan')}
            className="motion-press px-2 sm:px-3 py-1.5 min-h-11 rounded-2xl text-center hover:opacity-75 cursor-pointer"
          >
            <p className="text-2xl font-semibold tabular-nums text-zinc-950">{assignedAllCount}</p>
            <p className="text-sm font-medium text-zinc-500 mt-0.5">Ditugaskan</p>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('terlewat')}
            className="motion-press px-2 sm:px-3 py-1.5 min-h-11 rounded-2xl text-center hover:opacity-75 cursor-pointer"
          >
            <p className="text-2xl font-semibold tabular-nums text-rose-600">{missingAllCount}</p>
            <p className="text-sm font-medium text-zinc-500 mt-0.5">Terlewat</p>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('selesai')}
            className="motion-press px-2 sm:px-3 py-1.5 min-h-11 rounded-2xl text-center hover:opacity-75 cursor-pointer"
          >
            <p className="text-2xl font-semibold tabular-nums text-emerald-700">{completedCount}</p>
            <p className="text-sm font-medium text-zinc-500 mt-0.5">Dikumpulkan</p>
          </button>
          <Link
            to="/mahasiswa/kelas"
            className="motion-press px-2 sm:px-3 py-1.5 min-h-11 rounded-2xl text-center hover:opacity-75"
          >
            <p className="text-2xl font-semibold tabular-nums text-zinc-950">{myCourses.length}</p>
            <p className="text-sm font-medium text-zinc-500 mt-0.5">Kelas</p>
          </Link>
        </div>
      </section>

      {/* Main F-Pattern Grid: Daftar Tugas (Kiri, 3 Tab ala Google Classroom) + Kalender & Pengingat (Kanan) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (8 cols): Fokus Utama — Daftar Tugas */}
        <div className="lg:col-span-8 flex flex-col gap-5">
          <section className="lg-panel rounded-[28px] p-4 sm:p-6">
            {/* Header + Filter Kelas */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div className="min-w-0">
                <h2 className="text-lg font-semibold text-zinc-900">Daftar tugas</h2>
                <p className="text-sm text-zinc-500 mt-0.5">
                  {activeTab === 'selesai'
                    ? 'Tugas yang sudah Anda kumpulkan sebelum tenggat'
                    : activeTab === 'terlewat'
                      ? 'Tugas yang melewati tenggat dan pengumpulannya ditutup'
                      : 'Tenggat terdekat ditampilkan lebih dahulu'}
                </p>
              </div>

              <CourseFilter courses={myCourses} value={courseFilter} onChange={setCourseFilter} />
            </div>

            {/* 3 Tab ala Google Classroom: Ditugaskan • Terlewat • Selesai */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-zinc-100">
              <div
                ref={taskTabsClip.containerRef}
                className="relative flex flex-wrap items-center gap-2"
                role="tablist"
                aria-label="Status daftar tugas"
                onKeyDown={(event) => {
                  const tabs = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
                  const current = tabs.indexOf(document.activeElement as HTMLButtonElement);
                  if (current < 0) return;
                  let next = current;
                  if (event.key === 'ArrowRight') next = (current + 1) % tabs.length;
                  else if (event.key === 'ArrowLeft') next = (current - 1 + tabs.length) % tabs.length;
                  else if (event.key === 'Home') next = 0;
                  else if (event.key === 'End') next = tabs.length - 1;
                  else return;
                  event.preventDefault();
                  tabs[next].focus();
                  setActiveTab(tabs[next].dataset.tab as TaskTab);
                }}
              >
                {(
                  [
                    { id: 'ditugaskan', label: 'Ditugaskan', count: filteredAssigned.length },
                    { id: 'terlewat', label: 'Terlewat', count: filteredMissing.length },
                    { id: 'selesai', label: 'Dikumpulkan', count: filteredDone.length },
                  ] as const
                ).map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      data-tab={tab.id}
                      data-pill-active={isActive ? 'true' : undefined}
                      id={`task-tab-${tab.id}`}
                      tabIndex={isActive ? 0 : -1}
                      aria-selected={isActive}
                      onClick={() => setActiveTab(tab.id)}
                      className="motion-press min-h-11 px-3.5 sm:px-4 py-2 rounded-full text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
                    >
                      <span>{tab.label}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-xs font-semibold tabular-nums ${
                          tab.id === 'terlewat' && tab.count > 0
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-white text-zinc-600'
                        }`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
                <div
                  ref={taskTabsClip.indicatorRef}
                  aria-hidden="true"
                  className="motion-clip-indicator flex flex-wrap items-center gap-2"
                >
                  {(
                    [
                      { id: 'ditugaskan', label: 'Ditugaskan', count: filteredAssigned.length },
                      { id: 'terlewat', label: 'Terlewat', count: filteredMissing.length },
                      { id: 'selesai', label: 'Dikumpulkan', count: filteredDone.length },
                    ] as const
                  ).map((tab) => (
                    <span
                      key={tab.id}
                      className="lg-pill-lens min-h-11 px-3.5 sm:px-4 py-2 rounded-full text-sm font-semibold inline-flex items-center gap-1.5 bg-brand text-white"
                    >
                      <span>{tab.label}</span>
                      <span className="px-1.5 py-0.5 rounded-full text-xs font-semibold tabular-nums bg-white/20 text-white">
                        {tab.count}
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Konten Tab: Ditugaskan & Terlewat */}
            <div key={`${activeTab}-${courseFilter}`} className="motion-panel-enter">
            {activeTab !== 'selesai' ? (
              currentActiveList.length === 0 ? (
                <EmptyState
                  title={
                    activeTab === 'terlewat'
                      ? 'Tidak ada tugas yang terlewat'
                      : courseFilter !== 'semua'
                        ? 'Tidak ada tugas dengan tenggat mendatang di kelas ini'
                        : 'Tidak ada tugas dengan tenggat mendatang'
                  }
                  description={
                    activeTab === 'terlewat'
                      ? 'Tidak ada tugas yang melewati tenggat dalam pilihan kelas ini.'
                      : filteredMissing.length > 0
                        ? `Ada ${filteredMissing.length} tugas yang telah melewati tenggat dan ditutup.`
                        : courseFilter !== 'semua'
                        ? 'Pilih Semua Kelas untuk melihat tugas aktif di mata kuliah lainnya.'
                        : 'Belum ada tugas yang perlu dikumpulkan saat ini. Pengumpulan sebelumnya tersedia di tab Dikumpulkan.'
                  }
                  action={
                    activeTab === 'ditugaskan' && filteredMissing.length > 0 ? (
                      <button type="button" onClick={() => setActiveTab('terlewat')} className="motion-press px-5 py-2.5 rounded-full bg-brand text-white text-sm font-semibold cursor-pointer">Lihat tugas terlewat</button>
                    ) : courseFilter !== 'semua' ? (
                      <button
                        type="button"
                        onClick={() => setCourseFilter('semua')}
                        className="motion-press px-5 py-2.5 rounded-full bg-brand text-white text-sm font-semibold cursor-pointer"
                      >
                        Tampilkan Semua Kelas
                      </button>
                    ) : activeTab === 'ditugaskan' ? (
                      <button
                        type="button"
                        onClick={() => setActiveTab('selesai')}
                        className="motion-press px-5 py-2.5 rounded-full bg-brand text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Lihat tugas dikumpulkan</span>
                      </button>
                    ) : undefined
                  }
                />
              ) : (
                <div className="flex flex-col divide-y divide-zinc-100">
                  {currentActiveList.map(({ assignment, deadlineIso, course, urgency, countdown }) => {
                    const styles = getUrgencyStyles(urgency.level);
                    return (
                      <Link
                        key={assignment.id}
                        to={`/mahasiswa/tugas/${assignment.id}`}
                        className="motion-press-subtle py-4 px-2 hover:bg-zinc-50 rounded-2xl flex flex-col gap-3 group"
                      >


                        <div className="min-w-0 flex-1">
                          <h3 className="text-lg font-semibold text-zinc-900 leading-snug group-hover:underline">
                            {assignment.title}
                          </h3>
                          <p className="text-sm text-zinc-600 mt-1 break-words">
                            {course?.name}{course ? ` · ${course.classGroup}` : ''}
                          </p>
                        </div>

                        <p className="text-sm font-medium tabular-nums text-zinc-800">
                          Tenggat: {formatDateTimeID(deadlineIso)}
                        </p>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <span className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold tabular-nums ${styles.badge}`}>
                            {countdown.isOverdue ? <AlertTriangle className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                            {countdown.isOverdue ? `Ditutup · ${countdown.compact}` : countdown.compact}
                          </span>
                          <span className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-800 group-hover:text-brand">
                            Lihat tugas <ChevronRight className="w-4 h-4 text-zinc-400 group-hover:text-brand motion-arrow-glide" />
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )
            ) : filteredDone.length === 0 ? (
              <EmptyState
                title="Belum ada tugas yang dikumpulkan"
                description={
                  courseFilter !== 'semua'
                    ? 'Tidak ada pengumpulan yang sesuai filter saat ini.'
                    : 'Setelah Anda mengumpulkan tugas, riwayat dan status pengumpulannya akan tampil di sini.'
                }
                action={
                  courseFilter !== 'semua' ? (
                    <button
                      type="button"
                      onClick={() => {
                        updateFilters({ kelas: 'semua' });
                      }}
                      className="motion-press px-5 py-2.5 rounded-full bg-brand text-white text-sm font-semibold cursor-pointer"
                    >
                      Reset Filter
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setActiveTab('ditugaskan')}
                      className="motion-press px-5 py-2.5 rounded-full bg-brand text-white text-sm font-semibold cursor-pointer"
                    >
                      Lihat Tugas Ditugaskan
                    </button>
                  )
                }
              />
            ) : (
              <div className="flex flex-col divide-y divide-zinc-100">
                {filteredDone.map(({ submission, assignment, course }) => (
                  <Link
                    key={submission.id}
                    to={`/mahasiswa/tugas/${submission.assignmentId}`}
                    className="motion-press-subtle py-4 px-2 hover:bg-zinc-50 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
                  >
                    <div className="min-w-0 flex-1">
                      <h3 className="text-lg font-semibold text-zinc-900 leading-snug group-hover:underline">
                        {assignment.title}
                      </h3>
                      {course && (
                        <p className="text-sm text-zinc-600 mt-1 break-words">
                          {course.name} · {course.code} · {course.classGroup}
                        </p>
                      )}
                      {submission.note && (
                        <p className="text-sm text-zinc-600 mt-1.5 line-clamp-2">{submission.note}</p>
                      )}
                      {submission.attachments.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {submission.attachments.map((att) => (
                            <span
                              key={att.id}
                              className="max-w-full min-w-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-100 text-xs font-medium text-zinc-700"
                            >
                              {att.kind === 'link' ? (
                                <Link2 className="w-3.5 h-3.5 shrink-0 text-zinc-500" />
                              ) : (
                                <FileText className="w-3.5 h-3.5 shrink-0 text-zinc-500" />
                              )}
                              <span className="truncate">{att.name}</span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col items-start sm:items-end gap-1.5 shrink-0 text-sm">
                      <SubmissionStatusBadge status={submission.status} />
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium tabular-nums text-zinc-700">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        Dikumpulkan {formatDateTimeID(submission.submittedAt)}
                      </span>
                      {assignment.deadline && (
                        <span className="inline-flex items-center gap-1 text-xs tabular-nums text-zinc-500">
                          <Clock className="w-3.5 h-3.5" />
                          Tenggat {formatDateTimeID(assignment.deadline)}
                          <ChevronRight className="w-4 h-4 text-zinc-400 motion-arrow-glide" />
                        </span>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            )}
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN (4 cols): Kalender Tenggat + Pengingat Terbaru */}
        <div className="lg:col-span-4 flex flex-col gap-5">
          <DeadlineCalendar items={calendarItems} title="Kalender tenggat" />

          <div ref={remindersRevealRef} className="motion-scroll-reveal lg-panel rounded-[28px] p-4 sm:p-6">
            <button type="button" aria-expanded={remindersOpen} aria-controls="student-reminders"
              onClick={() => setRemindersOpen((value) => !value)}
              className="motion-press-subtle w-full min-h-11 py-1 flex items-center justify-between gap-2 text-left text-base font-semibold text-zinc-900 cursor-pointer">
              <span>Pengingat terbaru</span>
              <ChevronDown className={`w-4 h-4 text-zinc-500 transition-transform duration-220 ease-[var(--ease-out)] ${remindersOpen ? 'rotate-180' : ''}`} />
            </button>
            <div id="student-reminders" className="motion-reveal" data-open={remindersOpen} aria-hidden={!remindersOpen}>
              <div>
                <ActivityInbox
                  embedded
                  title="Pengingat terbaru"
                  items={inboxItems}
                  emptyText="Belum ada pengingat tugas untuk saat ini"
                  viewAllTo="/mahasiswa/notifikasi"
                  viewAllLabel="Lihat semua notifikasi"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
