import { useState, type CSSProperties, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, ChevronDown, ChevronRight } from 'lucide-react';
import { useAkademikaStore } from '../../store/useAkademikaStore';
import type { Role } from '../../shared/types/models';
import { AvatarBadge } from '../../shared/components/AvatarBadge';
import { BrandEmblem } from '../../shared/components/BrandMark';
import { useSlidingClipIndicator } from '../../shared/hooks/useSlidingClipIndicator';

function getRoleRedirect(role: Role): string {
  if (role === 'admin') return '/admin/beranda';
  return role === 'dosen' ? '/dosen/beranda' : '/mahasiswa/beranda';
}

export function LoginPage() {
  const navigate = useNavigate();
  const currentUser = useAkademikaStore((s) =>
    s.users.find((u) => u.id === s.currentUserId) ?? null,
  );
  const users = useAkademikaStore((s) => s.users);
  const loginByIdentifier = useAkademikaStore((s) => s.loginByIdentifier);
  const loginQuickDemo = useAkademikaStore((s) => s.loginQuickDemo);

  const [role, setRole] = useState<Role>('mahasiswa');
  const [identifier, setIdentifier] = useState('');
  const [error, setError] = useState('');
  const [errorSeq, setErrorSeq] = useState(0);
  const [showAllDemoAccounts, setShowAllDemoAccounts] = useState(false);
  const [showDemoTip, setShowDemoTip] = useState(false);

  const roleClip = useSlidingClipIndicator<HTMLDivElement>({
    activeKey: role,
    radius: '9999px',
  });

  if (currentUser) {
    return <Navigate to={getRoleRedirect(currentUser.role)} replace />;
  }

  const adminUsers = users.filter((u) => u.role === 'admin');
  const dosenUsers = users.filter((u) => u.role === 'dosen');
  const mahasiswaUsers = users.filter((u) => u.role === 'mahasiswa');
  const additionalDemoCount =
    Math.max(0, adminUsers.length - 1) +
    Math.max(0, dosenUsers.length - 1) +
    Math.max(0, mahasiswaUsers.length - 1);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const result = loginByIdentifier(role, identifier);
    if (!result.ok || !result.data) {
      setError(result.error ?? 'Gagal masuk.');
      setErrorSeq((n) => n + 1);
      return;
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
    navigate(getRoleRedirect(result.data.role), {
      replace: true,
    });
  };

  const handleQuickLogin = (userId: string) => {
    const result = loginQuickDemo(userId);
    if (result.ok && result.data) {
      window.scrollTo({ top: 0, behavior: 'auto' });
      navigate(getRoleRedirect(result.data.role), {
        replace: true,
      });
    }
  };

  return (
    <div className="min-h-dvh p-4 md:p-8 flex items-center justify-center">
      <div className="w-full max-w-[1120px] flex flex-col gap-5">
        {/* Main Bento Login Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Column: Form Login NIM / NIDN */}
          <section
            style={{ '--stagger-delay': '0ms' } as CSSProperties}
            className="motion-stagger-item lg:col-span-5 lg-panel rounded-[28px] p-4 sm:p-6 md:p-8 flex flex-col justify-between"
          >
            <div>
              <div className="inline-flex items-center gap-2.5 mb-5">
                <BrandEmblem className="w-8 h-8" />
                <span className="font-brand text-[15px] font-bold tracking-[-0.01em] text-zinc-950">
                  Akademika
                </span>
              </div>

              <h1 className="text-2xl font-bold text-zinc-900 tracking-tight">
                Masuk ke Akademika
              </h1>

              {/* Role Switcher Pills with GPU clip-path sliding indicator */}
              <div
                ref={roleClip.containerRef}
                className="relative mt-6 grid grid-cols-3 gap-1.5 p-1.5 rounded-full bg-zinc-100/90"
              >
                {(
                  [
                    { id: 'mahasiswa', label: 'Mahasiswa' },
                    { id: 'dosen', label: 'Dosen' },
                    { id: 'admin', label: 'Admin' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    data-pill-active={role === item.id ? 'true' : undefined}
                    onClick={() => {
                      setRole(item.id);
                      setError('');
                    }}
                    className="motion-press min-h-11 flex items-center justify-center whitespace-nowrap text-center py-2.5 px-2 rounded-full text-xs font-semibold text-zinc-600 hover:text-zinc-900 cursor-pointer"
                  >
                    {item.label}
                  </button>
                ))}

                <div
                  ref={roleClip.indicatorRef}
                  aria-hidden="true"
                  className="motion-clip-indicator grid grid-cols-3 gap-1.5 p-1.5"
                >
                  {(
                    [
                      { id: 'mahasiswa', label: 'Mahasiswa' },
                      { id: 'dosen', label: 'Dosen' },
                      { id: 'admin', label: 'Admin' },
                    ] as const
                  ).map((item) => (
                    <span
                      key={item.id}
                      className="lg-pill-lens min-h-11 flex items-center justify-center whitespace-nowrap text-center py-2.5 px-2 rounded-full text-xs font-semibold bg-brand text-white"
                    >
                      {item.label}
                    </span>
                  ))}
                </div>
              </div>

              <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
                <div>
                  <label
                    htmlFor="identifier-input"
                    className="block text-xs font-semibold text-zinc-700 mb-1.5"
                  >
                    {role === 'admin'
                      ? 'ID Administrator (Admin)'
                      : role === 'mahasiswa'
                        ? 'Nomor Induk Mahasiswa (NIM)'
                        : 'Nomor Induk Dosen Nasional (NIDN)'}
                  </label>
                  <input
                    id="identifier-input"
                    type="text"
                    value={identifier}
                    onChange={(e) => {
                      setIdentifier(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder={
                      role === 'admin'
                        ? 'Contoh: ADM001'
                        : role === 'mahasiswa'
                          ? 'Contoh: 22051204001'
                          : 'Contoh: 0014058102'
                    }
                    className="w-full px-4 py-3 rounded-2xl border border-zinc-200 bg-zinc-50 text-sm tabular-nums text-zinc-900 placeholder:text-zinc-400 hover:border-zinc-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand transition-[border-color,background-color] duration-150"
                    autoComplete="username"
                  />
                  <p className="text-xs text-zinc-500 mt-1.5 tabular-nums">
                    {role === 'admin'
                      ? 'Contoh ID Admin demo: ADM001 (Admin Akademika)'
                      : role === 'mahasiswa'
                        ? 'Contoh NIM demo: 22051204001 (Raka Pratama)'
                        : 'Contoh NIDN demo: 0014058102 (Dr. Hendra Wijaya)'}
                  </p>
                </div>

                {error && (
                  <div
                    key={errorSeq}
                    role="alert"
                    className="motion-error-enter border-l-2 border-rose-500 pl-3 py-1 text-xs font-medium text-rose-700"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  className="motion-press group w-full py-3.5 px-5 rounded-full bg-brand text-white text-sm font-semibold hover:bg-[#164694] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>
                    Masuk sebagai{' '}
                    {role === 'admin' ? 'Admin' : role === 'mahasiswa' ? 'Mahasiswa' : 'Dosen'}
                  </span>
                  <ArrowRight className="w-4 h-4 motion-arrow-glide" />
                </button>
              </form>
            </div>

          </section>

          {/* Right Column: Akun demo */}
          <section
            style={{ '--stagger-delay': '55ms' } as CSSProperties}
            className="motion-stagger-item lg:col-span-7 lg-panel rounded-[28px] p-4 sm:p-6 md:p-8 flex flex-col justify-between"
          >
            <div>
            <h2 className="text-lg font-semibold text-zinc-900">Akun demo</h2>
            <p className="text-sm text-zinc-500 mt-1">Pilih akun untuk langsung masuk</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-5">
              {adminUsers[0] && (
                <button
                  type="button"
                  onClick={() => handleQuickLogin(adminUsers[0].id)}
                  className="motion-press-subtle sm:col-span-2 text-left rounded-2xl border border-zinc-200 bg-zinc-50/70 p-3.5 hover:border-brand/50 hover:bg-zinc-50 flex items-center gap-3 group cursor-pointer"
                >
                  <AvatarBadge name={adminUsers[0].name} bg={adminUsers[0].avatarBg} size="md" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium tabular-nums text-brand mb-0.5">
                      Admin · ID {adminUsers[0].identifier}
                    </p>
                    <p className="text-sm font-semibold text-zinc-900 truncate">{adminUsers[0].name}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-zinc-400 group-hover:text-brand shrink-0 motion-arrow-glide" />
                </button>
              )}
              {[dosenUsers[0], mahasiswaUsers[0]].filter(Boolean).map((user) => (
                <button
                  key={user.id}
                  type="button"
                  onClick={() => handleQuickLogin(user.id)}
                  className="motion-press-subtle text-left rounded-2xl border border-zinc-200 p-3.5 hover:border-brand/50 hover:bg-zinc-50 flex items-center gap-3 group cursor-pointer"
                >
                  <AvatarBadge name={user.name} bg={user.avatarBg} size="md" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-zinc-500 mb-0.5">
                      {user.role === 'dosen' ? 'Dosen' : 'Mahasiswa'}
                    </p>
                    <p className="text-sm font-semibold text-zinc-900 truncate">{user.name}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-zinc-400 group-hover:text-brand shrink-0 motion-arrow-glide" />
                </button>
              ))}
            </div>

            {additionalDemoCount > 0 && <button
              type="button"
              aria-expanded={showAllDemoAccounts}
              aria-controls="all-demo-accounts"
              onClick={() => setShowAllDemoAccounts((value) => !value)}
              className="motion-press-subtle mt-5 min-h-11 inline-flex items-center py-2 -my-1 sm:min-h-0 sm:py-0 sm:my-0 text-xs font-semibold text-brand hover:underline underline-offset-4 cursor-pointer"
            >
              {showAllDemoAccounts ? 'Sembunyikan akun lainnya' : `Lihat ${additionalDemoCount} akun demo lainnya`}
            </button>}

            <div id="all-demo-accounts" className="motion-reveal" data-open={showAllDemoAccounts} aria-hidden={!showAllDemoAccounts}>
              <div><div className="mt-4 pt-4 border-t border-zinc-100 space-y-4">
                {[
                  { label: 'Admin', accounts: adminUsers.slice(1) },
                  { label: 'Dosen', accounts: dosenUsers.slice(1) },
                  { label: 'Mahasiswa', accounts: mahasiswaUsers.slice(1) },
                ].map(({ label, accounts }) => accounts.length > 0 && (
                  <div key={label}>
                    <p className="text-xs font-semibold text-zinc-500 mb-1.5">
                      {label} lainnya
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {accounts.map((user) => (
                        <button
                          key={user.id}
                          type="button"
                          onClick={() => handleQuickLogin(user.id)}
                          className="motion-press-subtle text-left px-2.5 py-2.5 rounded-xl hover:bg-zinc-50 group flex items-center gap-3 cursor-pointer"
                        >
                          <AvatarBadge name={user.name} bg={user.avatarBg} size="md" />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-zinc-900 truncate">{user.name}</p>
                            <p className="text-xs tabular-nums text-zinc-500 truncate">
                              {user.role === 'admin' ? 'ID' : user.role === 'dosen' ? 'NIDN' : 'NIM'} {user.identifier} · {user.programStudi}
                            </p>
                          </div>
                          <ChevronRight className="w-4 h-4 text-zinc-400 group-hover:text-brand shrink-0 motion-arrow-glide" />
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div></div>
            </div>
            </div>

            <div className="mt-5 pt-4 border-t border-zinc-100 text-xs text-zinc-600">
              <button type="button" aria-expanded={showDemoTip} aria-controls="demo-tip"
                onClick={() => setShowDemoTip((value) => !value)}
                className="motion-press-subtle w-full min-h-11 py-2 -my-2 sm:min-h-0 sm:py-0 sm:my-0 flex items-center justify-between gap-2 text-left font-semibold text-zinc-700 cursor-pointer hover:text-brand">
                Cara mencoba gabung kelas
                <ChevronDown className={`w-4 h-4 transition-transform duration-220 ease-[var(--ease-out)] ${showDemoTip ? 'rotate-180' : ''}`} />
              </button>
              <div id="demo-tip" className="motion-reveal" data-open={showDemoTip} aria-hidden={!showDemoTip}>
                <div>
                  <p className="mt-2 leading-relaxed">
                    Masuk sebagai dosen untuk melihat atau membuat kode kelas, lalu gunakan kode itu
                    saat masuk sebagai mahasiswa di menu Kelas Saya.
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
