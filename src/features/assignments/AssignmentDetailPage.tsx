import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useParams, useLocation } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileText,
  Link2,
  Lock,
  Send,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAkademikaStore } from '../../store/useAkademikaStore';
import { deleteFileBlob, downloadAttachment, saveFileBlob } from '../../data/fileStorage';
import type { Attachment } from '../../shared/types/models';
import { AppShell } from '../../shared/components/AppShell';
import { EmptyState } from '../../shared/components/EmptyState';
import { SubmissionStatusBadge, getUrgencyStyles } from '../../shared/components/UrgencyBadge';
import {
  calculateUrgency,
  formatDateTimeID,
  formatFileSize,
  getCountdownInfo,
} from '../../shared/utils/date';

export function AssignmentDetailPage() {
  const location = useLocation();
  const origin = location.state as { returnTo?: string; returnLabel?: string } | null;
  const hasOrigin = typeof origin?.returnTo === 'string' && /^\/(mahasiswa\/(beranda|notifikasi)|kelas\/[^/?]+)(\?|$)/.test(origin.returnTo);
  const returnTo = hasOrigin ? origin!.returnTo! : '/mahasiswa/beranda';
  const returnLabel = hasOrigin ? origin!.returnLabel || 'Kembali ke daftar tugas' : 'Kembali ke beranda';
  const { id } = useParams<{ id: string }>();
  const currentUser = useAkademikaStore((s) =>
    s.users.find((u) => u.id === s.currentUserId) ?? null,
  );
  const users = useAkademikaStore((s) => s.users);
  const courses = useAkademikaStore((s) => s.courses);
  const assignments = useAkademikaStore((s) => s.assignments);
  const submissions = useAkademikaStore((s) => s.submissions);
  const submitAssignment = useAkademikaStore((s) => s.submitAssignment);
  const pushToast = useAkademikaStore((s) => s.pushToast);

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [note, setNote] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [linkLabel, setLinkLabel] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [error, setError] = useState('');
  const [errorSeq, setErrorSeq] = useState(0);
  const linkToggleRef = useRef<HTMLButtonElement | null>(null);

  // Live countdown ticker per detik
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Reset form pengumpulan jika berpindah ke tugas lain
  useEffect(() => {
    setNote('');
    setAttachments([]);
    setShowLinkInput(false);
    setLinkLabel('');
    setLinkUrl('');
    setError('');
  }, [id]);

  if (!currentUser) return null;

  const assignment = assignments.find((a) => a.id === id);
  const course = assignment ? courses.find((c) => c.id === assignment.courseId) : undefined;
  const isEnrolled = course?.studentIds.includes(currentUser.id) ?? false;

  if (!assignment || !course || !isEnrolled) {
    return (
      <AppShell title="Detail Tugas" backTo={returnTo} backLabel={returnLabel}>
        <EmptyState
          title="Tugas tidak ditemukan"
          description="Tugas ini tidak tersedia atau Anda belum bergabung pada kelas mata kuliah terkait."
          action={
            <Link
              to="/mahasiswa/beranda"
              className="px-5 py-2.5 rounded-full bg-brand text-white text-sm font-semibold"
            >
              Kembali ke Beranda
            </Link>
          }
        />
      </AppShell>
    );
  }

  const lecturer = users.find((u) => u.id === course.lecturerId);
  const isMateri = assignment.kind === 'materi';
  const existingSubmission = submissions.find(
    (s) => s.assignmentId === assignment.id && s.studentId === currentUser.id,
  );
  const deadlineIso = assignment.deadline;
  const urgency = deadlineIso
    ? calculateUrgency(deadlineIso, Boolean(existingSubmission), nowMs)
    : null;
  const countdown = deadlineIso ? getCountdownInfo(deadlineIso, nowMs) : null;
  const isSubmissionLocked = !isMateri && !existingSubmission && Boolean(countdown?.isOverdue);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const item: Attachment = {
      id: `satt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      name: file.name,
      kind: 'file',
      sizeBytes: file.size,
      mimeType: file.type || 'application/octet-stream',
    };
    await saveFileBlob(item.id, file);
    setAttachments((prev) => [...prev, item]);
    e.target.value = '';
  };

  const handleDownloadFile = async (att: Attachment) => {
    const ok = await downloadAttachment(att);
    if (ok) {
      pushToast({ title: 'Mengunduh berkas', description: att.name, variant: 'info' });
    }
  };

  const handleAddLink = () => {
    if (!linkUrl.trim()) return;
    const url = linkUrl.trim().startsWith('http') ? linkUrl.trim() : `https://${linkUrl.trim()}`;
    setAttachments((prev) => [
      ...prev,
      {
        id: `slnk-${Date.now().toString(36)}`,
        name: linkLabel.trim() || url,
        kind: 'link',
        url,
      },
    ]);
    setLinkLabel('');
    setLinkUrl('');
    linkToggleRef.current?.focus();
    setShowLinkInput(false);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const result = submitAssignment(assignment.id, note, attachments);
    if (!result.ok) {
      setError(result.error ?? 'Gagal mengumpulkan tugas.');
      setErrorSeq((n) => n + 1);
    }
  };

  const bannerBg = isMateri
    ? 'bg-sky-100 text-sky-950'
    : existingSubmission
      ? 'bg-cardmint'
      : urgency
        ? getUrgencyStyles(urgency.level).badge
        : 'bg-zinc-100';

  return (
    <AppShell
      title={assignment.title}
      subtitle={`${course.name} (${course.code} · ${course.classGroup}) · ${lecturer?.name ?? '-'}`}
      backTo={returnTo} backLabel={returnLabel}
      headerActions={
        <Link
          to={`/kelas/${course.id}`}
          className="motion-press min-h-11 py-2.5 inline-flex items-center px-4 rounded-full bg-white text-sm font-semibold text-zinc-700 hover:bg-zinc-100"
        >
          Buka kelas
        </Link>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Status/Countdown Banner + Instructions & Dosen Attachments */}
        <div className={`${isMateri ? 'lg:col-span-12' : 'lg:col-span-7'} min-w-0 flex flex-col gap-5`}>
          {/* Status / Countdown Banner (smooth color transition on submission) */}
          <section className={`rounded-[28px] p-4 sm:p-5 md:px-6 transition-colors duration-300 ease-[var(--ease-out)] ${bannerBg}`}>
            {isMateri ? (
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="w-10 h-10 rounded-full bg-white/75 text-sky-800 flex items-center justify-center shrink-0">
                    <BookOpen className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-zinc-950">Materi kuliah</p>
                    <p className="text-sm text-zinc-700 mt-0.5">
                      Materi ini tidak memiliki tenggat waktu dan tidak perlu dikumpulkan
                    </p>
                  </div>
                </div>
              </div>
            ) : existingSubmission ? (
              <div key="submitted" className="motion-panel-enter flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="motion-pop-in w-10 h-10 rounded-full bg-white/75 text-emerald-700 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-zinc-950">Tugas sudah dikumpulkan</p>
                    <p className="text-sm tabular-nums text-zinc-700 mt-0.5">
                      Dikumpulkan pada {formatDateTimeID(existingSubmission.submittedAt)}
                    </p>
                  </div>
                </div>
                {deadlineIso && (
                  <span className="text-sm font-medium tabular-nums text-zinc-700 inline-flex items-center gap-1.5 shrink-0">
                    <Clock className="w-4 h-4" />
                    Tenggat {formatDateTimeID(deadlineIso)}
                  </span>
                )}
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-zinc-950">
                    {countdown?.isOverdue ? 'Pengumpulan ditutup (melewati tenggat)' : 'Sisa waktu pengumpulan'}
                  </p>
                  {deadlineIso && (
                    <p className="text-sm tabular-nums text-zinc-700 mt-0.5">
                      Tenggat {formatDateTimeID(deadlineIso)}
                    </p>
                  )}
                </div>

                {countdown && (
                  <p className="text-base font-semibold tabular-nums">
                    {countdown.compact}
                  </p>
                )}
              </div>
            )}
          </section>

          {/* Instructions & Dosen Attachments */}
          <section className="lg-panel rounded-[28px] p-4 sm:p-6">
            <h2 className="text-lg font-semibold text-zinc-900 mb-3">
              {isMateri ? 'Ringkasan materi' : 'Instruksi tugas'}
            </h2>
            <p className="text-base text-zinc-700 leading-7 whitespace-pre-line break-words max-w-prose">
              {assignment.description}
            </p>

            <div className="mt-6 pt-5 border-t border-zinc-100">
              <h3 className="text-sm font-medium tabular-nums text-zinc-500 mb-3">
                Lampiran dosen ({assignment.attachments.length})
              </h3>
              {assignment.attachments.length === 0 ? (
                <p className="text-sm text-zinc-500">Tidak ada lampiran tambahan dari dosen.</p>
              ) : (
                <div className="flex flex-col divide-y divide-zinc-100">
                  {assignment.attachments.map((att) => (
                    <div
                      key={att.id}
                      className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-9 h-9 rounded-xl bg-zinc-100 flex items-center justify-center text-zinc-700 shrink-0">
                          {att.kind === 'link' ? (
                            <Link2 className="w-4 h-4 text-sky-600" />
                          ) : (
                            <FileText className="w-4 h-4" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-zinc-900 truncate">{att.name}</p>
                          <p className="text-sm text-zinc-500 truncate">
                            {att.kind === 'link' ? att.url : formatFileSize(att.sizeBytes)}
                          </p>
                        </div>
                      </div>
                      {att.kind === 'link' && att.url ? (
                        <a
                          href={att.url}
                          target="_blank"
                          rel="noreferrer"
                          className="motion-press group min-h-11 sm:min-h-9 px-3.5 py-2 rounded-full bg-zinc-100 text-sm font-semibold text-zinc-800 hover:bg-brand hover:text-white inline-flex items-center gap-1 shrink-0"
                        >
                          <span>Buka</span>
                          <ExternalLink className="w-3 h-3 motion-arrow-glide" />
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void handleDownloadFile(att)}
                          className="motion-press min-h-11 sm:min-h-9 px-3.5 py-2 rounded-full bg-zinc-100 text-sm font-semibold text-zinc-800 hover:bg-brand hover:text-white inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Unduh</span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Right Column (5 cols): Submission Form / Locked Notice / Completed Summary (hanya untuk Tugas) */}
        {!isMateri && (
        <section className="lg:col-span-5 min-w-0 lg-panel rounded-[28px] p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <h2 className="text-lg font-semibold text-zinc-900">Pengumpulan tugas</h2>
            {existingSubmission && <SubmissionStatusBadge status={existingSubmission.status} />}
          </div>

          {existingSubmission ? (
            <div key="done-summary" className="motion-panel-enter mt-5 flex flex-col gap-5">
              <div>
                <p className="text-sm font-medium text-zinc-500 mb-1.5">Catatan Anda</p>
                <p className="text-base text-zinc-800 leading-relaxed break-words">
                  {existingSubmission.note || 'Tidak ada catatan tambahan'}
                </p>
              </div>

              <div className="pt-4 border-t border-zinc-100">
                <p className="text-sm font-medium tabular-nums text-zinc-500 mb-2.5">
                  Lampiran Anda ({existingSubmission.attachments.length})
                </p>
                {existingSubmission.attachments.length === 0 ? (
                  <p className="text-sm text-zinc-500">Tidak ada lampiran yang diunggah.</p>
                ) : (
                  <div className="flex flex-col divide-y divide-zinc-100">
                    {existingSubmission.attachments.map((att) => (
                      <div
                        key={att.id}
                        className="flex items-center justify-between gap-2.5 py-2.5 first:pt-0 last:pb-0 text-sm"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-8 h-8 rounded-xl bg-zinc-100 flex items-center justify-center shrink-0">
                            {att.kind === 'link' ? (
                              <Link2 className="w-3.5 h-3.5 text-sky-600" />
                            ) : (
                              <FileText className="w-3.5 h-3.5 text-zinc-600" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <p className="font-medium text-zinc-800 truncate">{att.name}</p>
                            {att.kind === 'file' && (
                              <p className="text-xs text-zinc-500">{formatFileSize(att.sizeBytes)}</p>
                            )}
                          </div>
                        </div>
                        {att.kind === 'link' && att.url ? (
                          <a
                            href={att.url}
                            target="_blank"
                            rel="noreferrer"
                            className="motion-press group min-h-11 sm:min-h-9 px-3.5 py-2 rounded-full bg-zinc-100 text-sm font-semibold text-zinc-700 hover:bg-zinc-200 inline-flex items-center gap-1 shrink-0"
                          >
                            <span>Buka</span>
                            <ExternalLink className="w-3 h-3 motion-arrow-glide" />
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void handleDownloadFile(att)}
                            className="motion-press min-h-11 sm:min-h-9 px-3.5 py-2 rounded-full bg-zinc-100 text-sm font-semibold text-zinc-700 hover:bg-brand hover:text-white inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Unduh</span>
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <Link
                to={hasOrigin ? returnTo : '/mahasiswa/beranda?tab=selesai'}
                className="motion-press w-full py-3 px-4 rounded-full bg-zinc-100 text-zinc-800 text-sm font-semibold hover:bg-zinc-200 text-center"
              >
                {hasOrigin ? returnLabel : 'Kembali ke tugas dikumpulkan'}
              </Link>
            </div>
          ) : isSubmissionLocked ? (
            <div key="locked" className="motion-panel-enter mt-4 flex flex-col gap-4">
              <div className="rounded-2xl bg-rose-50 p-4 flex items-start gap-3">
                <span className="w-9 h-9 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                  <Lock className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-rose-900">Pengumpulan ditutup</p>
                  <p className="text-sm text-rose-800/90 mt-1 leading-relaxed tabular-nums">
                    Tenggat waktu tugas ini telah berakhir
                    {deadlineIso ? ` pada ${formatDateTimeID(deadlineIso)}` : ''}. Anda tidak dapat lagi mengirim jawaban untuk tugas ini.
                  </p>
                </div>
              </div>
              <Link
                to={returnTo}
                className="motion-press w-full py-3 px-4 rounded-full bg-zinc-100 text-zinc-800 text-sm font-semibold hover:bg-zinc-200 text-center"
              >
                {returnLabel}
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-1 flex flex-col gap-5">
              <p className="text-sm text-zinc-500 leading-relaxed">
                Tambahkan catatan atau lampiran pekerjaan Anda (opsional), lalu kumpulkan tugas sebelum tenggat berakhir.
              </p>

              {/* Lampiran File & Tautan */}
              <div className="flex flex-col gap-3">
                <span className="text-sm font-medium text-zinc-800">Lampiran</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="motion-press min-h-11 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-zinc-950 py-2.5 px-3.5 rounded-full bg-zinc-100 text-sm font-semibold text-zinc-800 hover:bg-zinc-200 cursor-pointer inline-flex items-center justify-center gap-1.5">
                    <Upload className="w-4 h-4" />
                    <span>Pilih berkas</span>
                    <input type="file" onChange={handleFileChange} className="sr-only" />
                  </label>
                  <button
                    ref={linkToggleRef}
                    type="button"
                    aria-expanded={showLinkInput}
                    aria-controls="student-link-input-panel"
                    onClick={() => setShowLinkInput((v) => !v)}
                    className={`motion-press min-h-11 py-2.5 px-3.5 rounded-full text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                      showLinkInput
                        ? 'bg-brand text-white'
                        : 'bg-zinc-100 text-zinc-800 hover:bg-zinc-200'
                    }`}
                  >
                    <Link2 className="w-4 h-4" />
                    <span>Tambah tautan</span>
                  </button>
                </div>

                <p className="text-sm text-zinc-600 leading-relaxed">
                  Anda dapat mengunggah berkas (PDF, DOCX, PPTX, atau format lainnya) atau menambahkan tautan agar dapat diunduh dan dibuka oleh dosen.
                </p>
                <div
                  id="student-link-input-panel"
                  className="motion-reveal"
                  data-open={showLinkInput}
                  aria-hidden={!showLinkInput}
                >
                  <div>
                    <div className="flex flex-col gap-2 pt-1">
                      <label htmlFor="link-title" className="text-sm font-medium text-zinc-800">Judul tautan (opsional)</label>
                      <input
                        id="link-title"
                        type="text"
                        value={linkLabel}
                        onChange={(e) => setLinkLabel(e.target.value)}
                        placeholder="Misalnya: Repositori GitHub"
                        className="w-full px-4 py-2.5 rounded-2xl border border-zinc-200 bg-zinc-50 text-sm text-zinc-900 placeholder:text-zinc-400 hover:border-zinc-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand transition-[border-color,background-color] duration-150"
                      />
                      <label htmlFor="link-url" className="text-sm font-medium text-zinc-800">Alamat tautan</label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          id="link-url"
                          type="text"
                          value={linkUrl}
                          onChange={(e) => setLinkUrl(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddLink();
                            }
                          }}
                          placeholder="https://..."
                          className="min-w-0 flex-1 px-4 py-2.5 rounded-2xl border border-zinc-200 bg-zinc-50 text-sm text-zinc-900 placeholder:text-zinc-400 hover:border-zinc-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand transition-[border-color,background-color] duration-150"
                        />
                        <button
                          type="button"
                          onClick={handleAddLink}
                          className="motion-press min-h-11 w-full sm:w-auto px-4 py-2.5 rounded-full bg-brand text-white text-sm font-semibold hover:bg-[#164694] cursor-pointer shrink-0"
                        >
                          Tambahkan
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {attachments.length > 0 && (
                  <div className="flex flex-col divide-y divide-zinc-100 pt-1">
                    {attachments.map((att) => (
                      <div
                        key={att.id}
                        className="motion-item-enter flex items-center justify-between gap-2.5 py-2 text-sm"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {att.kind === 'link' ? (
                            <Link2 className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                          ) : (
                            <FileText className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                          )}
                          <span className="truncate font-medium text-zinc-800">{att.name}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (att.kind === 'file') {
                              void deleteFileBlob(att.id);
                            }
                            setAttachments((prev) => prev.filter((item) => item.id !== att.id));
                          }}
                          className="motion-press w-11 h-11 rounded-full hover:bg-rose-50 text-zinc-500 hover:text-rose-600 flex items-center justify-center cursor-pointer shrink-0"
                          aria-label="Hapus lampiran"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Catatan Pengumpulan */}
              <div>
                <label htmlFor="sub-note" className="block text-sm font-medium text-zinc-800 mb-2">
                  Catatan (opsional)
                </label>
                <textarea
                  id="sub-note"
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Tulis catatan singkat untuk dosen"
                  className="w-full px-4 py-3 rounded-2xl border border-zinc-200 bg-zinc-50 text-sm text-zinc-900 placeholder:text-zinc-400 hover:border-zinc-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand transition-[border-color,background-color] duration-150 resize-none"
                />
              </div>

              {error && (
                <div
                  key={errorSeq}
                  role="alert"
                  className="motion-error-enter rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="motion-press w-full py-3.5 px-5 rounded-full bg-brand text-white text-sm font-semibold hover:bg-[#164694] flex items-center justify-center gap-2 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>Kumpulkan tugas</span>
              </button>
            </form>
          )}
        </section>
        )}
      </div>
    </AppShell>
  );
}
