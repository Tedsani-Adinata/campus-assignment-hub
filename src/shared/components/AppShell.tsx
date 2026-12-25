import { returnViewKey } from './TaskContextLink';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  Bell,
  BookOpen,
  ClipboardPlus,
  FolderPlus,
  HelpCircle,
  Home,
  LogOut,
  User as UserIcon,
  Users,
} from 'lucide-react';
import { useAkademikaStore } from '../../store/useAkademikaStore';
import { AvatarBadge } from './AvatarBadge';
import { BrandEmblem } from './BrandMark';
import { UsageGuideModal } from './UsageGuide';
import { dismissGuide, hasDismissedGuide } from '../utils/usageGuide';
import { useSlidingClipIndicator } from '../hooks/useSlidingClipIndicator';
import { useLiquidGlass } from '../hooks/useLiquidGlass';

interface AppShellProps {
  title?: string;
  subtitle?: string;
  backTo?: string;
  backLabel?: string;
  topBarActions?: ReactNode;
  headerActions?: ReactNode;
  children: ReactNode;
}

interface NavItem {
  to: string;
  label: string;
  mobileLabel?: string;
  icon: typeof Home;
}

const ADMIN_NAV: NavItem[] = [
  { to: '/admin/beranda', label: 'Beranda', icon: Home },
  { to: '/admin/pengguna', label: 'Pengguna', icon: Users },
  { to: '/admin/kelas', label: 'Kelas', icon: BookOpen },
  { to: '/admin/monitoring', label: 'Monitoring', mobileLabel: 'Pantau', icon: BarChart3 },
];

const DOSEN_NAV: NavItem[] = [
  { to: '/dosen/beranda', label: 'Beranda', icon: Home },
  { to: '/dosen/buat-kelas', label: 'Buat Kelas', icon: FolderPlus },
  { to: '/dosen/buat-tugas', label: 'Buat Tugas', icon: ClipboardPlus },
  { to: '/dosen/monitoring', label: 'Monitoring', mobileLabel: 'Pantau', icon: BarChart3 },
];

const MAHASISWA_NAV: NavItem[] = [
  { to: '/mahasiswa/beranda', label: 'Beranda', icon: Home },
  { to: '/mahasiswa/kelas', label: 'Kelas Saya', icon: BookOpen },
  { to: '/mahasiswa/notifikasi', label: 'Notifikasi', icon: Bell },
];

