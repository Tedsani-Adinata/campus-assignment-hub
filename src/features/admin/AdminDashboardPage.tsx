import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, BookOpen, ClipboardPlus, Plus, Users } from 'lucide-react';
import { useAkademikaStore } from '../../store/useAkademikaStore';
import { AppShell } from '../../shared/components/AppShell';
import { AvatarBadge } from '../../shared/components/AvatarBadge';
import { CourseCard } from '../courses/CourseCard';
import { DeadlineCalendar, type CalendarAssignmentItem } from '../../shared/components/DeadlineCalendar';
import { ActivityInbox, type ActivityInboxItem } from '../../shared/components/ActivityInbox';
import { EmptyState } from '../../shared/components/EmptyState';
import { formatTimeID } from '../../shared/utils/date';
import { useInViewReveal } from '../../shared/hooks/useInViewReveal';

export function AdminDashboardPage() {
  const currentUser = useAkademikaStore((s) =>
    s.users.find((u) => u.id === s.currentUserId) ?? null,
  );
  const users = useAkademikaStore((s) => s.users);
  const courses = useAkademikaStore((s) => s.courses);
  const assignments = useAkademikaStore((s) => s.assignments);
  const submissions = useAkademikaStore((s) => s.submissions);
  const bottomGridRef = useInViewReveal<HTMLDivElement>();

  const activeCourses = useMemo(() => courses.filter((c) => !c.archived), [courses]);
  const archivedCourseCount = courses.length - activeCourses.length;
  const tugasList = useMemo(
    () => assignments.filter((a) => a.kind !== 'materi'),
    [assignments],
  );
  const materiCount = assignments.length - tugasList.length;

  const dosenCount = useMemo(() => users.filter((u) => u.role === 'dosen').length, [users]);
  const mahasiswaCount = useMemo(() => users.filter((u) => u.role === 'mahasiswa').length, [users]);
  const totalSks = useMemo(() => activeCourses.reduce((sum, c) => sum + c.sks, 0), [activeCourses]);

  const globalProgress = useMemo(() => {
    let expected = 0;
    let done = 0;
    for (const task of tugasList) {
      const course = courses.find((c) => c.id === task.courseId);
      if (!course || course.studentIds.length === 0) continue;
      expected += course.studentIds.length;
      done += submissions.filter(
        (sub) => sub.assignmentId === task.id && course.studentIds.includes(sub.studentId),
      ).length;
    }
    return {
      done,
      expected,
      percent: expected === 0 ? 0 : Math.round((done / expected) * 100),
    };
  }, [tugasList, courses, submissions]);

  const calendarItems: CalendarAssignmentItem[] = useMemo(() => {
    return tugasList.map((assignment) => {
      const course = courses.find((c) => c.id === assignment.courseId);
      const totalStudents = course?.studentIds.length ?? 0;
      const doneCount = submissions.filter(
        (s) => s.assignmentId === assignment.id && course?.studentIds.includes(s.studentId),
      ).length;
      return {
        assignment,
        course,
        isCompleted: totalStudents > 0 && doneCount >= totalStudents,
        linkTo: `/admin/monitoring?kelasId=${assignment.courseId}&tugasId=${assignment.id}`,
      };
    });
  }, [tugasList, courses, submissions]);

  const recentSubmissionItems: ActivityInboxItem[] = useMemo(() => {
    const taskMap = new Map(tugasList.map((a) => [a.id, a]));
    const courseMap = new Map(courses.map((c) => [c.id, c]));
    const userMap = new Map(users.map((u) => [u.id, u]));

    return [...submissions]
      .filter((sub) => taskMap.has(sub.assignmentId))
      .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())
      .slice(0, 4)
      .map((sub) => {
        const student = userMap.get(sub.studentId);
        const assignment = taskMap.get(sub.assignmentId)!;
        const course = courseMap.get(assignment.courseId);
        return {
          id: sub.id,
          title: student?.name ?? 'Mahasiswa',
          subtitle: `${assignment.title} · ${course?.name ?? ''}`,
          body: sub.note || 'Mengumpulkan tugas sebelum tenggat',
          avatarName: student?.name ?? 'Mahasiswa',
          avatarBg: student?.avatarBg,
          meta: `Dikumpulkan · ${formatTimeID(sub.submittedAt)}`,
          linkTo: `/admin/monitoring?kelasId=${assignment.courseId}&tugasId=${assignment.id}`,
        };
      });
  }, [tugasList, courses, submissions, users]);

  if (!currentUser) return null;

  return (
    <AppShell>
      {/* Top Overview Strip: Profil Admin + Statistik Global Sistem */}
      <section className="lg-panel rounded-[28px] p-4 sm:p-5 md:px-6 mb-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex items-center gap-4 min-w-0">
          <AvatarBadge name={currentUser.name} bg={currentUser.avatarBg} size="lg" />
          <div className="min-w-0">
            <h1 className="text-lg font-semibold text-zinc-900 leading-snug break-words">
              {currentUser.name}
            </h1>
            <p className="text-sm tabular-nums text-zinc-500 mt-0.5 break-words">
              {currentUser.programStudi} · ID {currentUser.identifier}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-y-4 sm:divide-x divide-zinc-100 lg:min-w-[560px]">
          <Link to="/admin/pengguna" className="motion-press px-2 sm:px-4 py-1.5 rounded-2xl text-center hover:opacity-75">
            <p className="text-2xl font-semibold tabular-nums text-zinc-950">{users.length}</p>
            <p className="text-sm font-medium text-zinc-700 mt-0.5">Pengguna</p>
            <p className="text-xs tabular-nums text-zinc-500 mt-0.5">
              {dosenCount} dosen · {mahasiswaCount} mhs
            </p>
          </Link>
          <Link to="/admin/kelas" className="motion-press px-2 sm:px-4 py-1.5 rounded-2xl text-center hover:opacity-75">
            <p className="text-2xl font-semibold tabular-nums text-zinc-950">{activeCourses.length}</p>
            <p className="text-sm font-medium text-zinc-700 mt-0.5">Kelas aktif</p>
            <p className="text-xs tabular-nums text-zinc-500 mt-0.5">{totalSks} SKS</p>
          </Link>
          <Link to="/admin/monitoring" className="motion-press px-2 sm:px-4 py-1.5 rounded-2xl text-center hover:opacity-75">
            <p className="text-2xl font-semibold tabular-nums text-zinc-950">{tugasList.length}</p>
            <p className="text-sm font-medium text-zinc-700 mt-0.5">Tugas</p>
            <p className="text-xs tabular-nums text-zinc-500 mt-0.5">{materiCount} materi</p>
          </Link>
          <div className="px-2 sm:px-4 py-1.5 rounded-2xl text-center">
            <p className="text-2xl font-semibold tabular-nums text-zinc-950">{globalProgress.percent}%</p>
            <p className="text-sm font-medium text-zinc-700 mt-0.5">Pengumpulan</p>
            <p className="text-xs tabular-nums text-zinc-500 mt-0.5">
              {globalProgress.done} dari {globalProgress.expected}
            </p>
          </div>
        </div>
      </section>

      {/* Aksi Cepat Pengelolaan */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        {[
          {
            to: '/admin/pengguna',
            icon: Users,
            title: 'Kelola pengguna',
            desc: 'Tambah, ubah, atau hapus akun dosen dan mahasiswa',
          },
          {
            to: '/admin/kelas',
            icon: BookOpen,
            title: 'Kelola semua kelas',
            desc: 'Buat kelas, ganti dosen pengampu, atau atur anggota',
          },
          {
            to: '/admin/buat-tugas',
            icon: ClipboardPlus,
            title: 'Buat tugas / materi',
            desc: 'Publikasikan tugas atau materi ke kelas mana pun',
          },
          {
            to: '/admin/monitoring',
            icon: BarChart3,
            title: 'Monitoring global',
            desc: 'Pantau pengumpulan dan unduh berkas lintas kelas',
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className="motion-card-lift block rounded-[24px] group"
            >
              <div className="motion-card-surface lg-panel h-full rounded-[24px] p-4 flex items-start gap-3.5">
                <span className="w-10 h-10 rounded-full bg-brand/10 text-brand flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-zinc-900 group-hover:underline">
                    {item.title}
                  </h2>
                  <p className="text-xs text-zinc-500 mt-0.5 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            </Link>
          );
        })}
      </section>

      {/* Seluruh Kelas Aktif Lintas Dosen */}
      <section className="mb-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold tabular-nums text-zinc-900">
              Kelas aktif ({activeCourses.length})
            </h2>
            {archivedCourseCount > 0 && (
              <p className="text-sm text-zinc-500 mt-0.5">{archivedCourseCount} diarsipkan</p>
            )}
          </div>
          <Link
            to="/admin/kelas"
            className="motion-press min-h-11 py-2.5 inline-flex items-center px-4 rounded-full bg-white text-zinc-800 text-sm font-semibold hover:bg-zinc-100"
          >
            Kelola semua kelas
          </Link>
        </div>

        {activeCourses.length === 0 ? (
          <EmptyState
            title="Belum ada kelas aktif di sistem"
            description="Tambahkan kelas baru atau pulihkan kelas dari Arsip melalui menu Kelola Kelas."
            action={
              <Link
                to="/admin/kelas"
                className="motion-press px-5 py-2.5 rounded-full bg-brand text-white text-sm font-semibold hover:bg-[#164694] inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Kelola kelas</span>
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeCourses.map((course, idx) => {
              const lecturer = users.find((u) => u.id === course.lecturerId);
              const enrolled = users.filter((u) => course.studentIds.includes(u.id));
              const courseTasks = tugasList.filter((a) => a.courseId === course.id);
              const courseMateriCount = assignments.filter(
                (a) => a.courseId === course.id && a.kind === 'materi',
              ).length;
              const expected = courseTasks.length * enrolled.length;
              const done = submissions.filter(
                (s) =>
                  courseTasks.some((t) => t.id === s.assignmentId) &&
                  course.studentIds.includes(s.studentId),
              ).length;
              const pct = expected === 0 ? 0 : (done / expected) * 100;

              return (
                <CourseCard
                  key={course.id}
                  course={course}
                  lecturer={lecturer}
                  students={enrolled}
                  progressPercent={pct}
                  progressLabel="Tugas terkumpul"
                  footerBadge={
                    courseMateriCount > 0
                      ? `${courseTasks.length} tugas · ${courseMateriCount} materi`
                      : `${courseTasks.length} tugas`
                  }
                  showJoinCode
                  staggerIndex={idx}
                />
              );
            })}
          </div>
        )}
      </section>

      {/* Kalender Tenggat Global + Pengumpulan Terbaru */}
      <div
        ref={bottomGridRef}
        className="motion-scroll-reveal grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
      >
        <div className="lg:col-span-6">
          <DeadlineCalendar items={calendarItems} title="Kalender tenggat seluruh kelas" />
        </div>
        <div className="lg:col-span-6">
          <ActivityInbox
            title="Pengumpulan terbaru lintas kelas"
            items={recentSubmissionItems}
            emptyText="Belum ada pengumpulan tugas di sistem"
            viewAllTo="/admin/monitoring"
            viewAllLabel="Monitoring global"
          />
        </div>
      </div>
    </AppShell>
  );
}
