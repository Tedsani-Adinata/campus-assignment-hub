import { SelectionDropdown } from '../../shared/components/SelectionDropdown';
import { useReducedMotion } from '../../shared/hooks/useReducedMotion';
import { useSlidingClipIndicator } from '../../shared/hooks/useSlidingClipIndicator';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { BookOpen, ClipboardPlus, Clock, Download, Edit3, ExternalLink, FileText, Link2, Plus } from 'lucide-react';
import { useAkademikaStore } from '../../store/useAkademikaStore';
import { downloadAttachment } from '../../data/fileStorage';
import type { Attachment } from '../../shared/types/models';
import { AppShell } from '../../shared/components/AppShell';
import { AvatarBadge } from '../../shared/components/AvatarBadge';
import { EmptyState } from '../../shared/components/EmptyState';
import { SubmissionStatusBadge } from '../../shared/components/UrgencyBadge';
import { formatDateTimeID, formatFileSize, sortClosestDeadlineFirst } from '../../shared/utils/date';

type FilterStatus = 'semua' | 'tepat_waktu' | 'belum_selesai';

const CHART_COLORS = {
  tepat_waktu: '#047857',
  belum_selesai: '#a1a1aa',
};

function escapeCsvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function MonitoringPage() {
  const reducedMotion = useReducedMotion();
  const [chartMounted, setChartMounted] = useState(false);
  useEffect(() => {
    const id = window.requestAnimationFrame(() => setChartMounted(true));
    return () => window.cancelAnimationFrame(id);
  }, []);
  const [searchParams, setSearchParams] = useSearchParams();
  const currentUser = useAkademikaStore((s) =>
    s.users.find((u) => u.id === s.currentUserId) ?? null,
  );
  const users = useAkademikaStore((s) => s.users);
  const courses = useAkademikaStore((s) => s.courses);
  const assignments = useAkademikaStore((s) => s.assignments);
  const submissions = useAkademikaStore((s) => s.submissions);
  const pushToast = useAkademikaStore((s) => s.pushToast);

  const handleDownloadFile = async (att: Attachment) => {
    const ok = await downloadAttachment(att);
    if (ok) {
      pushToast({ title: 'Mengunduh berkas mahasiswa', description: att.name, variant: 'info' });
    }
  };

  const isAdmin = currentUser?.role === 'admin';
  const routePrefix = isAdmin ? '/admin' : '/dosen';

  const myCourses = useMemo(
    () =>
      currentUser
        ? isAdmin
          ? courses
          : courses.filter((c) => c.lecturerId === currentUser.id)
        : [],
    [courses, currentUser, isAdmin],
  );

  const paramCourseId = searchParams.get('kelasId');
  const selectedCourseId =
    myCourses.find((c) => c.id === paramCourseId)?.id ?? myCourses[0]?.id ?? '';

  const courseAssignments = useMemo(
    () =>
      sortClosestDeadlineFirst(
        assignments.filter((a) => a.courseId === selectedCourseId && a.kind !== 'materi'),
      ),
    [assignments, selectedCourseId],
  );

  const paramAssignmentId = searchParams.get('tugasId');
  const selectedAssignmentId =
    courseAssignments.find((a) => a.id === paramAssignmentId)?.id ?? courseAssignments[0]?.id ?? '';

  const rawStatus = searchParams.get('status');
  const statusFilter: FilterStatus =
    rawStatus === 'tepat_waktu' || rawStatus === 'belum_selesai' ? rawStatus : 'semua';
  const setStatusFilter = (status: FilterStatus) => {
    const next = new URLSearchParams(searchParams);
    if (status === 'semua') next.delete('status'); else next.set('status', status);
    setSearchParams(next, { preventScrollReset: true });
  };

  const statusFilterClip = useSlidingClipIndicator<HTMLDivElement>({
    activeKey: `${selectedAssignmentId}-${statusFilter}`,
    radius: '9999px',
  });

  const selectedCourse = myCourses.find((c) => c.id === selectedCourseId);
  const selectedAssignment = courseAssignments.find((a) => a.id === selectedAssignmentId);

  const studentRows = useMemo(() => {
    if (!selectedCourse || !selectedAssignment) return [];
    const enrolled = users.filter((u) => selectedCourse.studentIds.includes(u.id));
    return enrolled.map((student) => {
      const sub = submissions.find(
        (s) => s.assignmentId === selectedAssignment.id && s.studentId === student.id,
      );
      const status: 'tepat_waktu' | 'belum_selesai' = sub ? 'tepat_waktu' : 'belum_selesai';
      return { student, submission: sub, status };
    });
  }, [selectedCourse, selectedAssignment, users, submissions]);

  const counts = useMemo(() => {
    let selesai = 0;
    let belumSelesai = 0;
    for (const row of studentRows) {
      if (row.status === 'tepat_waktu') selesai++;
      else belumSelesai++;
    }
    const total = studentRows.length;
    const pct = total === 0 ? 0 : Math.round((selesai / total) * 100);
    return { selesai, belumSelesai, total, pct };
  }, [studentRows]);

  const chartData = [
    { name: 'Dikumpulkan', value: counts.selesai, color: CHART_COLORS.tepat_waktu },
    { name: 'Belum mengumpulkan', value: counts.belumSelesai, color: CHART_COLORS.belum_selesai },
  ].filter((d) => d.value > 0);

  const filteredRows =
    statusFilter === 'semua'
      ? studentRows
      : studentRows.filter((r) => r.status === statusFilter);

  const handleCourseChange = (newCourseId: string) => {
    const firstTask = sortClosestDeadlineFirst(
      assignments.filter((a) => a.courseId === newCourseId && a.kind !== 'materi'),
    )[0];
    const next = new URLSearchParams();
    next.set('kelasId', newCourseId);
    if (firstTask) next.set('tugasId', firstTask.id);
    setSearchParams(next);
  };

  const handleAssignmentChange = (newAssignmentId: string) => {
    const next = new URLSearchParams();
    next.set('kelasId', selectedCourseId);
    next.set('tugasId', newAssignmentId);
    setSearchParams(next);
  };

  const handleExportCsv = () => {
    if (!selectedCourse || !selectedAssignment) return;
    const headers = [
      'Nama Mahasiswa',
      'NIM',
      'Status',
      'Waktu Pengumpulan',
      'Catatan',
      'Lampiran',
    ];
    const rows = studentRows.map(({ student, submission, status }) => [
      student.name,
      student.identifier,
      status === 'tepat_waktu' ? 'Dikumpulkan' : 'Belum mengumpulkan',
      submission ? formatDateTimeID(submission.submittedAt) : '-',
      submission?.note ?? '',
      submission?.attachments.map((att) => att.name).join('; ') ?? '',
    ]);
    const csvContent =
      '\uFEFF' +
      [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const safeCourse = selectedCourse.code.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const safeTitle = selectedAssignment.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40);
    const link = document.createElement('a');
    link.href = url;
    link.download = `rekap-${safeCourse}-${safeTitle || 'tugas'}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    pushToast({
      title: 'Rekap CSV berhasil diunduh',
      description: `${studentRows.length} data mahasiswa dari ${selectedCourse.name}.`,
      variant: 'success',
    });
  };

  if (!currentUser) return null;

  return (
    <AppShell
      title={isAdmin ? 'Monitoring pengumpulan global' : 'Monitoring pengumpulan'}
      subtitle={
        isAdmin
          ? 'Pantau pengumpulan tugas dan unduh berkas mahasiswa dari seluruh kelas'
          : 'Pilih tugas untuk melihat siapa yang sudah mengumpulkan dan siapa yang belum'
      }
      backTo={`${routePrefix}/beranda`}
      headerActions={
        isAdmin ? (
          <Link
            to={
              selectedCourseId
                ? `/admin/buat-tugas?kelasId=${selectedCourseId}`
                : '/admin/buat-tugas'
            }
            className="motion-press min-h-11 px-4 py-2.5 rounded-full bg-brand text-white text-sm font-semibold hover:bg-[#164694] inline-flex items-center gap-1.5"
          >
            <ClipboardPlus className="w-4 h-4" />
            <span>Buat tugas / materi</span>
          </Link>
        ) : undefined
      }
    >
      {myCourses.length === 0 ? (
        <EmptyState
          title="Belum ada kelas untuk dimonitor"
          description="Buat kelas dan tugas terlebih dahulu agar grafik monitoring ketuntasan tersedia."
          action={
            <Link
              to={isAdmin ? '/admin/kelas' : '/dosen/buat-kelas'}
              className="motion-press px-5 py-2.5 rounded-full bg-brand text-white text-sm font-semibold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Buat kelas</span>
            </Link>
          }
        />
      ) : (
        <div className="flex flex-col gap-5">
          {/* Filter Bar Bento Card */}
          <section className="lg-panel rounded-[28px] p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 items-start gap-4">
            <SelectionDropdown inline label="Pilih kelas" value={selectedCourseId} onChange={handleCourseChange}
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
                  icon: BookOpen,
                };
              })}
            />
            <SelectionDropdown inline key={selectedCourseId} label="Pilih tugas" value={selectedAssignmentId} onChange={handleAssignmentChange}
              placeholder="Belum ada tugas di kelas ini"
              items={courseAssignments.map((assignment) => ({
                id: assignment.id,
                name: assignment.title,
                detail: assignment.deadline ? `Tenggat ${formatDateTimeID(assignment.deadline)}` : undefined,
                icon: FileText,
              }))}
            />
          </section>

          {!selectedAssignment ? (
            <EmptyState
              title="Belum ada tugas di kelas ini"
              description="Buat tugas untuk kelas ini agar grafik donat dan tabel status mahasiswa muncul."
              action={
                <Link
                  to={`${routePrefix}/buat-tugas?kelasId=${selectedCourseId}`}
                  className="motion-press px-5 py-2.5 rounded-full bg-brand text-white text-sm font-semibold inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Buat tugas untuk kelas ini</span>
                </Link>
              }
            />
          ) : (
            <>
              {/* Top Analytics Grid: Donut Chart + Summary & Progress Bar */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Donut Chart Card (Recharts) */}
                <section className="lg:col-span-5 min-w-0 lg-panel rounded-[28px] p-4 sm:p-5 grid grid-cols-1 xl:grid-cols-[180px_1fr] items-center gap-x-4">
                  <div className="flex items-center justify-between mb-2 xl:col-span-2">
                    <h2 className="text-lg font-semibold text-zinc-900">Status pengumpulan</h2>
                  </div>

                  {counts.total === 0 ? (
                    <div className="h-[180px] flex items-center justify-center text-sm text-zinc-500">
                      Belum ada mahasiswa terdaftar di kelas ini.
                    </div>
                  ) : (
                    <div className="relative h-[180px] w-full min-w-[180px]" role="img" aria-label={`${counts.selesai} dari ${counts.total} mahasiswa sudah mengumpulkan, ${counts.belumSelesai} belum mengumpulkan.`}>
                      <ResponsiveContainer width="100%" height={180}>
                        <PieChart>
                          <Pie
                            isAnimationActive={!reducedMotion}
                            animationBegin={0}
                            animationDuration={420}
                            animationEasing="ease-out"
                            data={reducedMotion || chartMounted ? chartData : []}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            innerRadius={55}
                            outerRadius={77}
                            paddingAngle={3}
                            strokeWidth={0}
                          >
                            {(reducedMotion || chartMounted ? chartData : []).map((entry) => (
                              <Cell key={entry.name} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip
                            contentStyle={{
                              borderRadius: '14px',
                              border: '1px solid #e4e4e7',
                              fontSize: '12px',
                              fontWeight: 600,
                            }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                      {/* Center Donut Metric */}
                      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-2xl font-semibold tabular-nums text-zinc-950">{counts.pct}%</span>
                        <span className="text-xs font-medium tabular-nums text-zinc-500">
                          {counts.selesai}/{counts.total} terkumpul
                        </span>
                      </div>
                    </div>
                  )}

                  <dl className="space-y-3 pt-4 xl:pt-0 border-t xl:border-t-0 border-zinc-100 text-sm">
                    {[
                      { label: 'Dikumpulkan', count: counts.selesai, color: CHART_COLORS.tepat_waktu },
                      { label: 'Belum mengumpulkan', count: counts.belumSelesai, color: CHART_COLORS.belum_selesai },
                    ].map((item) => (
                      <div key={item.label} className="flex items-center justify-between gap-3">
                        <dt className="flex items-center gap-2 text-zinc-700"><span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: item.color }} />{item.label}</dt>
                        <dd className="font-semibold tabular-nums text-zinc-950">{item.count}</dd>
                      </div>
                    ))}
                  </dl>
                </section>

                {/* Right Summary & Progress Bar Card */}
                <section className="lg:col-span-7 min-w-0 lg-panel rounded-[28px] p-4 sm:p-5 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        {selectedAssignment.deadline && (
                          <div className="flex flex-wrap items-center gap-2 mb-1.5">
                            <span className="text-sm tabular-nums text-zinc-500 inline-flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5" />
                              Tenggat {formatDateTimeID(selectedAssignment.deadline)}
                            </span>
                          </div>
                        )}
                        <h3 className="text-lg font-semibold text-zinc-900 break-words">
                          {selectedAssignment.title}
                        </h3>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={handleExportCsv}
                          className="motion-press min-h-11 px-3.5 py-2.5 rounded-full bg-brand text-white text-sm font-semibold hover:bg-[#164694] inline-flex items-center gap-1.5 cursor-pointer"
                          title="Unduh rekap pengumpulan tugas dalam format CSV"
                        >
                          <Download className="w-4 h-4" />
                          <span>Ekspor CSV</span>
                        </button>
                        <Link
                          to={`${routePrefix}/edit-tugas/${selectedAssignment.id}`}
                          className="motion-press min-h-11 px-3.5 py-2.5 rounded-full bg-zinc-100 text-sm font-semibold text-zinc-700 hover:bg-zinc-200 inline-flex items-center gap-1.5 shrink-0"
                        >
                          <Edit3 className="w-4 h-4" />
                          <span>Edit tugas</span>
                        </Link>
                      </div>
                    </div>

                    <p className="text-sm text-zinc-600 mt-2 leading-relaxed">
                      {selectedAssignment.description}
                    </p>
                  </div>

                  <div className="border-t border-zinc-100 pt-3">
                    <p className="text-base font-semibold tabular-nums text-zinc-900">{counts.selesai} dari {counts.total} mahasiswa sudah mengumpulkan</p>
                    <p className="text-sm tabular-nums text-zinc-600 mt-1 leading-relaxed">
                      {counts.total === 0 ? 'Belum ada mahasiswa terdaftar di kelas ini' : `${counts.pct}% dari seluruh mahasiswa di kelas ini sudah mengumpulkan sebelum tenggat berakhir`}
                    </p>
                    <Link to={`/kelas/${selectedCourseId}`} className="inline-flex min-h-11 sm:min-h-9 items-center mt-1 text-sm font-medium text-brand hover:underline underline-offset-4">Lihat kelas</Link>
                  </div>
                </section>
              </div>

              {/* Per-Student Status Table */}
              <section className="lg-panel rounded-[28px] p-4 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                  <h3 className="text-lg font-semibold text-zinc-900">
                    Status pengumpulan tiap mahasiswa
                  </h3>
                  <div
                    ref={statusFilterClip.containerRef}
                    className="relative flex items-center gap-1.5 flex-wrap"
                  >
                    {(
                      [
                        { id: 'semua', label: `Semua (${counts.total})` },
                        { id: 'tepat_waktu', label: `Dikumpulkan (${counts.selesai})` },
                        { id: 'belum_selesai', label: `Belum mengumpulkan (${counts.belumSelesai})` },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        data-pill-active={statusFilter === f.id ? 'true' : undefined}
                        onClick={() => setStatusFilter(f.id)}
                        aria-pressed={statusFilter === f.id}
                        className="motion-press min-h-11 whitespace-nowrap text-center px-3.5 py-2 rounded-full text-sm font-semibold tabular-nums cursor-pointer bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
                      >
                        {f.label}
                      </button>
                    ))}
                    <div
                      ref={statusFilterClip.indicatorRef}
                      aria-hidden="true"
                      className="motion-clip-indicator flex items-center gap-1.5 flex-wrap"
                    >
                      {(
                        [
                          { id: 'semua', label: `Semua (${counts.total})` },
                          { id: 'tepat_waktu', label: `Dikumpulkan (${counts.selesai})` },
                          { id: 'belum_selesai', label: `Belum mengumpulkan (${counts.belumSelesai})` },
                        ] as const
                      ).map((f) => (
                        <span
                          key={f.id}
                          className="min-h-11 inline-flex items-center whitespace-nowrap text-center px-3.5 py-2 rounded-full text-sm font-semibold tabular-nums bg-brand text-white"
                        >
                          {f.label}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div key={`${selectedAssignment.id}-${statusFilter}`} className="motion-panel-enter">
                {filteredRows.length === 0 ? (
                  <p className="text-sm text-zinc-500 text-center py-8">
                    Tidak ada mahasiswa pada kategori filter ini
                  </p>
                ) : (
                  <div className="min-w-0 lg:overflow-x-auto">
                    <table className="block lg:table w-full text-left border-collapse">
                      <thead className="hidden lg:table-header-group">
                        <tr className="border-b border-zinc-100 text-sm text-zinc-500">
                          <th className="py-3 pr-4 font-medium">Mahasiswa</th>
                          <th className="py-3 px-4 font-medium">Status</th>
                          <th className="py-3 px-4 font-medium">Waktu pengumpulan</th>
                          <th className="py-3 pl-4 font-medium">Catatan & lampiran</th>
                        </tr>
                      </thead>
                      <tbody className="block lg:table-row-group divide-y divide-zinc-100 text-sm">
                        {filteredRows.map(({ student, submission, status }) => (
                          <tr key={student.id} className="grid grid-cols-1 gap-3 py-5 lg:table-row lg:py-0 hover:bg-zinc-50/70 transition-colors duration-150">
                            <td className="block lg:table-cell lg:py-4 lg:pr-4">
                              <div className="flex items-center gap-3 min-w-0">
                                <AvatarBadge name={student.name} bg={student.avatarBg} size="sm" />
                                <div className="min-w-0">
                                  <p className="font-semibold text-zinc-900 break-words">{student.name}</p>
                                  <p className="text-xs tabular-nums text-zinc-500">NIM {student.identifier}</p>
                                </div>
                              </div>
                            </td>
                            <td className="block lg:table-cell lg:py-4 lg:px-4">
                              <SubmissionStatusBadge status={status} />
                            </td>
                            <td className="block lg:table-cell lg:py-4 lg:px-4 text-zinc-600 font-medium tabular-nums">
                              <span className="block lg:hidden text-xs text-zinc-500 mb-1">Waktu pengumpulan</span>
                              {submission ? formatDateTimeID(submission.submittedAt) : '—'}
                            </td>
                            <td className="block lg:table-cell lg:py-4 lg:pl-4 lg:max-w-xs break-words">
                              {submission ? (
                                <div className="flex flex-col gap-1">
                                  <p className="text-zinc-700">
                                    {submission.note || <span className="text-zinc-500">Tanpa catatan</span>}
                                  </p>
                                  {submission.attachments.length > 0 && (
                                    <div className="flex flex-wrap gap-1.5 mt-0.5">
                                      {submission.attachments.map((att) => (
                                        att.kind === 'link' && att.url && /^https?:\/\//i.test(att.url) ? (
                                          <a key={att.id} href={att.url} target="_blank" rel="noopener noreferrer"
                                            aria-label={`Buka lampiran ${att.name} (tab baru)`}
                                            className="motion-press-subtle group min-h-11 inline-flex max-w-full items-center gap-2 px-3 py-2 rounded-xl bg-zinc-100 text-sm font-semibold text-zinc-800 hover:bg-zinc-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
                                            <Link2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                                            <span className="min-w-0 break-words">{att.name}</span>
                                            <ExternalLink className="w-3.5 h-3.5 shrink-0 motion-arrow-glide" aria-hidden="true" />
                                          </a>
                                        ) : att.kind === 'file' ? (
                                          <button
                                            key={att.id}
                                            type="button"
                                            onClick={() => void handleDownloadFile(att)}
                                            aria-label={`Unduh berkas ${att.name}`}
                                            className="motion-press-subtle min-h-11 inline-flex max-w-full items-center gap-2 px-3 py-2 rounded-xl bg-zinc-100 text-sm font-semibold text-zinc-800 hover:bg-brand hover:text-white cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                                          >
                                            <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                                            <span className="min-w-0 break-words text-left">
                                              {att.name}
                                              <span className="block text-xs font-normal opacity-75">
                                                {formatFileSize(att.sizeBytes)}
                                              </span>
                                            </span>
                                            <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                          </button>
                                        ) : (
                                          <span key={att.id} className="inline-flex max-w-full items-start gap-2 px-3 py-2 rounded-xl bg-zinc-100 text-sm text-zinc-700">
                                            <FileText className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                                            <span className="min-w-0 break-words">{att.name}<span className="block text-xs text-zinc-600 mt-1">Tautan tidak tersedia</span></span>
                                          </span>
                                        )
                                      ))}
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <span className="text-zinc-500">Belum ada catatan atau lampiran</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                </div>
              </section>
            </>
          )}
        </div>
      )}
    </AppShell>
  );
}
