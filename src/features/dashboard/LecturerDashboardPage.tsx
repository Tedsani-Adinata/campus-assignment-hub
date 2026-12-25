import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useAkademikaStore } from '../../store/useAkademikaStore';
import { AppShell } from '../../shared/components/AppShell';
import { AvatarBadge } from '../../shared/components/AvatarBadge';
import { CourseCard } from '../courses/CourseCard';
import { DeadlineCalendar, type CalendarAssignmentItem } from '../../shared/components/DeadlineCalendar';
import { ActivityInbox, type ActivityInboxItem } from '../../shared/components/ActivityInbox';
import { EmptyState } from '../../shared/components/EmptyState';
import { formatTimeID } from '../../shared/utils/date';
import { useInViewReveal } from '../../shared/hooks/useInViewReveal';

export function LecturerDashboardPage() {
  const currentUser = useAkademikaStore((s) =>
    s.users.find((u) => u.id === s.currentUserId) ?? null,
  );
  const users = useAkademikaStore((s) => s.users);
  const courses = useAkademikaStore((s) => s.courses);
  const assignments = useAkademikaStore((s) => s.assignments);
  const submissions = useAkademikaStore((s) => s.submissions);
  const bottomGridRef = useInViewReveal<HTMLDivElement>();

  const myAllCourses = useMemo(
    () => (currentUser ? courses.filter((c) => c.lecturerId === currentUser.id) : []),
    [courses, currentUser],
  );
  const myCourses = useMemo(
    () => myAllCourses.filter((c) => !c.archived),
    [myAllCourses],
  );
  const myArchivedCourses = useMemo(
    () => myAllCourses.filter((c) => c.archived),
    [myAllCourses],
  );

  const myCourseIds = useMemo(() => new Set(myCourses.map((c) => c.id)), [myCourses]);
  const myAssignments = useMemo(
    () => assignments.filter((a) => myCourseIds.has(a.courseId) && a.kind !== 'materi'),
    [assignments, myCourseIds],
  );
  const myMaterials = useMemo(
    () => assignments.filter((a) => myCourseIds.has(a.courseId) && a.kind === 'materi'),
    [assignments, myCourseIds],
  );

  const nowMs = Date.now();
  const activeAssignmentsCount = myAssignments.filter(
    (a) => Boolean(a.deadline) && new Date(a.deadline!).getTime() > nowMs,
  ).length;

  // Persentase pengumpulan dari seluruh pasangan tugas dan mahasiswa di kelas yang diampu.
  const submissionProgress = useMemo(() => {
    let totalExpected = 0;
    let totalDone = 0;
    for (const a of myAssignments) {
      const course = myCourses.find((c) => c.id === a.courseId);
      if (!course || course.studentIds.length === 0) continue;
      totalExpected += course.studentIds.length;
      const done = submissions.filter(
        (sub) => sub.assignmentId === a.id && course.studentIds.includes(sub.studentId),
      ).length;
      totalDone += done;
    }
    return {
      done: totalDone,
      expected: totalExpected,
      percent: totalExpected === 0 ? 0 : Math.round((totalDone / totalExpected) * 100),
    };
  }, [myAssignments, myCourses, submissions]);

  const calendarItems: CalendarAssignmentItem[] = useMemo(() => {
    return myAssignments.map((assignment) => {
      const course = myCourses.find((c) => c.id === assignment.courseId);
      const totalStudents = course?.studentIds.length ?? 0;
      const doneCount = submissions.filter(
        (s) => s.assignmentId === assignment.id && course?.studentIds.includes(s.studentId),
      ).length;
      const isAllDone = totalStudents > 0 && doneCount >= totalStudents;
      return {
        assignment,
        course,
        isCompleted: isAllDone,
        linkTo: `/dosen/monitoring?kelasId=${assignment.courseId}&tugasId=${assignment.id}`,
      };
    });
  }, [myAssignments, myCourses, submissions]);

  const recentSubmissionItems: ActivityInboxItem[] = useMemo(() => {
    const myAssignmentMap = new Map(myAssignments.map((a) => [a.id, a]));
    const myCourseMap = new Map(myCourses.map((c) => [c.id, c]));
    const userMap = new Map(users.map((u) => [u.id, u]));

    return [...submissions]
      .filter((sub) => myAssignmentMap.has(sub.assignmentId))
      .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())
      .slice(0, 4)
      .map((sub) => {
        const student = userMap.get(sub.studentId);
        const assignment = myAssignmentMap.get(sub.assignmentId)!;
        const course = myCourseMap.get(assignment.courseId);
        return {
          id: sub.id,
          title: student?.name ?? 'Mahasiswa',
          subtitle: `${assignment.title} · ${course?.classGroup ?? ''}`,
          body: sub.note || 'Mengumpulkan tugas sebelum tenggat',
          avatarName: student?.name ?? 'Mahasiswa',
          avatarBg: student?.avatarBg,
          meta: `Dikumpulkan · ${formatTimeID(sub.submittedAt)}`,
          linkTo: `/dosen/monitoring?kelasId=${assignment.courseId}&tugasId=${assignment.id}`,
        };
      });
  }, [myAssignments, myCourses, submissions, users]);

  if (!currentUser) return null;

  const uniqueStudentCount = new Set(myCourses.flatMap((c) => c.studentIds)).size;
  const totalSks = myCourses.reduce((acc, c) => acc + c.sks, 0);

  return (
    <AppShell>
      {/* Top Overview Strip: Profil Dosen + Metrik Utama */}
      <section className="lg-panel rounded-[28px] p-4 sm:p-5 md:px-6 mb-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex items-center gap-4 min-w-0">
          <AvatarBadge
            name={currentUser.name}
            bg={currentUser.avatarBg}
            size="lg"
          />
          <div className="min-w-0">
            <h1 className="text-lg font-semibold text-zinc-900 leading-snug break-words">
              {currentUser.name}
            </h1>
            <p className="text-sm text-zinc-500 tabular-nums mt-0.5 break-words">
              {currentUser.programStudi} · NIDN {currentUser.identifier}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-y-4 sm:divide-x divide-zinc-100 lg:min-w-[540px]">
          <div className="px-2 sm:px-4 text-center">
            <p className="text-2xl font-semibold tabular-nums text-zinc-950">{myCourses.length}</p>
            <p className="text-sm font-medium text-zinc-700 mt-0.5">Kelas</p>
            <p className="text-xs tabular-nums text-zinc-500 mt-0.5">{totalSks} SKS</p>
          </div>
          <div className="px-2 sm:px-4 text-center">
            <p className="text-2xl font-semibold tabular-nums text-zinc-950">{activeAssignmentsCount}</p>
            <p className="text-sm font-medium text-zinc-700 mt-0.5">Tugas aktif</p>
            <p className="text-xs tabular-nums text-zinc-500 mt-0.5">{myAssignments.length} total</p>
          </div>
          <div className="px-2 sm:px-4 text-center">
            <p className="text-2xl font-semibold tabular-nums text-zinc-950">{uniqueStudentCount}</p>
            <p className="text-sm font-medium text-zinc-700 mt-0.5">Mahasiswa terdaftar</p>
          </div>
          <div className="px-2 sm:px-4 text-center">
            <p className="text-2xl font-semibold tabular-nums text-zinc-950">{submissionProgress.percent}%</p>
            <p className="text-sm font-medium text-zinc-700 mt-0.5">Tugas terkumpul</p>
            <p className="text-xs tabular-nums text-zinc-500 mt-0.5">
              {submissionProgress.done} dari {submissionProgress.expected}
            </p>
          </div>
        </div>
      </section>

      {/* Section 1: Kelas Diampu */}
      <section className="mb-5">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-zinc-900 tabular-nums">
            Kelas diampu ({myCourses.length})
          </h2>
        </div>

        {myCourses.length === 0 ? (
          <EmptyState
            title="Belum ada kelas yang diampu"
            description="Buat kelas pertama Anda untuk membangkitkan kode kelas unik 6 karakter dan membagikan tugas kepada mahasiswa."
            action={
              <Link
                to="/dosen/buat-kelas"
                className="motion-press px-5 py-2.5 rounded-full bg-brand text-white text-sm font-semibold hover:bg-[#164694] inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Buat kelas pertama</span>
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {myCourses.map((course, idx) => {
              const enrolled = users.filter((u) => course.studentIds.includes(u.id));
              const courseTasks = myAssignments.filter((a) => a.courseId === course.id);
              const courseMateriCount = myMaterials.filter((m) => m.courseId === course.id).length;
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

      {/* Section 2: Kalender Tenggat Kelas + Pengumpulan Terbaru */}
      <div
        ref={bottomGridRef}
        className="motion-scroll-reveal grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
      >
        <div className="lg:col-span-6">
          <DeadlineCalendar items={calendarItems} title="Kalender tenggat kelas" />
        </div>
        <div className="lg:col-span-6">
          <ActivityInbox
            title="Pengumpulan terbaru"
            items={recentSubmissionItems}
            emptyText="Belum ada mahasiswa yang mengumpulkan tugas"
            viewAllTo="/dosen/monitoring"
            viewAllLabel="Monitoring"
          />
        </div>
      </div>

      {/* Section 3: Kelas Diarsipkan (hanya tampil jika ada) */}
      {myArchivedCourses.length > 0 && (
        <section className="mt-6">
          <div className="mb-3">
            <h2 className="text-base font-semibold text-zinc-700 tabular-nums">
              Kelas diarsipkan ({myArchivedCourses.length})
            </h2>
            <p className="text-sm text-zinc-500 mt-0.5">
              Buka kartu kelas untuk melihat riwayat atau memulihkan kelas agar kembali aktif
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 opacity-80">
            {myArchivedCourses.map((course) => {
              const enrolled = users.filter((u) => course.studentIds.includes(u.id));
              const courseTasks = assignments.filter(
                (a) => a.courseId === course.id && a.kind !== 'materi',
              );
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
                  students={enrolled}
                  progressPercent={pct}
                  progressLabel="Tugas terkumpul"
                  footerBadge="Diarsipkan"
                />
              );
            })}
          </div>
        </section>
      )}
    </AppShell>
  );
}
