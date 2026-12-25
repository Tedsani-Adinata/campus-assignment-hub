import { useRef, useState, type FormEvent } from 'react';
import { AlertCircle, BookOpen, Plus } from 'lucide-react';
import { useAkademikaStore } from '../../store/useAkademikaStore';
import { AppShell } from '../../shared/components/AppShell';
import { CourseCard } from './CourseCard';
import { EmptyState } from '../../shared/components/EmptyState';

export function StudentCoursesPage() {
  const currentUser = useAkademikaStore((s) =>
    s.users.find((u) => u.id === s.currentUserId) ?? null,
  );
  const users = useAkademikaStore((s) => s.users);
  const courses = useAkademikaStore((s) => s.courses);
  const assignments = useAkademikaStore((s) => s.assignments);
  const submissions = useAkademikaStore((s) => s.submissions);
  const joinCourseByCode = useAkademikaStore((s) => s.joinCourseByCode);

  const [showJoinPanel, setShowJoinPanel] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [error, setError] = useState('');
  const [errorSeq, setErrorSeq] = useState(0);
  const joinToggleRef = useRef<HTMLButtonElement | null>(null);

  if (!currentUser) return null;

  const myCourses = courses.filter((c) => c.studentIds.includes(currentUser.id) && !c.archived);

  const handleJoinSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const result = joinCourseByCode(joinCode);
    if (!result.ok) {
      setError(result.error ?? 'Gagal bergabung ke kelas.');
      setErrorSeq((n) => n + 1);
      return;
    }
    setJoinCode('');
    joinToggleRef.current?.focus();
    setShowJoinPanel(false);
  };

  return (
    <AppShell
      topBarActions={
        <button
          ref={joinToggleRef}
          type="button"
          aria-expanded={showJoinPanel}
          aria-controls="join-course-panel"
          onClick={() => {
            setShowJoinPanel((v) => !v);
            setError('');
          }}
          className={`motion-press w-full sm:w-auto justify-center min-h-11 h-11 px-4 rounded-full text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 ${
            showJoinPanel
              ? 'bg-white text-zinc-800 border border-zinc-200/80 hover:bg-zinc-100'
              : 'bg-brand text-white hover:bg-[#164694]'
          }`}
        >
          <Plus
            className={`w-4 h-4 transition-transform duration-200 ease-[var(--ease-out)] ${
              showJoinPanel ? 'rotate-45' : ''
            }`}
          />
          <span>{showJoinPanel ? 'Tutup form' : 'Gabung kelas'}</span>
        </button>
      }
    >
      {/* Panel Gabung Kelas dengan Kode 6 Karakter (collapsible reveal) */}
      <div
        id="join-course-panel"
        className="motion-reveal"
        data-open={showJoinPanel}
        aria-hidden={!showJoinPanel}
      >
        <div>
          <section className="lg-panel rounded-[28px] p-4 sm:p-6 mb-5">
            <div>
              <h2 className="text-base font-semibold text-zinc-900">Gabung kelas baru</h2>
              <p className="text-sm text-zinc-500 mt-0.5">
                Masukkan kode kelas 6 karakter yang dibagikan oleh dosen pengampu
              </p>
            </div>

            <form onSubmit={handleJoinSubmit} className="mt-5 max-w-md flex flex-col sm:flex-row sm:items-end gap-3">
              <div className="flex-1 min-w-0">
                <label htmlFor="join-code" className="block text-sm font-medium text-zinc-700 mb-1.5">
                  Kode kelas
                </label>
                <input
                  id="join-code"
                  type="text"
                  value={joinCode}
                  onChange={(e) => {
                    setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6));
                    if (error) setError('');
                  }}
                  placeholder="Contoh: PPL82A"
                  maxLength={6}
                  className="w-full px-4 py-3 rounded-2xl border border-zinc-200 bg-zinc-50 text-base font-semibold tabular-nums tracking-[0.18em] uppercase text-zinc-900 placeholder:font-normal placeholder:tracking-normal placeholder:normal-case placeholder:text-zinc-400 hover:border-zinc-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand transition-[border-color,background-color] duration-150"
                  aria-label="Kode kelas 6 karakter"
                />
              </div>
              <button
                type="submit"
                className="motion-press w-full sm:w-auto h-12 px-6 rounded-full bg-brand text-white text-sm font-semibold hover:bg-[#164694] cursor-pointer shrink-0"
              >
                Gabung sekarang
              </button>
            </form>

            {error && (
              <div
                key={errorSeq}
                role="alert"
                className="motion-error-enter mt-3 rounded-2xl bg-rose-50 p-3 text-sm font-semibold text-rose-700 flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Daftar Kartu Kelas */}
      {myCourses.length === 0 ? (
        <EmptyState
          title="Anda belum bergabung di kelas mana pun"
          description="Tekan tombol Gabung Kelas di kanan atas lalu masukkan kode kelas 6 karakter dari dosen Anda."
          action={
            <button
              type="button"
              onClick={() => setShowJoinPanel(true)}
              className="motion-press px-5 py-2.5 rounded-full bg-brand text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Gabung Kelas Pertama</span>
            </button>
          }
        />
      ) : (
        <section>
          <div className="mb-5">
            <h2 className="text-base font-semibold text-zinc-900 tabular-nums">
              Daftar mata kuliah diikuti ({myCourses.length})
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {myCourses.map((course, idx) => {
              const lecturer = users.find((u) => u.id === course.lecturerId);
              const students = users.filter((u) => course.studentIds.includes(u.id));
              const courseTasks = assignments.filter(
                (a) => a.courseId === course.id && a.kind !== 'materi',
              );
              const completed = courseTasks.filter((t) =>
                submissions.some(
                  (s) => s.assignmentId === t.id && s.studentId === currentUser.id,
                ),
              ).length;
              const remaining = courseTasks.length - completed;
              const pct = courseTasks.length === 0 ? null : (completed / courseTasks.length) * 100;

              return (
                <CourseCard
                  key={course.id}
                  course={course}
                  lecturer={lecturer}
                  students={students}
                  progressPercent={pct}
                  progressLabel={courseTasks.length === 0 ? 'Belum ada tugas' : `Dikumpulkan ${completed}/${courseTasks.length}`}
                  footerBadge={courseTasks.length === 0 ? 'Belum ada tugas' : remaining > 0 ? `${remaining} Belum dikumpulkan` : 'Semua dikumpulkan'}
                  staggerIndex={idx}
                />
              );
            })}
          </div>
        </section>
      )}
    </AppShell>
  );
}
