import { TaskContextLink as Link } from '../../shared/components/TaskContextLink';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Bell, BellOff, BellRing, CheckCheck, ChevronRight } from 'lucide-react';
import { useAkademikaStore } from '../../store/useAkademikaStore';
import { AppShell } from '../../shared/components/AppShell';
import { EmptyState } from '../../shared/components/EmptyState';
import { formatDateTimeID } from '../../shared/utils/date';
import { useSlidingClipIndicator } from '../../shared/hooks/useSlidingClipIndicator';

type BrowserPerm = NotificationPermission | 'unsupported';
type NotifFilter = 'semua' | 'belum_dibaca';

function getBrowserPermission(): BrowserPerm {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return window.Notification.permission;
}

export function NotificationsPage() {
  const currentUser = useAkademikaStore((s) =>
    s.users.find((u) => u.id === s.currentUserId) ?? null,
  );
  const notifications = useAkademikaStore((s) => s.notifications);
  const getUserNotificationPrefs = useAkademikaStore((s) => s.getUserNotificationPrefs);
  const updateNotificationPrefs = useAkademikaStore((s) => s.updateNotificationPrefs);
  const markNotificationRead = useAkademikaStore((s) => s.markNotificationRead);
  const markAllNotificationsRead = useAkademikaStore((s) => s.markAllNotificationsRead);
  const pushToast = useAkademikaStore((s) => s.pushToast);

  const [browserPerm, setBrowserPerm] = useState<BrowserPerm>(() => getBrowserPermission());
  const [searchParams, setSearchParams] = useSearchParams();
  const filter: NotifFilter = searchParams.get('filter') === 'belum_dibaca' ? 'belum_dibaca' : 'semua';
  const setFilter = (next: NotifFilter) => setSearchParams(next === 'semua' ? {} : { filter: next }, { replace: true });

  const myLogs = notifications.filter((n) => n.userId === currentUser?.id);
  const unreadCount = myLogs.filter((n) => !n.read).length;

  const filterClip = useSlidingClipIndicator<HTMLDivElement>({
    activeKey: `${filter}-${myLogs.length}-${unreadCount}`,
    radius: '9999px',
  });

  if (!currentUser) return null;

  const prefs = getUserNotificationPrefs(currentUser.id);
  const visibleLogs = filter === 'belum_dibaca' ? myLogs.filter((n) => !n.read) : myLogs;

  const isBrowserActive = prefs.enabled && !prefs.mutedByUser && browserPerm === 'granted';

  const handleEnableBrowserNotification = async () => {
    updateNotificationPrefs({ enabled: true, mutedByUser: false });
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setBrowserPerm('unsupported');
      pushToast({
        title: 'Pengingat aplikasi diaktifkan',
        description: 'Browser ini tidak mendukung notifikasi desktop; pengingat tetap tampil di aplikasi.',
        variant: 'info',
      });
      return;
    }

    try {
      const result = await window.Notification.requestPermission();
      setBrowserPerm(result);
      if (result === 'granted') {
        pushToast({
          title: 'Notifikasi browser aktif',
          description: 'Anda akan menerima pengingat menjelang tenggat tugas.',
          variant: 'success',
        });
      } else {
        pushToast({
          title: 'Izin notifikasi ditolak',
          description: 'Pengingat tetap akan tampil di dalam aplikasi.',
          variant: 'warning',
        });
      }
    } catch {
      pushToast({
        title: 'Tidak dapat mengaktifkan notifikasi browser',
        description: 'Pengingat tetap tersedia di dalam aplikasi.',
        variant: 'warning',
      });
    }
  };

  const handleDisableNotifications = () => {
    updateNotificationPrefs({ enabled: false, mutedByUser: true });
    pushToast({
      title: 'Notifikasi browser dinonaktifkan',
      description: 'Anda dapat mengaktifkannya kembali kapan saja.',
      variant: 'info',
    });
  };

  return (
    <AppShell>
      {/* Bar Ringkas Pengingat Browser */}
      <section className="lg-panel rounded-[28px] p-4 sm:p-5 md:px-6 mb-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <span className="w-10 h-10 rounded-full bg-zinc-100 text-zinc-800 flex items-center justify-center shrink-0">
            <Bell className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-zinc-900">Notifikasi browser</h2>
            <p className="text-sm text-zinc-500 mt-0.5">
              {isBrowserActive
                ? 'Aktif — pengingat tugas muncul otomatis menjelang tenggat'
                : browserPerm === 'denied'
                  ? 'Izin notifikasi diblokir di pengaturan browser Anda'
                  : 'Aktifkan agar Anda langsung mendapat pengingat saat tenggat mendekat'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isBrowserActive ? (
            <>
              <span className="px-3 py-1.5 rounded-full bg-emerald-100/80 text-emerald-800 text-xs font-semibold">
                Aktif
              </span>
              <button
                type="button"
                onClick={handleDisableNotifications}
                className="motion-press min-h-11 px-4 py-2.5 rounded-full bg-zinc-100 text-zinc-700 text-sm font-semibold hover:bg-zinc-200 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <BellOff className="w-4 h-4" />
                <span>Nonaktifkan</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleEnableBrowserNotification}
              className="motion-press min-h-11 px-4 py-2.5 rounded-full bg-brand text-white text-sm font-semibold hover:bg-[#164694] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <BellRing className="w-4 h-4" />
              <span>Aktifkan notifikasi</span>
            </button>
          )}
        </div>
      </section>

      {/* Daftar Notifikasi */}
      <section className="lg-panel rounded-[28px] p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-zinc-100">
          <div
            ref={filterClip.containerRef}
            className="relative flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Filter notifikasi"
            onKeyDown={(event) => {
              if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
              const buttons = Array.from(event.currentTarget.querySelectorAll('button'));
              const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
              if (index < 0) return;
              event.preventDefault();
              const next = buttons[(index + (event.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length];
              next.focus(); next.click();
            }}
          >
            {(
              [
                { id: 'semua', label: 'Semua', count: myLogs.length },
                { id: 'belum_dibaca', label: 'Belum dibaca', count: unreadCount },
              ] as const
            ).map((tab) => {
              const isActive = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-pill-active={isActive ? 'true' : undefined}
                  onClick={() => setFilter(tab.id)}
                  aria-pressed={isActive}
                  className="motion-press min-h-11 px-4 py-2 rounded-full text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
                >
                  <span>{tab.label}</span>
                  <span className="px-1.5 py-0.5 rounded-full text-xs font-semibold tabular-nums bg-white text-zinc-600">
                    {tab.count}
                  </span>
                </button>
              );
            })}
            <div
              ref={filterClip.indicatorRef}
              aria-hidden="true"
              className="motion-clip-indicator flex flex-wrap items-center gap-2"
            >
              {(
                [
                  { id: 'semua', label: 'Semua', count: myLogs.length },
                  { id: 'belum_dibaca', label: 'Belum dibaca', count: unreadCount },
                ] as const
              ).map((tab) => (
                <span
                  key={tab.id}
                  className="min-h-11 px-4 py-2 rounded-full text-sm font-semibold inline-flex items-center gap-1.5 bg-brand text-white"
                >
                  <span>{tab.label}</span>
                  <span className="px-1.5 py-0.5 rounded-full text-xs font-semibold tabular-nums bg-white/20 text-white">
                    {tab.count}
                  </span>
                </span>
              ))}
            </div>
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="motion-press-subtle min-h-11 py-2 -my-1 sm:min-h-0 sm:py-0 sm:my-0 text-sm font-semibold text-zinc-700 hover:text-zinc-950 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCheck className="w-4 h-4" />
              <span>Tandai semua dibaca</span>
            </button>
          )}
        </div>

        <div key={filter} className="motion-panel-enter">
        {visibleLogs.length === 0 ? (
          <EmptyState
            title={
              filter === 'belum_dibaca'
                ? 'Semua notifikasi sudah dibaca'
                : 'Belum ada notifikasi'
            }
            description={
              filter === 'belum_dibaca'
                ? 'Tidak ada pesan baru yang belum Anda baca saat ini.'
                : 'Pengingat tugas dan pembaruan kelas akan tampil di sini.'
            }
            action={
              filter === 'belum_dibaca' ? (
                <button
                  type="button"
                  onClick={() => setFilter('semua')}
                  className="motion-press px-5 py-2.5 rounded-full bg-brand text-white text-sm font-semibold cursor-pointer"
                >
                  Lihat Semua Notifikasi
                </button>
              ) : undefined
            }
          />
        ) : (
          <div className="flex flex-col divide-y divide-zinc-100">
            {visibleLogs.map((log) => (
              <div
                key={log.id}
                onClick={() => markNotificationRead(log.id)}
                className="py-4 first:pt-0 last:pb-0 hover:bg-zinc-50/70 rounded-xl px-2 -mx-2 transition-colors duration-150 cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2 h-2 rounded-full bg-brand shrink-0 transition-[opacity,transform] duration-200 ease-[var(--ease-out)] ${
                        log.read ? 'opacity-0 scale-50' : 'opacity-100 scale-100'
                      }`}
                      aria-label={log.read ? undefined : 'Belum dibaca'}
                      aria-hidden={log.read ? 'true' : undefined}
                    />
                    <p
                      className={`text-sm transition-colors duration-160 ${
                        log.read ? 'font-medium text-zinc-700' : 'font-semibold text-zinc-900'
                      }`}
                    >
                      {log.title}
                    </p>
                  </div>
                  <p className="text-sm text-zinc-500 mt-1 leading-relaxed">{log.message}</p>
                </div>

                <div className="flex flex-wrap sm:flex-col items-center sm:items-end justify-between gap-1.5 shrink-0">
                  <span className="text-xs tabular-nums text-zinc-500">
                    {formatDateTimeID(log.createdAt)}
                  </span>
                  {log.assignmentId && (
                    <Link
                      to={`/mahasiswa/tugas/${log.assignmentId}`}
                      onClick={(e) => e.stopPropagation()}
                      className="motion-press-subtle group min-h-11 py-2 -my-2 sm:min-h-0 sm:py-0 sm:my-0 inline-flex items-center gap-1 text-sm font-medium text-zinc-800 hover:text-brand"
                    >
                      <span>Buka tugas</span>
                      <ChevronRight className="w-4 h-4 text-zinc-400 group-hover:text-brand motion-arrow-glide" aria-hidden="true" />
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
        </div>
      </section>
    </AppShell>
  );
}
