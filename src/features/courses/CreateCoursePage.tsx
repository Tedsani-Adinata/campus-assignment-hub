import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, CheckCircle2, Copy, FolderPlus, Plus } from 'lucide-react';
import { useAkademikaStore } from '../../store/useAkademikaStore';
import type { Course, CourseTheme } from '../../shared/types/models';
import { AppShell } from '../../shared/components/AppShell';
import { SelectionDropdown } from '../../shared/components/SelectionDropdown';
import { COURSE_THEMES, COURSE_THEME_KEYS } from '../../shared/utils/courseTheme';

const SKS_OPTIONS = [1, 2, 3, 4, 6].map((n) => ({
  id: String(n),
  name: `${n} SKS`,
}));

export function CreateCoursePage() {
  const createCourse = useAkademikaStore((s) => s.createCourse);
  const pushToast = useAkademikaStore((s) => s.pushToast);

  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [sks, setSks] = useState(3);
  const [classGroup, setClassGroup] = useState('');
  const [schedule, setSchedule] = useState('');
  const [room, setRoom] = useState('');
  const [theme, setTheme] = useState<CourseTheme>('yellow');
  const [error, setError] = useState('');
  const [errorSeq, setErrorSeq] = useState(0);
  const [createdCourse, setCreatedCourse] = useState<Course | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const result = createCourse({ name, code, sks, classGroup, schedule, room, theme });
    if (!result.ok || !result.data) {
      setError(result.error ?? 'Gagal membuat kelas.');
      setErrorSeq((n) => n + 1);
      return;
    }
    setCreatedCourse(result.data);
    setName('');
    setCode('');
    setClassGroup('');
    setSchedule('');
    setRoom('');
  };

  const handleCopy = async (joinCode: string) => {
    try {
      await navigator.clipboard.writeText(joinCode);
    } catch {
      pushToast({ title: 'Kode belum tersalin', description: `Salin kode ${joinCode} secara manual.`, variant: 'error' });
      return;
    }
    setCopied(true);
    pushToast({
      title: `Kode kelas ${joinCode} disalin`,
      description: 'Bagikan kode ini agar mahasiswa dapat bergabung.',
      variant: 'success',
    });
    window.setTimeout(() => setCopied(false), 2000);
  };

  const activeTheme = COURSE_THEMES[theme];

  return (
    <AppShell
      title="Buat kelas baru"
      subtitle="Lengkapi informasi mata kuliah — kode kelas dibuat otomatis"
      backTo="/dosen/beranda"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form Column */}
        <section className="lg:col-span-8 lg-panel rounded-[28px] p-4 sm:p-6 md:p-7">
          <div className="flex items-center gap-3 mb-6">
            <span className="w-9 h-9 rounded-full bg-brand text-white flex items-center justify-center shrink-0">
              <FolderPlus className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-lg font-semibold text-zinc-900">Informasi mata kuliah</h2>
              <p className="text-sm text-zinc-500">Semua kolom bertanda * wajib diisi</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <div>
              <label htmlFor="course-name" className="block text-sm font-medium text-zinc-700 mb-1.5">
                Nama mata kuliah *
              </label>
              <input
                id="course-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Arsitektur Perangkat Lunak"
                className="w-full px-4 py-3 rounded-2xl border border-zinc-200 bg-zinc-50 text-base hover:border-zinc-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand transition-[border-color,background-color] duration-150"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label htmlFor="course-code" className="block text-sm font-medium text-zinc-700 mb-1.5">
                  Kode mata kuliah *
                </label>
                <input
                  id="course-code"
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="IF320"
                  className="w-full px-4 py-3 rounded-2xl border border-zinc-200 bg-zinc-50 text-base uppercase hover:border-zinc-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand transition-[border-color,background-color] duration-150"
                  required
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
                  onChange={(val) => setSks(Number(val))}
                />
              </div>

              <div>
                <label htmlFor="course-group" className="block text-sm font-medium text-zinc-700 mb-1.5">
                  Rombongan kelas *
                </label>
                <input
                  id="course-group"
                  type="text"
                  value={classGroup}
                  onChange={(e) => setClassGroup(e.target.value)}
                  placeholder="IF-C"
                  className="w-full px-4 py-3 rounded-2xl border border-zinc-200 bg-zinc-50 text-base uppercase hover:border-zinc-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand transition-[border-color,background-color] duration-150"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="course-schedule" className="block text-sm font-medium text-zinc-700 mb-1.5">
                  Jadwal perkuliahan *
                </label>
                <input
                  id="course-schedule"
                  type="text"
                  value={schedule}
                  onChange={(e) => setSchedule(e.target.value)}
                  placeholder="Selasa, 10.00 - 12.30"
                  className="w-full px-4 py-3 rounded-2xl border border-zinc-200 bg-zinc-50 text-base hover:border-zinc-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand transition-[border-color,background-color] duration-150"
                  required
                />
              </div>
              <div>
                <label htmlFor="course-room" className="block text-sm font-medium text-zinc-700 mb-1.5">
                  Ruangan *
                </label>
                <input
                  id="course-room"
                  type="text"
                  value={room}
                  onChange={(e) => setRoom(e.target.value)}
                  placeholder="Lab Rekayasa 1"
                  className="w-full px-4 py-3 rounded-2xl border border-zinc-200 bg-zinc-50 text-base hover:border-zinc-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand transition-[border-color,background-color] duration-150"
                  required
                />
              </div>
            </div>

            {/* Banner Theme Swatches */}
            <div className="border-t border-zinc-100 pt-5">
              <fieldset>
                <legend className="text-sm font-medium text-zinc-700 mb-2.5">Warna kelas</legend>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {COURSE_THEME_KEYS.map((key) => {
                    const cfg = COURSE_THEMES[key];
                    const selected = theme === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setTheme(key)}
                        aria-pressed={selected}
                        className={`motion-press p-3 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${cfg.cardBg} text-left flex items-center justify-between cursor-pointer ${
                          selected ? 'font-semibold opacity-100' : 'opacity-75 hover:opacity-100'
                        }`}
                      >
                        <span className="text-sm font-medium text-zinc-900">{cfg.label}</span>
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center text-white transition-colors duration-160 ${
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
                className="motion-error-enter border-l-2 border-rose-500 pl-3 py-1 text-sm font-medium text-rose-700"
              >
                {error}
              </div>
            )}

            <div className="pt-5 border-t border-zinc-100 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                type="submit"
                className="motion-press min-h-11 justify-center text-center px-6 py-3 rounded-full bg-brand text-white text-sm font-semibold hover:bg-[#164694] inline-flex items-center gap-2 cursor-pointer"
              >
                <span>Buat kelas</span>
              </button>
              <Link
                to="/dosen/beranda"
                className="motion-press min-h-11 justify-center text-center inline-flex items-center px-5 py-3 rounded-full bg-zinc-100 text-zinc-700 text-sm font-semibold hover:bg-zinc-200"
              >
                Batal
              </Link>
            </div>
          </form>
        </section>

        {/* Right Column: Live Card Preview + Generated Code Result */}
        <div className="lg:col-span-4 flex flex-col gap-5 lg:sticky lg:top-6">
          {createdCourse && (
            <section key={createdCourse.id} className="motion-item-enter bg-brand text-white rounded-[28px] p-4 sm:p-6">
              <div className="flex items-center gap-2 text-emerald-300 text-sm font-medium mb-2">
                <CheckCircle2 className="w-4 h-4 motion-pop-in" />
                <span>Kelas berhasil dibuat</span>
              </div>
              <h3 className="text-lg font-semibold">{createdCourse.name}</h3>
              <p className="text-sm text-white/75 tabular-nums mt-0.5">
                {createdCourse.code} · {createdCourse.classGroup} · {createdCourse.sks} SKS
              </p>

              <div className="mt-5 pt-4 border-t border-white/15 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-white/75">Kode kelas unik (6 karakter)</p>
                  <p className="text-2xl font-semibold tabular-nums tracking-[0.2em] text-amber-300 mt-1">
                    {createdCourse.joinCode}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(createdCourse.joinCode)}
                  className="motion-press min-h-11 px-4 py-2.5 rounded-full bg-white text-zinc-950 text-sm font-semibold hover:bg-zinc-100 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copied ? (
                    <Check key="ok" className="w-3.5 h-3.5 motion-pop-in" />
                  ) : (
                    <Copy key="cp" className="w-3.5 h-3.5" />
                  )}
                  <span>{copied ? 'Disalin' : 'Salin'}</span>
                </button>
              </div>

              <div className="mt-5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <Link
                  to={`/kelas/${createdCourse.id}`}
                  className="motion-press group flex-1 min-h-11 py-2.5 px-4 rounded-full bg-white text-zinc-950 text-sm font-semibold hover:bg-zinc-100 inline-flex items-center justify-center gap-1.5"
                >
                  <span>Buka detail kelas</span>
                  <ArrowRight className="w-4 h-4 motion-arrow-glide" />
                </Link>
                <Link
                  to={`/dosen/buat-tugas?kelasId=${createdCourse.id}`}
                  className="motion-press min-h-11 justify-center py-2.5 px-4 rounded-full bg-white/15 text-white text-sm font-semibold hover:bg-white/25 inline-flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" />
                  <span>Buat tugas</span>
                </Link>
              </div>
            </section>
          )}

          {/* Live Preview Section */}
          <section className="lg-panel rounded-[28px] p-4 sm:p-6">
            <h3 className="text-base font-semibold text-zinc-900 mb-4">Pratinjau kelas</h3>
            <div className={`${activeTheme.cardBg} rounded-3xl p-5 transition-colors duration-220 ease-[var(--ease-out)]`}>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <span className="px-3 py-1 rounded-full bg-white/80 text-xs font-semibold tabular-nums text-zinc-800">
                  {(code || 'KODE').toUpperCase()} · {(classGroup || 'KELAS').toUpperCase()}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-white/80 text-xs font-semibold tabular-nums text-zinc-800">
                  {sks} SKS
                </span>
              </div>
              <h4 className="text-base font-semibold text-zinc-900">
                {name || 'Nama mata kuliah Anda'}
              </h4>
              <p className="text-sm text-zinc-600 mt-2">
                {schedule || 'Hari, 08.00 - 10.30'} · {room || 'Ruang Kuliah'}
              </p>
              <div className="mt-5">
                <div className="flex justify-between text-sm text-zinc-600 mb-1.5">
                  <span>Pengumpulan</span>
                  <span className="font-semibold tabular-nums text-zinc-900">0%</span>
                </div>
                <div className="w-full h-1.5 bg-white/75 rounded-full overflow-hidden">
                  <div className={`h-full ${activeTheme.barFill} w-0 rounded-full`} />
                </div>
              </div>
            </div>
            <p className="text-sm text-zinc-500 mt-4 leading-relaxed">
              Setelah kelas dibuat, bagikan kode kelas kepada mahasiswa untuk bergabung melalui <strong>Kelas Saya → Gabung kelas</strong>.
            </p>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
