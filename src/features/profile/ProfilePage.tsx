import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Check,
  Copy,
  LogOut,
  Mail,
  Phone,
  RotateCcw,
} from 'lucide-react';
import { useAkademikaStore } from '../../store/useAkademikaStore';
import { AppShell } from '../../shared/components/AppShell';
import { AvatarBadge } from '../../shared/components/AvatarBadge';
import { isGlassPreviewEnabled, setGlassPreview } from '../../shared/utils/glassPreview';

export function ProfilePage() {
  const navigate = useNavigate();
  const currentUser = useAkademikaStore((s) =>
    s.users.find((u) => u.id === s.currentUserId) ?? null,
  );
  const courses = useAkademikaStore((s) => s.courses);
  const assignments = useAkademikaStore((s) => s.assignments);
  const submissions = useAkademikaStore((s) => s.submissions);
  const resetDemoData = useAkademikaStore((s) => s.resetDemoData);
  const logout = useAkademikaStore((s) => s.logout);
  const pushToast = useAkademikaStore((s) => s.pushToast);

  const [glassPreview, setGlassPreviewChecked] = useState(isGlassPreviewEnabled);
  const [confirmReset, setConfirmReset] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const resetTriggerRef = useRef<HTMLButtonElement | null>(null);

  if (!currentUser) return null;

  const isAdmin = currentUser.role === 'admin';
  const isDosen = currentUser.role === 'dosen';
  const idLabel = isAdmin ? 'ID Admin' : isDosen ? 'NIDN' : 'NIM';
  const userCourses = isAdmin
    ? courses
    : isDosen
      ? courses.filter((c) => c.lecturerId === currentUser.id)
      : courses.filter((c) => c.studentIds.includes(currentUser.id));

  const userCourseIds = new Set(userCourses.map((c) => c.id));
  const userAssignments = assignments.filter(
    (a) => userCourseIds.has(a.courseId) && a.kind !== 'materi',
  );
  const completedCount =
    isAdmin || isDosen
      ? submissions.filter((sub) => userAssignments.some((a) => a.id === sub.assignmentId)).length
      : submissions.filter((sub) => sub.studentId === currentUser.id).length;

  const copyText = async (value: string, label: string, key?: string) => {
    try {
      await navigator.clipboard.writeText(value);
      if (key) {
        setCopiedKey(key);
        window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1500);
      }
      pushToast({ title: `${label} disalin`, description: value, variant: 'info' });
    } catch {
      pushToast({ title: value, description: `Salin manual ${label}`, variant: 'info' });
    }
  };

  const handleReset = () => {
    resetDemoData();
    resetTriggerRef.current?.focus();
    setConfirmReset(false);
  };

  const handleCancelReset = () => {
    resetTriggerRef.current?.focus();
    setConfirmReset(false);
  };

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <AppShell
      title="Profil & pengaturan"
      backTo={isAdmin ? '/admin/beranda' : isDosen ? '/dosen/beranda' : '/mahasiswa/beranda'}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column: Profile Summary + Demo Controls */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          <section className="lg-panel rounded-[28px] p-4 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-4 min-w-0">
                <AvatarBadge
                  name={currentUser.name}
                  bg={currentUser.avatarBg}
                  size="xl"
                />
                <div className="min-w-0">
                  <h2 className="text-lg font-semibold text-zinc-900 leading-snug break-words">
                    {currentUser.name}
                  </h2>
                  <p className="text-sm text-zinc-500 mt-0.5 break-words">{currentUser.title}</p>
                </div>
              </div>
            </div>

            {/* Quick Contact Pills */}
            <div className="flex flex-wrap items-center gap-2.5 mt-6">
              <button
                type="button"
                onClick={() => copyText(currentUser.email, 'Email', 'quick-email')}
                className="motion-press w-11 h-11 sm:w-10 sm:h-10 rounded-full bg-brand text-white flex items-center justify-center hover:bg-[#164694] cursor-pointer"
                title="Salin email"
                aria-label="Salin email"
              >
                {copiedKey === 'quick-email' ? (
                  <Check className="w-4 h-4 motion-pop-in" />
                ) : (
                  <Mail className="w-4 h-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => copyText(currentUser.phone, 'Nomor kontak', 'quick-phone')}
                className="motion-press w-11 h-11 sm:w-10 sm:h-10 rounded-full bg-zinc-100 text-zinc-700 flex items-center justify-center hover:bg-zinc-200 cursor-pointer"
                title="Salin nomor kontak"
                aria-label="Salin nomor kontak"
              >
                {copiedKey === 'quick-phone' ? (
                  <Check className="w-4 h-4 motion-pop-in" />
                ) : (
                  <Phone className="w-4 h-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => copyText(currentUser.identifier, idLabel, 'quick-id')}
                className="motion-press min-h-11 sm:min-h-10 h-auto py-2 px-4 max-w-full rounded-full bg-zinc-100 text-zinc-700 text-sm font-medium tabular-nums flex items-center gap-1.5 hover:bg-zinc-200 cursor-pointer"
              >
                {copiedKey === 'quick-id' ? (
                  <Check className="w-3.5 h-3.5 shrink-0 motion-pop-in" />
                ) : (
                  <Copy className="w-3.5 h-3.5 shrink-0" />
                )}
                <span className="break-words text-left">
                  {idLabel}: {currentUser.identifier}
                </span>
              </button>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-3 divide-x divide-zinc-100 mt-6 pt-6 border-t border-zinc-100">
              <div className="py-1 px-1 sm:px-2 text-center">
                <p className="text-2xl font-semibold tabular-nums text-zinc-950">{userCourses.length}</p>
                <p className="text-[11px] sm:text-xs [overflow-wrap:normal] font-medium text-zinc-500 mt-1">
                  {isAdmin ? 'Total kelas' : isDosen ? 'Kelas diampu' : 'Kelas diikuti'}
                </p>
              </div>
              <div className="py-1 px-1 sm:px-2 text-center">
                <p className="text-2xl font-semibold tabular-nums text-zinc-950">{userAssignments.length}</p>
                <p className="text-[11px] sm:text-xs [overflow-wrap:normal] font-medium text-zinc-500 mt-1">Total tugas</p>
              </div>
              <div className="py-1 px-1 sm:px-2 text-center">
                <p className="text-2xl font-semibold tabular-nums text-zinc-950">{completedCount}</p>
                <p className="text-[11px] sm:text-xs [overflow-wrap:normal] font-medium text-zinc-500 mt-1">
                  {isAdmin || isDosen ? 'Pengumpulan' : 'Dikumpulkan'}
                </p>
              </div>
            </div>
          </section>

          <section className="lg-panel rounded-[28px] p-4 sm:p-6" aria-labelledby="appearance-heading">
            <h2 id="appearance-heading" className="text-base font-semibold text-zinc-900">Tampilan</h2>
            <label className="flex min-h-11 items-center gap-3 mt-2 cursor-pointer text-sm font-semibold text-zinc-900">
              <input
                type="checkbox"
                checked={glassPreview}
                aria-describedby="glass-preview-description"
                className="size-5 shrink-0 accent-brand"
                onChange={(event) => {
                  const enabled = event.currentTarget.checked;
                  setGlassPreviewChecked(enabled);
                  setGlassPreview(enabled);
                }}
              />
              Tampilkan Liquid Glass
            </label>
            <p id="glass-preview-description" className="text-sm leading-relaxed text-zinc-600">
              Tampilkan efek kaca di Akademika meski efek transparansi sistem dimatikan. Matikan opsi ini untuk mengikuti pengaturan sistem.
            </p>
          </section>

          {/* Reset Data Demo & Logout Card */}
          <section className="lg-panel rounded-[28px] p-4 sm:p-6 flex flex-col gap-2">
            <h3 className="text-base font-semibold text-zinc-900">Pengaturan demo</h3>
            <p className="text-sm text-zinc-500 leading-relaxed">
              Data demo disimpan di browser ini. Pulihkan data contoh untuk menghapus perubahan kelas, tugas, dan pengumpulan yang Anda buat.
            </p>

            <button
              ref={resetTriggerRef}
              type="button"
              aria-expanded={confirmReset}
              aria-controls="reset-demo-confirm"
              onClick={() => setConfirmReset((v) => !v)}
              className="motion-press mt-4 w-full py-3 px-4 rounded-full bg-zinc-100 hover:bg-zinc-200 text-zinc-800 text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Pulihkan data contoh</span>
            </button>

            <div
              id="reset-demo-confirm"
              className="motion-reveal"
              data-open={confirmReset}
              aria-hidden={!confirmReset}
            >
              <div>
                <div className="mt-3 pt-4 border-t border-zinc-100 flex flex-col gap-3">
                  <p className="text-sm font-medium text-amber-900">
                    Pulihkan data contoh? Kelas, tugas, dan pengumpulan tambahan akan dihapus. Tindakan ini tidak dapat dibatalkan.
                  </p>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <button
                      type="button"
                      onClick={handleReset}
                      className="motion-press min-h-11 flex-1 py-2.5 px-4 rounded-full bg-brand text-white text-sm font-semibold hover:bg-[#164694] cursor-pointer"
                    >
                      Ya, pulihkan data
                    </button>
                    <button
                      type="button"
                      onClick={handleCancelReset}
                      className="motion-press min-h-11 py-2.5 px-4 rounded-full bg-zinc-100 text-zinc-700 text-sm font-semibold hover:bg-zinc-200 cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="motion-press mt-2 w-full py-3 px-4 rounded-full bg-rose-50 text-rose-700 hover:bg-rose-100 text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Keluar dari akun</span>
            </button>
          </section>
        </div>

        {/* Right Column: Detailed Information */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          <section className="lg-panel rounded-[28px] p-4 sm:p-6">
            <h3 className="text-base font-semibold text-zinc-900 mb-5">Informasi rinci akun</h3>
            <div className="flex flex-col divide-y divide-zinc-100">
              {[
                {
                  label: 'Nama lengkap',
                  value: currentUser.name,
                  tabular: false,
                  action: null,
                },
                {
                  label: idLabel,
                  value: currentUser.identifier,
                  tabular: true,
                  action: (
                    <button
                      type="button"
                      onClick={() => copyText(currentUser.identifier, idLabel, 'row-id')}
                      className="motion-press w-11 h-11 sm:w-9 sm:h-9 rounded-full bg-zinc-100 flex items-center justify-center text-zinc-600 hover:bg-zinc-200 cursor-pointer"
                      title={`Salin ${idLabel}`}
                      aria-label={`Salin ${idLabel}`}
                    >
                      {copiedKey === 'row-id' ? (
                        <Check className="w-3.5 h-3.5 motion-pop-in" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  ),
                },
                {
                  label: 'Program studi',
                  value: currentUser.programStudi,
                  tabular: false,
                  action: (
                    <span className="w-8 h-8 rounded-full bg-zinc-100 flex items-center justify-center text-zinc-500">
                      <BookOpen className="w-3.5 h-3.5" />
                    </span>
                  ),
                },
                {
                  label: 'Alamat email',
                  value: currentUser.email,
                  tabular: false,
                  action: (
                    <button
                      type="button"
                      onClick={() => copyText(currentUser.email, 'Email', 'row-email')}
                      className="motion-press w-11 h-11 sm:w-9 sm:h-9 rounded-full bg-zinc-100 flex items-center justify-center text-zinc-600 hover:bg-zinc-200 cursor-pointer"
                      title="Salin email"
                      aria-label="Salin email"
                    >
                      {copiedKey === 'row-email' ? (
                        <Check className="w-3.5 h-3.5 motion-pop-in" />
                      ) : (
                        <Mail className="w-3.5 h-3.5" />
                      )}
                    </button>
                  ),
                },
                {
                  label: 'Nomor kontak',
                  value: currentUser.phone,
                  tabular: true,
                  action: (
                    <button
                      type="button"
                      onClick={() => copyText(currentUser.phone, 'Nomor kontak', 'row-phone')}
                      className="motion-press w-11 h-11 sm:w-9 sm:h-9 rounded-full bg-zinc-100 flex items-center justify-center text-zinc-600 hover:bg-zinc-200 cursor-pointer"
                      title="Salin nomor kontak"
                      aria-label="Salin nomor kontak"
                    >
                      {copiedKey === 'row-phone' ? (
                        <Check className="w-3.5 h-3.5 motion-pop-in" />
                      ) : (
                        <Phone className="w-3.5 h-3.5" />
                      )}
                    </button>
                  ),
                },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="text-xs text-zinc-500 font-medium">{row.label}</p>
                    <p className={`text-sm font-medium text-zinc-900 break-words mt-0.5 ${row.tabular ? 'tabular-nums' : ''}`}>
                      {row.value}
                    </p>
                  </div>
                  {row.action && <div className="shrink-0">{row.action}</div>}
                </div>
              ))}
            </div>
          </section>

          {/* Kode Kelas (Dosen & Admin) */}
          {(isDosen || isAdmin) && (
            <section className="lg-panel rounded-[28px] p-4 sm:p-6">
              <h3 className="text-base font-semibold text-zinc-900 mb-4">
                {isAdmin ? 'Seluruh kode kelas di sistem' : 'Kode kelas yang diampu'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {userCourses.map((course) => (
                  <div
                    key={course.id}
                    className="px-2.5 py-2.5 rounded-xl hover:bg-zinc-50 flex items-center justify-between gap-2 transition-colors duration-150"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-zinc-900 truncate">{course.name}</p>
                      <p className="text-xs tabular-nums text-zinc-500">
                        {course.code} · {course.classGroup}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyText(course.joinCode, `Kode ${course.name}`, `course-${course.id}`)}
                      className="motion-press min-h-11 sm:min-h-8 px-3 py-1.5 rounded-full bg-zinc-100 text-xs font-semibold tabular-nums text-zinc-800 hover:bg-brand hover:text-white inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      <span>{course.joinCode}</span>
                      {copiedKey === `course-${course.id}` ? (
                        <Check className="w-3.5 h-3.5 motion-pop-in" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </AppShell>
  );
}
