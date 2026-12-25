import { useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, Check, Copy, MapPin, Users } from 'lucide-react';
import type { Course, User } from '../../shared/types/models';
import { COURSE_THEMES } from '../../shared/utils/courseTheme';
import { AvatarBadge } from '../../shared/components/AvatarBadge';
import { useAkademikaStore } from '../../store/useAkademikaStore';
import { getStaggerDelayMs } from '../../shared/hooks/useInViewReveal';

interface CourseCardProps {
  course: Course;
  students: User[];
  lecturer?: User;
  progressPercent: number | null;
  progressLabel: string;
  footerBadge: string;
  showJoinCode?: boolean;
  staggerIndex?: number;
}

export function CourseCard({
  course,
  students,
  lecturer,
  progressPercent,
  progressLabel,
  footerBadge,
  showJoinCode = false,
  staggerIndex,
}: CourseCardProps) {
  const pushToast = useAkademikaStore((s) => s.pushToast);
  const [copied, setCopied] = useState(false);
  const theme = COURSE_THEMES[course.theme];
  const clamped = progressPercent === null ? null : Math.max(0, Math.min(100, Math.round(progressPercent)));

  const handleCopyCode = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(course.joinCode);
    } catch {
      pushToast({ title: 'Kode belum tersalin', description: `Salin kode ${course.joinCode} secara manual.`, variant: 'error' });
      return;
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
    pushToast({
      title: `Kode kelas ${course.joinCode} disalin`,
      description: `Bagikan kepada mahasiswa untuk bergabung ke ${course.name}.`,
      variant: 'info',
    });
  };

  const staggerStyle =
    typeof staggerIndex === 'number'
      ? ({ '--stagger-delay': getStaggerDelayMs(staggerIndex) } as CSSProperties)
      : undefined;

  return (
    <Link
      to={`/kelas/${course.id}`}
      style={staggerStyle}
      className={`motion-card-lift block rounded-3xl group ${
        typeof staggerIndex === 'number' ? 'motion-stagger-item' : ''
      }`}
    >
      <div className={`motion-card-surface ${theme.cardBg} h-full rounded-3xl p-4 flex flex-col justify-between`}>
        <div>
          {/* Class metadata and join-code action */}
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <span className="text-xs font-semibold tabular-nums text-zinc-800">
              {course.code} · {course.classGroup}
            </span>

            {showJoinCode ? (
              <button
                type="button"
                onClick={handleCopyCode}
                title="Salin kode kelas"
                className="motion-press min-h-10 sm:min-h-7 px-3 py-1.5 sm:px-2.5 sm:py-1 rounded-full bg-white/85 hover:bg-brand hover:text-white text-xs font-semibold tabular-nums text-zinc-800 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>{course.joinCode}</span>
                {copied ? (
                  <Check key="ok" className="w-3.5 h-3.5 motion-pop-in" />
                ) : (
                  <Copy key="cp" className="w-3.5 h-3.5" />
                )}
              </button>
            ) : (
              <span className="text-xs font-semibold tabular-nums text-zinc-800">
                {course.sks} SKS
              </span>
            )}
          </div>

          {/* Title & Metadata */}
          <h4 className="text-lg font-semibold text-zinc-900 leading-snug group-hover:underline">
            {course.name}
          </h4>
          {lecturer && (
            <p className="text-sm text-zinc-700 font-medium mt-0.5 truncate">{lecturer.name}</p>
          )}

          <div className="flex flex-col gap-1 mt-2.5 text-sm text-zinc-800">
            <span className="inline-flex items-center gap-1.5 truncate">
              <CalendarClock className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{course.schedule}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 truncate">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{course.room}</span>
            </span>
          </div>

          {/* Progress Bar */}
          <div className="mt-4 mb-4">
            <div className="flex items-center justify-between text-sm mb-1.5">
              <span className="text-zinc-800 font-medium">{progressLabel}</span>
              <div className="flex items-center gap-1">
                {clamped !== null && (
                  <span className="font-semibold tabular-nums text-zinc-900">{clamped}%</span>
                )}
              </div>
            </div>
            {clamped !== null && (
              <div className="w-full h-1.5 bg-white/75 rounded-full overflow-hidden">
                <div
                  className={`h-full ${theme.barFill} rounded-full w-full motion-progress-fill`}
                  style={{ transform: `scaleX(${(clamped ?? 0) / 100})` }}
                />
              </div>
            )}
          </div>
        </div>

        {/* Bottom Row: Avatars & Footer Badge */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {students.length > 0 && (
              <div className="flex items-center -space-x-2">
                {students.slice(0, 3).map((st) => (
                  <AvatarBadge
                    key={st.id}
                    name={st.name}
                    bg={st.avatarBg}
                    size="xs"
                    className={`border-2 ${theme.avatarRing}`}
                  />
                ))}
              </div>
            )}
            <span className="text-zinc-800 text-xs font-semibold tabular-nums inline-flex items-center gap-1">
              <Users className="w-3.5 h-3.5" aria-hidden="true" />
              {students.length} mahasiswa
            </span>
          </div>
          <span className={footerBadge === 'Diarsipkan' ? 'rounded-md bg-zinc-100 px-2 py-1 text-xs font-semibold text-zinc-800' : 'text-xs font-semibold tabular-nums text-zinc-800'}>
            {footerBadge}
          </span>
        </div>
      </div>
    </Link>
  );
}
