import { SelectionDropdown } from '../../shared/components/SelectionDropdown';
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  BookOpen,
  ClipboardList,
  Download,
  FileText,
  Link2,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { useAkademikaStore } from '../../store/useAkademikaStore';
import { deleteFileBlob, downloadAttachment, saveFileBlob } from '../../data/fileStorage';
import type { AssignmentKind, Attachment } from '../../shared/types/models';
import { AppShell } from '../../shared/components/AppShell';
import { EmptyState } from '../../shared/components/EmptyState';
import { getUrgencyStyles } from '../../shared/components/UrgencyBadge';
import { useSlidingClipIndicator } from '../../shared/hooks/useSlidingClipIndicator';
import {
  calculateUrgency,
  formatDateTimeID,
  formatFileSize,
  fromDateTimeLocalValue,
  isDeadlineInFuture,
  toDateTimeLocalValue,
} from '../../shared/utils/date';

function defaultDeadlineValue(): string {
  const twoDaysLater = new Date(Date.now() + 48 * 60 * 60 * 1000);
  twoDaysLater.setMinutes(0, 0, 0);
  return toDateTimeLocalValue(twoDaysLater.toISOString());
}

export function CreateEditAssignmentPage() {
  const { id: editId } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const currentUser = useAkademikaStore((s) =>
    s.users.find((u) => u.id === s.currentUserId) ?? null,
  );
  const users = useAkademikaStore((s) => s.users);
  const courses = useAkademikaStore((s) => s.courses);
  const assignments = useAkademikaStore((s) => s.assignments);
  const createAssignment = useAkademikaStore((s) => s.createAssignment);
  const updateAssignment = useAkademikaStore((s) => s.updateAssignment);
  const pushToast = useAkademikaStore((s) => s.pushToast);

  const isAdmin = currentUser?.role === 'admin';
  const homeRoute = isAdmin ? '/admin/beranda' : '/dosen/beranda';
  const myCourses = currentUser
    ? isAdmin
      ? courses
      : courses.filter((c) => c.lecturerId === currentUser.id)
    : [];
  const editingAssignment = editId ? assignments.find((a) => a.id === editId) : undefined;
  const isEditMode = Boolean(editId);

  const initialCourseId =
    editingAssignment?.courseId ??
    searchParams.get('kelasId') ??
    myCourses[0]?.id ??
    '';

  const paramKind = searchParams.get('jenis') === 'materi' ? 'materi' : 'tugas';
  const [kind, setKind] = useState<AssignmentKind>(editingAssignment?.kind ?? paramKind);
  const [courseId, setCourseId] = useState(initialCourseId);
  const [title, setTitle] = useState(editingAssignment?.title ?? '');
  const [description, setDescription] = useState(editingAssignment?.description ?? '');
  const [deadlineLocal, setDeadlineLocal] = useState(
    editingAssignment?.deadline ? toDateTimeLocalValue(editingAssignment.deadline) : defaultDeadlineValue(),
  );
  const [attachments, setAttachments] = useState<Attachment[]>(editingAssignment?.attachments ?? []);
  const [linkName, setLinkName] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [error, setError] = useState('');
  const [errorSeq, setErrorSeq] = useState(0);

  const kindClip = useSlidingClipIndicator<HTMLDivElement>({
    activeKey: kind,
    radius: '9999px',
  });

  const paramKelasId = searchParams.get('kelasId');
  useEffect(() => {
    setKind(editingAssignment?.kind ?? paramKind);
    setCourseId(editingAssignment?.courseId ?? paramKelasId ?? myCourses[0]?.id ?? '');
    setTitle(editingAssignment?.title ?? '');
    setDescription(editingAssignment?.description ?? '');
    setDeadlineLocal(
      editingAssignment?.deadline ? toDateTimeLocalValue(editingAssignment.deadline) : defaultDeadlineValue(),
    );
    setAttachments(editingAssignment?.attachments ?? []);
    setLinkName('');
    setLinkUrl('');
    setError('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editId, paramKelasId, paramKind]);

  if (!currentUser) return null;

  if (isEditMode && !editingAssignment) {
    return (
      <AppShell title="Edit Tugas" backTo={homeRoute}>
        <EmptyState
          title="Konten tidak ditemukan"
          description="Tugas atau materi yang ingin Anda ubah tidak tersedia atau sudah dihapus."
          action={
            <Link
              to={homeRoute}
              className="px-5 py-2.5 rounded-full bg-brand text-white text-sm font-semibold"
            >
              Kembali ke Beranda
            </Link>
          }
        />
      </AppShell>
    );
  }

  if (myCourses.length === 0) {
    return (
      <AppShell title="Buat Tugas / Materi" backTo={homeRoute}>
        <EmptyState
          title="Belum ada kelas untuk ditugaskan"
          description="Buat minimal satu kelas terlebih dahulu sebelum memublikasikan tugas atau materi."
          action={
            <Link
              to={isAdmin ? '/admin/kelas' : '/dosen/buat-kelas'}
              className="motion-press px-5 py-2.5 rounded-full bg-brand text-white text-sm font-semibold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Buat kelas sekarang</span>
            </Link>
          }
        />
      </AppShell>
    );
  }

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const item: Attachment = {
      id: `att-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      name: file.name,
      kind: 'file',
      sizeBytes: file.size,
      mimeType: file.type || 'application/octet-stream',
    };
    await saveFileBlob(item.id, file);
    setAttachments((prev) => [...prev, item]);
    e.target.value = '';
  };

  const handleAddLink = () => {
    if (!linkUrl.trim()) return;
    const cleanUrl = linkUrl.trim().startsWith('http')
      ? linkUrl.trim()
      : `https://${linkUrl.trim()}`;
    const item: Attachment = {
      id: `lnk-${Date.now().toString(36)}`,
      name: linkName.trim() || cleanUrl,
      kind: 'link',
      url: cleanUrl,
    };
    setAttachments((prev) => [...prev, item]);
    setLinkName('');
    setLinkUrl('');
  };

  const removeAttachment = (att: Attachment) => {
    if (att.kind === 'file') {
      void deleteFileBlob(att.id);
    }
    setAttachments((prev) => prev.filter((a) => a.id !== att.id));
  };

  const handleDownloadPreview = async (att: Attachment) => {
    const ok = await downloadAttachment(att);
    if (ok) {
      pushToast({ title: 'Mengunduh berkas', description: att.name, variant: 'info' });
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');

    let deadlineIso: string | undefined;
    if (kind === 'tugas') {
      if (!deadlineLocal) {
        setError('Tenggat waktu wajib diisi untuk tugas.');
        setErrorSeq((n) => n + 1);
        return;
      }

      deadlineIso = fromDateTimeLocalValue(deadlineLocal);
      if (!isDeadlineInFuture(deadlineIso)) {
        setError(
          'Publikasi ditolak: Tanggal dan jam tenggat waktu sudah lewat dari waktu sekarang. Pilih waktu di masa depan.',
        );
        setErrorSeq((n) => n + 1);
        return;
      }
    }

    const payload = {
      courseId,
      kind,
      title,
      description,
      deadline: deadlineIso,
      attachments,
    };

    const result =
      isEditMode && editingAssignment
        ? updateAssignment(editingAssignment.id, payload)
        : createAssignment(payload);

    if (!result.ok) {
      setError(result.error ?? 'Gagal menyimpan konten.');
      setErrorSeq((n) => n + 1);
      return;
    }
    navigate(`/kelas/${courseId}`);
  };

  const isMateri = kind === 'materi';
  const previewDeadlineIso = deadlineLocal ? fromDateTimeLocalValue(deadlineLocal) : new Date().toISOString();
  const isPreviewDeadlineValid = deadlineLocal ? isDeadlineInFuture(previewDeadlineIso) : false;
  const previewUrgency = calculateUrgency(previewDeadlineIso, false);
  const previewStyles = getUrgencyStyles(previewUrgency.level);
  const selectedCourse = myCourses.find((c) => c.id === courseId);

  return (
    <AppShell
      title={
        isEditMode
          ? isMateri
            ? 'Edit materi kelas'
            : 'Edit tugas kelas'
          : isMateri
            ? 'Bagikan materi baru'
            : 'Buat tugas / materi'
      }
      subtitle={
        isEditMode
          ? 'Perbarui detail konten, lampiran, atau tenggat lalu simpan perubahan'
          : isMateri
            ? 'Bagikan materi kuliah tanpa tenggat atau pengumpulan agar mahasiswa bisa langsung mengunduh'
            : 'Pilih jenis Tugas (dengan tenggat) atau Materi (tanpa tenggat) untuk dibagikan ke kelas'
      }
      backTo={courseId ? `/kelas/${courseId}` : homeRoute}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Form Card */}
        <section className="lg:col-span-7 min-w-0 lg-panel rounded-[28px] p-4 sm:p-6 md:p-7">
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-zinc-900">
              {isMateri ? 'Detail materi' : 'Detail tugas'}
            </h2>
            <p className="text-sm text-zinc-500 mt-0.5">Kolom bertanda * wajib diisi</p>
          </div>

          <form id="assignment-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
            {/* Pemilih Jenis Konten: Tugas (dengan tenggat) vs Materi (tanpa tenggat) */}
            <div>
              <span className="block text-sm font-medium text-zinc-700 mb-1.5">
                Jenis konten *
              </span>
              <div
                ref={kindClip.containerRef}
                role="radiogroup"
                aria-label="Jenis konten kelas"
                className="relative grid grid-cols-2 gap-2 p-1.5 rounded-full bg-zinc-100/90"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={kind === 'tugas'}
                  data-pill-active={kind === 'tugas' ? 'true' : undefined}
                  onClick={() => {
                    setKind('tugas');
                    setError('');
                  }}
                  className="motion-press min-h-11 py-2.5 px-4 rounded-full text-sm font-semibold text-zinc-600 hover:text-zinc-900 inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ClipboardList className="w-4 h-4" />
                  <span>Tugas</span>
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={kind === 'materi'}
                  data-pill-active={kind === 'materi' ? 'true' : undefined}
                  onClick={() => {
                    setKind('materi');
                    setError('');
                  }}
                  className="motion-press min-h-11 py-2.5 px-4 rounded-full text-sm font-semibold text-zinc-600 hover:text-zinc-900 inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>Materi</span>
                </button>

                <div
                  ref={kindClip.indicatorRef}
                  aria-hidden="true"
                  className="motion-clip-indicator grid grid-cols-2 gap-2 p-1.5"
                >
                  <span className="min-h-11 py-2.5 px-4 rounded-full text-sm font-semibold bg-brand text-white inline-flex items-center justify-center gap-2">
                    <ClipboardList className="w-4 h-4" />
                    <span>Tugas</span>
                  </span>
                  <span className="min-h-11 py-2.5 px-4 rounded-full text-sm font-semibold bg-brand text-white inline-flex items-center justify-center gap-2">
                    <BookOpen className="w-4 h-4" />
                    <span>Materi</span>
                  </span>
                </div>
              </div>
              <p className="text-xs text-zinc-500 mt-1.5">
                {isMateri
                  ? 'Materi tidak memiliki tenggat dan tidak meminta pengumpulan mahasiswa. Tampil di halaman Detail Kelas.'
                  : 'Tugas memiliki tenggat pengumpulan, tampil di daftar tugas mahasiswa, dan dipantau di Monitoring.'}
              </p>
            </div>

            <SelectionDropdown label="Pilih kelas *" value={courseId} onChange={setCourseId}
              items={myCourses.map((course) => {
                const lecturer = isAdmin
                  ? users.find((u) => u.id === course.lecturerId)
                  : undefined;
                return {
                  id: course.id,
                  name: course.name,
                  detail: lecturer
                    ? `${course.code} · ${course.classGroup} · ${lecturer.name}`
                    : `${course.code} · ${course.classGroup}`,
                };
              })}
            />

            <div>
              <label htmlFor="task-title" className="block text-sm font-medium text-zinc-700 mb-1.5">
                {isMateri ? 'Judul materi *' : 'Judul tugas *'}
              </label>
              <input
                id="task-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  isMateri
                    ? 'Contoh: Slide Pertemuan 7: Pengujian Integrasi'
                    : 'Contoh: Laporan Pengujian Integrasi & Sprint 3'
                }
                className="w-full min-w-0 px-4 py-3 rounded-2xl border border-zinc-200 bg-zinc-50 text-base leading-relaxed hover:border-zinc-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand transition-[border-color,background-color] duration-150"
                required
              />
            </div>

            <div>
              <label htmlFor="task-desc" className="block text-sm font-medium text-zinc-700 mb-1.5">
                {isMateri ? 'Deskripsi / ringkasan materi *' : 'Deskripsi / instruksi tugas *'}
              </label>
              <textarea
                id="task-desc"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={
                  isMateri
                    ? 'Tuliskan ringkasan materi, topik bahasan, atau catatan belajar untuk mahasiswa'
                    : 'Tuliskan rincian pengerjaan, format dokumen, dan kriteria penilaian'
                }
                className="w-full min-w-0 px-4 py-3 rounded-2xl border border-zinc-200 bg-zinc-50 text-base leading-relaxed hover:border-zinc-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand transition-[border-color,background-color] duration-150 resize-none"
                required
              />
            </div>

            {/* Tenggat (hanya tampil untuk Tugas; tersembunyi mulus saat Materi dipilih) */}
            <div className="motion-reveal" data-open={!isMateri} aria-hidden={isMateri}>
              <div>
                <div className="pb-1">
                  <label htmlFor="task-deadline" className="block text-sm font-medium text-zinc-700 mb-1.5">
                    Tenggat pengumpulan *
                  </label>
                  <input
                    id="task-deadline"
                    type="datetime-local"
                    disabled={isMateri}
                    aria-invalid={Boolean(!isMateri && deadlineLocal && !isPreviewDeadlineValid)}
                    aria-describedby="deadline-help"
                    value={deadlineLocal}
                    onChange={(e) => {
                      setDeadlineLocal(e.target.value);
                      if (error) setError('');
                    }}
                    className={`block w-full min-w-0 max-w-full min-h-12 px-4 py-3 rounded-2xl border text-base tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 transition-[border-color,background-color] duration-150 ${
                      !isMateri && !isPreviewDeadlineValid && deadlineLocal
                        ? 'border-rose-300 bg-rose-50 text-rose-900 focus-visible:outline-rose-600'
                        : 'border-zinc-200 bg-zinc-50 text-zinc-900 hover:border-zinc-300 focus-visible:outline-brand'
                    }`}
                    required={!isMateri}
                  />
                  <p id="deadline-help" className="text-sm text-zinc-600 mt-2 leading-relaxed">
                    Urgensi otomatis: merah kurang dari 24 jam, kuning 1–3 hari, hijau lebih dari 3 hari. Setelah tenggat lewat, mahasiswa tidak dapat mengirim tugas.
                  </p>
                  {!isMateri && !isPreviewDeadlineValid && deadlineLocal && (
                    <p className="motion-error-enter text-sm font-semibold text-rose-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" />
                      Pilih tanggal dan jam setelah waktu sekarang.
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Lampiran Berkas (PDF, DOCX, dll.) & Tautan */}
            <div className="pt-4 border-t border-zinc-100 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-lg font-semibold text-zinc-900">
                  Lampiran <span className="text-sm font-normal text-zinc-600">(opsional)</span>
                </h3>
                <label className="motion-press min-h-11 px-4 py-2.5 rounded-full bg-zinc-100 text-sm font-semibold text-zinc-800 hover:bg-zinc-200 cursor-pointer inline-flex items-center gap-2 focus-within:outline-2 focus-within:outline-offset-2">
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  Pilih berkas
                  <input type="file" aria-label="Pilih berkas" onChange={handleFileUpload} className="sr-only" />
                </label>
              </div>
              <p className="text-sm text-zinc-600 leading-relaxed">
                Unggah berkas (PDF, DOCX, PPTX, atau format lainnya) agar dapat diunduh langsung oleh mahasiswa, atau tambahkan tautan referensi.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_auto] items-end gap-3">
                <div className="min-w-0">
                  <label htmlFor="attachment-name" className="block text-sm font-medium text-zinc-700 mb-2">Nama tautan (opsional)</label>
                  <input id="attachment-name" type="text" value={linkName} onChange={(e) => setLinkName(e.target.value)} placeholder="Contoh: Materi pertemuan"
                    className="w-full min-w-0 px-4 py-3 rounded-2xl border border-zinc-200 bg-zinc-50 text-base" />
                </div>
                <div className="min-w-0">
                  <label htmlFor="attachment-url" className="block text-sm font-medium text-zinc-700 mb-2">Alamat tautan</label>
                  <input id="attachment-url" type="text" inputMode="url" autoCapitalize="none" value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} placeholder="https://..."
                    className="w-full min-w-0 px-4 py-3 rounded-2xl border border-zinc-200 bg-zinc-50 text-base" />
                </div>
                <button type="button" onClick={handleAddLink} disabled={!linkUrl.trim()}
                  className="motion-press sm:col-span-2 xl:col-span-1 sm:justify-self-start min-h-11 px-5 py-3 rounded-full bg-zinc-100 text-zinc-900 text-sm font-semibold hover:bg-zinc-200 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer">
                  Tambah tautan
                </button>
              </div>

              {attachments.length > 0 && (
                <div className="flex flex-col divide-y divide-zinc-100 mt-1">
                  {attachments.map((att) => (
                    <div
                      key={att.id}
                      className="motion-item-enter flex items-center justify-between gap-2 py-2 text-sm"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {att.kind === 'link' ? (
                          <Link2 className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                        ) : (
                          <FileText className="w-3.5 h-3.5 text-zinc-600 shrink-0" />
                        )}
                        <span className="font-medium text-zinc-800 truncate">{att.name}</span>
                        <span className="text-sm text-zinc-600 shrink-0">
                          {formatFileSize(att.sizeBytes)}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {att.kind === 'file' && (
                          <button
                            type="button"
                            onClick={() => void handleDownloadPreview(att)}
                            className="motion-press w-11 h-11 sm:w-10 sm:h-10 flex items-center justify-center rounded-full text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 cursor-pointer"
                            aria-label={`Unduh lampiran ${att.name}`}
                            title="Unduh berkas"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => removeAttachment(att)}
                          className="motion-press w-11 h-11 sm:w-10 sm:h-10 flex items-center justify-center rounded-full text-zinc-600 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                          aria-label={`Hapus lampiran ${att.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {error && (
              <div
                key={errorSeq}
                role="alert"
                className="motion-error-enter rounded-2xl bg-rose-50 p-4 text-sm font-semibold text-rose-700 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div className="pt-5 border-t border-zinc-100 flex lg:hidden flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                type="submit"
                className="motion-press px-6 py-3 rounded-full bg-brand text-white text-sm font-semibold hover:bg-[#164694] inline-flex justify-center items-center gap-2 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>
                  {isEditMode
                    ? 'Simpan perubahan'
                    : isMateri
                      ? 'Publikasikan materi'
                      : 'Publikasikan tugas'}
                </span>
              </button>
              <Link
                to={courseId ? `/kelas/${courseId}` : homeRoute}
                className="motion-press text-center px-5 py-3 rounded-full bg-zinc-100 text-zinc-700 text-sm font-semibold hover:bg-zinc-200"
              >
                Batal
              </Link>
            </div>
          </form>
        </section>

        {/* Right Column: Live Preview */}
        <section className="lg:col-span-5 min-w-0 flex flex-col gap-5 lg:sticky lg:top-6 self-start w-full">
            <div className="hidden lg:flex items-center gap-3 lg-panel rounded-[28px] p-5">
              <button
                type="submit" form="assignment-form"
                className="motion-press px-6 py-3 rounded-full bg-brand text-white text-sm font-semibold hover:bg-[#164694] inline-flex justify-center items-center gap-2 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>
                  {isEditMode
                    ? 'Simpan perubahan'
                    : isMateri
                      ? 'Publikasikan materi'
                      : 'Publikasikan tugas'}
                </span>
              </button>
              <Link
                to={courseId ? `/kelas/${courseId}` : homeRoute}
                className="motion-press text-center px-5 py-3 rounded-full bg-zinc-100 text-zinc-700 text-sm font-semibold hover:bg-zinc-200"
              >
                Batal
              </Link>
            </div>
          <div className="lg-panel rounded-[28px] p-4 sm:p-6">
            <h3 className="text-base font-semibold text-zinc-900 mb-4">
              {isMateri ? 'Pratinjau materi' : 'Pratinjau tugas'}
            </h3>
            <div className="border-t border-zinc-100 pt-5">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span
                    key={kind}
                    className={`motion-pop-in inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                      isMateri ? 'bg-sky-100 text-sky-900' : 'bg-zinc-100 text-zinc-800'
                    }`}
                  >
                    {isMateri ? <BookOpen className="w-3.5 h-3.5" /> : <ClipboardList className="w-3.5 h-3.5" />}
                    {isMateri ? 'Materi' : 'Tugas'}
                  </span>
                </div>
                <h4 className="text-lg font-semibold text-zinc-900 break-words">
                  {title || (isMateri ? 'Judul materi Anda' : 'Judul tugas Anda')}
                </h4>
                <p className="text-sm text-zinc-500 mt-0.5">
                  {selectedCourse ? `${selectedCourse.name} (${selectedCourse.classGroup})` : 'Mata kuliah'}
                </p>
                <p className="text-sm text-zinc-600 mt-3 leading-relaxed whitespace-pre-line break-words">
                  {description ||
                    (isMateri
                      ? 'Ringkasan materi dan lampiran berkas akan ditampilkan di halaman kelas'
                      : 'Instruksi tugas akan ditampilkan di sini untuk mahasiswa')}
                </p>
                {isMateri ? (
                  <p className="text-sm font-medium tabular-nums text-zinc-600 mt-3">
                    Tanpa tenggat · {attachments.length} lampiran siap diunduh mahasiswa
                  </p>
                ) : (
                  <>
                    <p className="text-sm font-medium tabular-nums text-zinc-700 mt-3">
                      Tenggat: {deadlineLocal ? formatDateTimeID(previewDeadlineIso) : 'Belum ditentukan'}
                    </p>
                    {deadlineLocal && (
                      <span
                        key={previewUrgency.level}
                        className={`motion-pop-in inline-flex px-3 py-1 rounded-full text-xs font-semibold mt-3 transition-colors duration-200 ${previewStyles.badge}`}
                      >
                        {previewUrgency.label}
                      </span>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}

