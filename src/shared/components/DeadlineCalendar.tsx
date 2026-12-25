import { TaskContextLink as Link } from './TaskContextLink';
import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronRight } from 'lucide-react';
import type { Assignment, Course, UrgencyLevel } from '../types/models';
import { calculateUrgency, formatTimeID } from '../utils/date';

export interface CalendarAssignmentItem {
  assignment: Assignment;
  course?: Course;
  isCompleted: boolean;
  linkTo: string;
}

interface DeadlineCalendarProps {
  items: CalendarAssignmentItem[];
  title?: string;
}

type DayMarker = UrgencyLevel | 'selesai';

const MONTH_NAMES_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const DAY_HEADERS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

function dateKey(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function DeadlineCalendar({ items, title = 'Kalender Tenggat' }: DeadlineCalendarProps) {
  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [monthDir, setMonthDir] = useState<'next' | 'prev' | null>(null);
  const [selectedKey, setSelectedKey] = useState<string>(
    dateKey(today.getFullYear(), today.getMonth(), today.getDate()),
  );

  const itemsByDay = useMemo(() => {
    const map = new Map<string, CalendarAssignmentItem[]>();
    for (const item of items) {
      if (!item.assignment.deadline) continue;
      const d = new Date(item.assignment.deadline);
      const key = dateKey(d.getFullYear(), d.getMonth(), d.getDate());
      const list = map.get(key) ?? [];
      list.push(item);
      map.set(key, list);
    }
    return map;
  }, [items]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate();
    // Monday-based offset: Mon=0..Sun=6
    const startOffset = (firstDay.getDay() + 6) % 7;

    const cells: Array<{ day: number | null; key: string }> = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push({ day: null, key: `pad-${i}` });
    }
    for (let day = 1; day <= totalDays; day++) {
      cells.push({ day, key: dateKey(viewYear, viewMonth, day) });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const goPrevMonth = () => {
    setMonthDir('prev');
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    setMonthDir('next');
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const todayKey = dateKey(today.getFullYear(), today.getMonth(), today.getDate());
  const selectedItems = itemsByDay.get(selectedKey) ?? [];

  const getDayMarker = (key: string): DayMarker | null => {
    const dayItems = itemsByDay.get(key);
    if (!dayItems || dayItems.length === 0) return null;
    if (dayItems.every((item) => item.isCompleted)) return 'selesai';
    let worst: UrgencyLevel = 'hijau';
    for (const item of dayItems) {
      if (item.isCompleted || !item.assignment.deadline) continue;
      const urg = calculateUrgency(item.assignment.deadline, false);
      if (urg.level === 'merah') return 'merah';
      if (urg.level === 'kuning') worst = 'kuning';
    }
    return worst;
  };

  const getCellStyle = (key: string, isSelected: boolean, marker: DayMarker | null): string => {
    if (isSelected) {
      return 'bg-brand text-white font-semibold';
    }
    if (marker === 'merah') return 'bg-rose-100/90 text-rose-800 font-semibold hover:bg-rose-200/80';
    if (marker === 'kuning') return 'bg-amber-100/90 text-amber-900 font-semibold hover:bg-amber-200/80';
    if (marker === 'hijau') return 'bg-emerald-100/90 text-emerald-800 font-semibold hover:bg-emerald-200/80';
    if (marker === 'selesai') return 'bg-zinc-100 text-zinc-600 font-medium hover:bg-zinc-200';
    if (key === todayKey) return 'bg-zinc-200/80 text-zinc-900 font-semibold hover:bg-zinc-200';
    return 'bg-transparent text-zinc-700 font-medium hover:bg-zinc-100';
  };

  const getDotColor = (marker: DayMarker, isSelected: boolean): string => {
    if (marker === 'merah') return isSelected ? 'bg-rose-400' : 'bg-rose-500';
    if (marker === 'kuning') return isSelected ? 'bg-amber-300' : 'bg-amber-500';
    if (marker === 'selesai') return isSelected ? 'bg-zinc-300' : 'bg-zinc-400';
    return isSelected ? 'bg-emerald-400' : 'bg-emerald-500';
  };

  const selectedDateLabel = (() => {
    const [y, m, d] = selectedKey.split('-').map(Number);
    return `${d} ${MONTH_NAMES_ID[(m ?? 1) - 1]} ${y}`;
  })();

  return (
    <section aria-label={title} className="lg-panel rounded-[28px] p-4 sm:p-6 flex flex-col">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <h3 className="text-base font-semibold text-zinc-900">{title}</h3>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-zinc-500 min-w-0">
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-rose-500" /> Mendesak
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-amber-500" /> Mendekat
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500" /> Aman
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-zinc-400" /> Selesai
            </span>
          </div>
        </div>

        {/* Month Switcher */}
        <div className="flex items-center justify-between mb-4">
          <button
            type="button"
            onClick={goPrevMonth}
            className="motion-press w-11 h-11 md:w-8 md:h-8 rounded-full bg-zinc-100 flex items-center justify-center text-zinc-700 hover:bg-zinc-200 cursor-pointer"
            aria-label="Bulan sebelumnya"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <span
            key={`label-${viewYear}-${viewMonth}`}
            className={`text-sm font-semibold tabular-nums text-zinc-900 ${
              monthDir === 'next' ? 'motion-slide-next' : monthDir === 'prev' ? 'motion-slide-prev' : ''
            }`}
          >
            {MONTH_NAMES_ID[viewMonth]} {viewYear}
          </span>
          <button
            type="button"
            onClick={goNextMonth}
            className="motion-press w-11 h-11 md:w-8 md:h-8 rounded-full bg-zinc-100 flex items-center justify-center text-zinc-700 hover:bg-zinc-200 cursor-pointer"
            aria-label="Bulan berikutnya"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Day headers */}
        <div className="grid grid-cols-7 gap-y-1 mb-2">
          {DAY_HEADERS.map((d) => (
            <div key={d} className="text-center text-xs font-medium text-zinc-500">
              {d}
            </div>
          ))}
        </div>

        {/* Calendar Grid (direction-aware month swap) */}
        <div
          key={`grid-${viewYear}-${viewMonth}`}
          className={`grid grid-cols-7 gap-y-1.5 ${
            monthDir === 'next' ? 'motion-slide-next' : monthDir === 'prev' ? 'motion-slide-prev' : ''
          }`}
        >
          {calendarCells.map((cell) => {
            if (cell.day === null) {
              return <div key={cell.key} className="h-9" />;
            }
            const isSelected = selectedKey === cell.key;
            const count = itemsByDay.get(cell.key)?.length ?? 0;
            const marker = getDayMarker(cell.key);
            return (
              <div key={cell.key} className="flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => setSelectedKey(cell.key)}
                  className={`motion-press relative w-full max-w-[38px] aspect-square sm:w-9 sm:h-9 rounded-full flex flex-col items-center justify-center text-sm tabular-nums cursor-pointer ${getCellStyle(
                    cell.key,
                    isSelected,
                    marker,
                  )}`}
                  title={count > 0 ? `${count} tenggat tugas` : undefined}
                >
                  <span className={marker ? '-mt-0.5 leading-none' : 'leading-none'}>
                    {cell.day}
                  </span>
                  {marker && (
                    <span className="flex items-center gap-0.5 mt-1" aria-hidden="true">
                      <span className={`w-1 h-1 rounded-full ${getDotColor(marker, isSelected)}`} />
                      {count > 1 && (
                        <span className={`w-1 h-1 rounded-full ${getDotColor(marker, isSelected)}`} />
                      )}
                    </span>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Day Agenda */}
      <div className="mt-5 pt-5 border-t border-zinc-100">
        <p className="text-sm font-medium tabular-nums text-zinc-500 mb-2">
          Jadwal {selectedDateLabel}
        </p>
        <div key={selectedKey} className="motion-panel-enter">
          {selectedItems.length === 0 ? (
            <p className="text-sm text-zinc-700">Tidak ada tenggat tugas pada tanggal ini</p>
          ) : (
            <div className="flex flex-col divide-y divide-zinc-100">
              {selectedItems.map((item) => (
                <Link
                  key={item.assignment.id}
                  to={item.linkTo}
                  className="motion-press-subtle flex items-center justify-between gap-2 py-2.5 hover:opacity-85 group"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-zinc-900 truncate group-hover:underline">
                      {item.assignment.title}
                    </p>
                    <p className="text-sm text-zinc-500 tabular-nums truncate">
                      {item.course?.name ?? 'Kelas'}
                      {item.assignment.deadline ? ` · ${formatTimeID(item.assignment.deadline)} WIB` : ''}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-zinc-400 shrink-0 motion-arrow-glide" />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