export function AppShell({
  title,
  subtitle,
  backTo,
  backLabel = 'Kembali',
  topBarActions,
  headerActions,
  children,
}: AppShellProps) {
  const navigate = useNavigate();
  const location = useLocation();
  useLayoutEffect(() => {
    const key = returnViewKey(location.pathname + location.search);
    try {
      const saved = sessionStorage.getItem(key);
      if (!saved) return;
      const view = JSON.parse(saved) as { scrollY: number; href: string };
      const frame = requestAnimationFrame(() => {
        const link = Array.from(document.querySelectorAll<HTMLAnchorElement>('main a')).find((item) => item.getAttribute('href') === view.href);
        link?.focus({ preventScroll: true });
        window.scrollTo(0, view.scrollY);
        sessionStorage.removeItem(key);
      });
      return () => cancelAnimationFrame(frame);
    } catch { /* Ignore unavailable or invalid saved view state. */ }
  }, [location.pathname, location.search]);
  const currentUser = useAkademikaStore((s) =>
    s.users.find((u) => u.id === s.currentUserId) ?? null,
  );
  const logout = useAkademikaStore((s) => s.logout);
  const courses = useAkademikaStore((s) => s.courses);
  const assignments = useAkademikaStore((s) => s.assignments);

  const isAdmin = currentUser?.role === 'admin';
  const isDosen = currentUser?.role === 'dosen';
  const hasFiveMobileItems = isAdmin || isDosen;
  const navItems = isAdmin ? ADMIN_NAV : isDosen ? DOSEN_NAV : MAHASISWA_NAV;
  const path = location.pathname;
  const courseId = path.startsWith('/kelas/') ? path.split('/')[2] : null;
  const taskId =
    path.startsWith('/mahasiswa/tugas/') ||
    path.startsWith('/dosen/edit-tugas/') ||
    path.startsWith('/admin/edit-tugas/')
      ? path.split('/')[3]
      : null;
  const task = assignments.find((item) => item.id === taskId);
  const namedCourse = courses.find((item) => item.id === (courseId ?? task?.courseId));
  const isMonitoringTask = Boolean(task && task.kind !== 'materi');
  const navParent = isAdmin
    ? path.startsWith('/admin/edit-tugas/')
      ? isMonitoringTask
        ? '/admin/monitoring'
        : '/admin/kelas'
      : path.startsWith('/admin/buat-tugas') || path.startsWith('/kelas/')
        ? '/admin/kelas'
        : null
    : isDosen
      ? path.startsWith('/dosen/edit-tugas/')
        ? isMonitoringTask
          ? '/dosen/monitoring'
          : '/dosen/beranda'
        : path.startsWith('/kelas/')
          ? '/dosen/beranda'
          : null
      : path.startsWith('/kelas/') || path.startsWith('/mahasiswa/tugas/')
        ? '/mahasiswa/kelas'
        : null;

  const activeDesktopNav =
    navItems.find((item) => path === item.to || navParent === item.to)?.to ?? null;
  const activeMobileNav = path === '/profil' ? '/profil' : activeDesktopNav;

  const desktopNavClip = useSlidingClipIndicator<HTMLElement>({
    activeKey: activeDesktopNav,
    radius: '9999px',
    persistKey: currentUser ? `desktop-nav-${currentUser.role}` : undefined,
  });

  const mobileNavClip = useSlidingClipIndicator<HTMLElement>({
    activeKey: activeMobileNav,
    radius: '16px',
    persistKey: currentUser ? `mobile-nav-${currentUser.role}` : undefined,
  });

  const brandGlassRef = useLiquidGlass<HTMLAnchorElement>({
    refract: false,
    sheen: true,
  });

  const desktopNavGlassRef = useLiquidGlass<HTMLElement>({
    refract: true,
    sheen: true,
    bezel: 14,
    strength: 12,
    blur: 6,
    saturation: 185,
    chroma: 0.8,
  });

  const profileGlassRef = useLiquidGlass<HTMLAnchorElement>({
    refract: false,
    sheen: true,
  });

  const guideButtonRef = useRef<HTMLButtonElement | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);

  const guideUserId = currentUser?.id ?? null;
  const guideHomePath =
    currentUser?.role === 'admin'
      ? '/admin/beranda'
      : currentUser?.role === 'dosen'
        ? '/dosen/beranda'
        : '/mahasiswa/beranda';
  const isHomeRoute = Boolean(guideUserId && path === guideHomePath);

  useEffect(() => {
    if (isHomeRoute && guideUserId && !hasDismissedGuide(guideUserId)) {
      setGuideOpen(true);
    } else {
      setGuideOpen(false);
    }
  }, [isHomeRoute, guideUserId]);

  const guideGlassRef = useLiquidGlass<HTMLButtonElement>({
    refract: false,
    sheen: true,
    disabled: !isHomeRoute,
  });

  const logoutGlassRef = useLiquidGlass<HTMLButtonElement>({
    refract: false,
    sheen: true,
  });

  const mobileDockGlassRef = useLiquidGlass<HTMLElement>({
    refract: true,
    sheen: true,
    bezel: 16,
    strength: 14,
    blur: 8,
    saturation: 185,
    chroma: 0.8,
  });

  const mergeRef =
    <T extends HTMLElement>(
      a: { current: T | null },
      b: { current: T | null },
    ) =>
    (node: T | null) => {
      a.current = node;
      b.current = node;
    };

  if (!currentUser) return null;
  const homePath = isAdmin ? '/admin/beranda' : isDosen ? '/dosen/beranda' : '/mahasiswa/beranda';
  const roleLabel = isAdmin ? 'Admin' : isDosen ? 'Dosen' : 'Mahasiswa';
  const isProfileActive = path === '/profil';
  const breadcrumbs = namedCourse
    ? [
        {
          label: isAdmin
            ? isMonitoringTask
              ? 'Monitoring'
              : 'Kelas'
            : isDosen
              ? isMonitoringTask
                ? 'Monitoring'
                : 'Beranda'
              : 'Kelas Saya',
          to: isAdmin
            ? isMonitoringTask
              ? `/admin/monitoring?kelasId=${namedCourse.id}&tugasId=${task!.id}`
              : '/admin/kelas'
            : isDosen
              ? isMonitoringTask
                ? `/dosen/monitoring?kelasId=${namedCourse.id}&tugasId=${task!.id}`
                : '/dosen/beranda'
              : '/mahasiswa/kelas',
        },
        ...(task
          ? [{ label: namedCourse.name, to: `/kelas/${namedCourse.id}` }, { label: task.title }]
          : [{ label: namedCourse.name }]),
      ]
    : null;
  const hasSubHeader = Boolean(title || subtitle || backTo || headerActions);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-dvh p-4 md:p-6 lg:p-8 pb-[calc(7rem+env(safe-area-inset-bottom))] md:pb-6 lg:pb-8 flex justify-center items-start">
      <div className="w-full min-w-0">
        {/* Top Navigation Bar (sticky single-row Liquid Glass chrome on desktop) */}
        <header className="lg:sticky lg:top-4 lg:z-30 flex flex-wrap lg:flex-nowrap items-center justify-between xl:grid xl:grid-cols-[1fr_auto_1fr] gap-3 sm:gap-4 mb-6">
          {/* Unified Brand Pill */}
          <div className="order-1 lg:order-none flex items-center min-w-0 shrink-0">
            <Link
              ref={brandGlassRef}
              to={homePath}
              className="lg-chrome lg-sheen lg-press h-11 pl-1.5 pr-3.5 rounded-full inline-flex items-center gap-2.5 text-zinc-950 shrink-0"
            >
              <BrandEmblem className="w-8 h-8 relative z-[1]" />
              <span className="font-brand text-[15px] font-bold tracking-[-0.01em] leading-none relative z-[1]">
                Akademika
              </span>
              <span
                aria-hidden="true"
                className="hidden sm:block h-4 w-px bg-zinc-950/15 relative z-[1]"
              />
              <span className="hidden sm:inline text-xs font-medium text-zinc-700 leading-none relative z-[1]">
                {roleLabel}
              </span>
            </Link>
          </div>

          {/* Center Nav Pills inside a single unified 44px Liquid Glass bar (no glass on glass) */}
          <nav
            ref={mergeRef(desktopNavClip.containerRef, desktopNavGlassRef)}
            className="lg-chrome lg-sheen order-4 w-full hidden md:flex items-center gap-1 flex-wrap lg:flex-nowrap justify-center min-h-11 p-1 rounded-full lg:order-none lg:w-auto lg:shrink-0 xl:justify-self-center"
            aria-label="Navigasi utama"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isItemActive = activeDesktopNav === item.to;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  data-pill-active={isItemActive ? 'true' : undefined}
                  className="motion-press relative z-[1] flex items-center gap-1.5 xl:gap-2 h-9 px-3.5 xl:px-4 rounded-full text-sm font-medium whitespace-nowrap bg-transparent text-zinc-800 hover:bg-zinc-950/[0.06] hover:text-zinc-950"
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
            <div
              ref={desktopNavClip.indicatorRef}
              aria-hidden="true"
              className="motion-clip-indicator z-[2] flex items-center gap-1 flex-wrap lg:flex-nowrap justify-center p-1"
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <span
                    key={item.to}
                    className="lg-pill-lens flex items-center gap-1.5 xl:gap-2 h-9 px-3.5 xl:px-4 rounded-full text-sm font-medium whitespace-nowrap bg-brand text-white"
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                );
              })}
            </div>
          </nav>

          {/* Right Utility Icons & Profile */}
          <div className="contents sm:flex sm:items-center sm:gap-2.5 sm:ml-auto sm:order-2 lg:order-none lg:ml-0 lg:shrink-0 xl:justify-self-end">
            {topBarActions && (
              <div className="order-3 w-full flex sm:contents">
                {topBarActions}
              </div>
            )}
            <div className="order-2 sm:order-none flex items-center gap-2 sm:gap-2.5 ml-auto sm:ml-0">
              {isHomeRoute && (
                <button
                  ref={guideGlassRef}
                  type="button"
                  onClick={() => setGuideOpen(true)}
                  aria-haspopup="dialog"
                  aria-label="Panduan penggunaan"
                  title="Panduan penggunaan"
                  className="lg-chrome lg-sheen lg-press-icon w-11 h-11 rounded-full flex items-center justify-center text-zinc-800 hover:text-brand cursor-pointer"
                >
                  <span ref={(node) => { guideButtonRef.current = node?.closest('button') ?? null; }} className="relative z-[1] flex items-center justify-center">
                    <HelpCircle className="w-[18px] h-[18px]" aria-hidden="true" />
                  </span>
                </button>
              )}
              <Link
                ref={profileGlassRef}
                to="/profil"
                aria-current={isProfileActive ? 'page' : undefined}
                data-glass-scheme={isProfileActive ? 'dark' : undefined}
                className={`lg-sheen lg-press h-11 min-w-11 justify-center flex items-center gap-2 p-1.5 sm:pr-3.5 lg:pr-1.5 xl:pr-3.5 rounded-full ${
                  isProfileActive
                    ? 'lg-chrome-active text-white'
                    : 'lg-chrome text-zinc-900'
                }`}
                title="Profil & Pengaturan"
              >
                <AvatarBadge
                  name={currentUser.name}
                  bg={currentUser.avatarBg}
                  size="sm"
                  className="relative z-[1]"
                />
                <span className="hidden sm:inline lg:hidden xl:inline text-xs font-semibold max-w-[130px] xl:max-w-[200px] truncate relative z-[1]">
                  {currentUser.name}
                </span>
              </Link>
              <button
                ref={logoutGlassRef}
                type="button"
                onClick={handleLogout}
                className="lg-chrome lg-sheen lg-press-icon w-11 h-11 rounded-full flex items-center justify-center text-zinc-700 hover:text-rose-700 cursor-pointer"
                title="Keluar"
                aria-label="Keluar"
              >
                <LogOut className="w-4 h-4 relative z-[1]" />
              </button>
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main tabIndex={-1} className="min-w-0">
          <div key={location.pathname} className="motion-page-enter">
            {breadcrumbs && (
              <nav aria-label="Jalur halaman" className="mb-3 flex flex-wrap items-center gap-2 text-sm text-zinc-600 min-w-0">
                {breadcrumbs.map((crumb, index) => <span key={index} className="min-w-0 inline-flex items-center gap-2">
                  {index > 0 && <span aria-hidden="true">/</span>}
                  {'to' in crumb ? <Link to={crumb.to!} className="break-words hover:underline underline-offset-4">{crumb.label}</Link> : <span aria-current="page" className="break-words font-semibold text-zinc-900">{crumb.label}</span>}
                </span>)}
              </nav>
            )}
            {/* Sub-Header Row */}
            {hasSubHeader && (
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6 min-h-[44px]">
                <div className="flex items-center gap-3 min-w-0">
                  {backTo && (
                    <button
                      type="button"
                      onClick={() => navigate(backTo)}
                      className="lg-chrome lg-press-icon w-11 h-11 rounded-full flex items-center justify-center text-zinc-800 shrink-0 cursor-pointer"
                      aria-label={backLabel}
                      title={backLabel}
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                  )}
                  {(title || subtitle) && (
                    <div className="min-w-0">
                      {title && (
                        <h1 className="text-xl font-semibold text-zinc-900 tracking-tight break-words">
                          {title}
                        </h1>
                      )}
                      {subtitle && <p className="text-sm text-zinc-600 mt-0.5">{subtitle}</p>}
                    </div>
                  )}
                </div>

                {headerActions && <div className="flex items-center gap-2 flex-wrap">{headerActions}</div>}
              </div>
            )}

            {guideOpen && (
              <UsageGuideModal
                role={currentUser.role}
                onClose={() => {
                  dismissGuide(currentUser.id);
                  setGuideOpen(false);
                  guideButtonRef.current?.focus({ preventScroll: true });
                }}
              />
            )}
            {children}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Pill Navigation with dark brand Liquid Glass & sliding lens pill */}
      <nav
        ref={mergeRef(mobileNavClip.containerRef, mobileDockGlassRef)}
        data-glass-scheme="dark"
        className={`lg-chrome-dark lg-sheen md:hidden fixed bottom-[calc(0.75rem+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1rem)] sm:w-[calc(100%-1.5rem)] max-w-[480px] p-1 sm:p-1.5 rounded-3xl grid gap-0.5 sm:gap-1 ${hasFiveMobileItems ? 'grid-cols-5' : 'grid-cols-4'}`}
        aria-label="Navigasi seluler"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isItemActive = activeMobileNav === item.to;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              data-pill-active={isItemActive ? 'true' : undefined}
              className="motion-press relative z-[1] min-w-0 min-h-14 flex flex-col items-center justify-center gap-1 px-0.5 sm:px-1 py-2 rounded-2xl text-[11px] sm:text-xs leading-tight text-center font-medium text-zinc-200 hover:text-white focus-visible:outline-white focus-visible:-outline-offset-2"
            >
              <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span className="leading-tight [overflow-wrap:normal]">{item.mobileLabel ?? item.label}</span>
            </NavLink>
          );
        })}
        <NavLink
          to="/profil"
          data-pill-active={activeMobileNav === '/profil' ? 'true' : undefined}
          className="motion-press relative z-[1] min-w-0 min-h-14 flex flex-col items-center justify-center gap-1 px-0.5 sm:px-1 py-2 rounded-2xl text-[11px] sm:text-xs leading-tight text-center font-medium text-zinc-200 hover:text-white focus-visible:outline-white focus-visible:-outline-offset-2"
          aria-label="Profil"
        >
          <UserIcon className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span className="leading-tight [overflow-wrap:normal]">Profil</span>
        </NavLink>

        {/* Synced clipped active pill overlay */}
        <div
          ref={mobileNavClip.indicatorRef}
          aria-hidden="true"
          className={`motion-clip-indicator z-[2] p-1 sm:p-1.5 grid gap-0.5 sm:gap-1 ${hasFiveMobileItems ? 'grid-cols-5' : 'grid-cols-4'}`}
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <span
                key={item.to}
                className="lg-pill-lens-light min-w-0 min-h-14 flex flex-col items-center justify-center gap-1 px-0.5 sm:px-1 py-2 rounded-2xl text-[11px] sm:text-xs leading-tight text-center font-medium bg-white text-zinc-950"
              >
                <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span className="leading-tight [overflow-wrap:normal]">{item.mobileLabel ?? item.label}</span>
              </span>
            );
          })}
          <span className="lg-pill-lens-light min-w-0 min-h-14 flex flex-col items-center justify-center gap-1 px-0.5 sm:px-1 py-2 rounded-2xl text-[11px] sm:text-xs leading-tight text-center font-medium bg-white text-zinc-950">
            <UserIcon className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span className="leading-tight [overflow-wrap:normal]">Profil</span>
          </span>
        </div>
      </nav>
    </div>
  );
}
