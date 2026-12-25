import { useMemo, useRef, useState, type FormEvent } from 'react';
import { AlertCircle, Edit3, Plus, Save, Search, Trash2 } from 'lucide-react';
import { useAkademikaStore } from '../../store/useAkademikaStore';
import type { Role, User } from '../../shared/types/models';
import { AppShell } from '../../shared/components/AppShell';
import { AvatarBadge } from '../../shared/components/AvatarBadge';
import { EmptyState } from '../../shared/components/EmptyState';
import { SelectionDropdown } from '../../shared/components/SelectionDropdown';
import { useSlidingClipIndicator } from '../../shared/hooks/useSlidingClipIndicator';

type RoleFilter = 'semua' | Role;

const ROLE_OPTIONS = [
  { id: 'mahasiswa', name: 'Mahasiswa (NIM)', detail: 'Dapat bergabung kelas & mengumpulkan tugas' },
  { id: 'dosen', name: 'Dosen (NIDN)', detail: 'Dapat membuat kelas, tugas, materi, & monitoring' },
  { id: 'admin', name: 'Admin (ID)', detail: 'Akses pengelolaan penuh seluruh sistem' },
];

const ROLE_BADGE_STYLE: Record<Role, { label: string; cls: string }> = {
  admin: { label: 'Admin', cls: 'bg-brand/10 text-brand' },
  dosen: { label: 'Dosen', cls: 'bg-amber-100 text-amber-900' },
  mahasiswa: { label: 'Mahasiswa', cls: 'bg-emerald-100 text-emerald-800' },
};

export function AdminUsersPage() {
  const currentUser = useAkademikaStore((s) =>
    s.users.find((u) => u.id === s.currentUserId) ?? null,
  );
  const users = useAkademikaStore((s) => s.users);
  const courses = useAkademikaStore((s) => s.courses);
  const adminCreateUser = useAkademikaStore((s) => s.adminCreateUser);
  const adminUpdateUser = useAkademikaStore((s) => s.adminUpdateUser);
  const adminDeleteUser = useAkademikaStore((s) => s.adminDeleteUser);

  const [roleFilter, setRoleFilter] = useState<RoleFilter>('semua');
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState('');
  const [deleteErrorSeq, setDeleteErrorSeq] = useState(0);

  // Form state
  const [name, setName] = useState('');
  const [role, setRole] = useState<Role>('mahasiswa');
  const [identifier, setIdentifier] = useState('');
  const [programStudi, setProgramStudi] = useState('Teknik Informatika');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [title, setTitle] = useState('');
  const [formError, setFormError] = useState('');
  const [formErrorSeq, setFormErrorSeq] = useState(0);

  const toggleBtnRef = useRef<HTMLButtonElement | null>(null);

  const counts = useMemo(
    () => ({
      semua: users.length,
      dosen: users.filter((u) => u.role === 'dosen').length,
      mahasiswa: users.filter((u) => u.role === 'mahasiswa').length,
      admin: users.filter((u) => u.role === 'admin').length,
    }),
    [users],
  );

  const filterClip = useSlidingClipIndicator<HTMLDivElement>({
    activeKey: `${roleFilter}-${counts.semua}-${counts.dosen}-${counts.mahasiswa}-${counts.admin}`,
    radius: '9999px',
  });

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'semua' && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.identifier.toLowerCase().includes(q) ||
        u.programStudi.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q)
      );
    });
  }, [users, roleFilter, search]);

  if (!currentUser) return null;

  const resetForm = () => {
    setEditingUserId(null);
    setName('');
    setRole('mahasiswa');
    setIdentifier('');
    setProgramStudi('Teknik Informatika');
    setEmail('');
    setPhone('');
    setTitle('');
    setFormError('');
  };

  const openCreateForm = () => {
    if (formOpen && !editingUserId) {
      setFormOpen(false);
      return;
    }
    resetForm();
    setFormOpen(true);
  };

  const openEditForm = (u: User) => {
    setEditingUserId(u.id);
    setName(u.name);
    setRole(u.role);
    setIdentifier(u.identifier);
    setProgramStudi(u.programStudi);
    setEmail(u.email);
    setPhone(u.phone === '-' ? '' : u.phone);
    setTitle(u.title);
    setFormError('');
    setFormOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const closeForm = () => {
    toggleBtnRef.current?.focus();
    setFormOpen(false);
    resetForm();
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    const payload = { name, role, identifier, programStudi, email, phone, title };
    const result = editingUserId
      ? adminUpdateUser(editingUserId, payload)
      : adminCreateUser(payload);

    if (!result.ok) {
      setFormError(result.error ?? 'Gagal menyimpan pengguna.');
      setFormErrorSeq((n) => n + 1);
      return;
    }
    closeForm();
  };

  const handleDelete = (userId: string) => {
    setDeleteError('');
    const result = adminDeleteUser(userId);
    if (!result.ok) {
      setDeleteError(result.error ?? 'Gagal menghapus pengguna.');
      setDeleteErrorSeq((n) => n + 1);
    }
    setConfirmDeleteId(null);
  };

  const idLabel = role === 'admin' ? 'ID Admin *' : role === 'dosen' ? 'NIDN *' : 'NIM *';
  const idPlaceholder =
    role === 'admin' ? 'Contoh: ADM002' : role === 'dosen' ? 'Contoh: 0019088801' : 'Contoh: 22051204099';

  return (
    <AppShell
      title="Kelola pengguna"
      backTo="/admin/beranda"
      topBarActions={
        <button
          ref={toggleBtnRef}
          type="button"
          aria-expanded={formOpen}
          aria-controls="admin-user-form-panel"
          onClick={openCreateForm}
          className={`motion-press w-full sm:w-auto justify-center min-h-11 h-11 px-4 rounded-full text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 ${
            formOpen && !editingUserId
              ? 'bg-white text-zinc-800 border border-zinc-200/80 hover:bg-zinc-100'
              : 'bg-brand text-white hover:bg-[#164694]'
          }`}
        >
          <Plus
            className={`w-4 h-4 transition-transform duration-200 ease-[var(--ease-out)] ${
              formOpen && !editingUserId ? 'rotate-45' : ''
            }`}
          />
          <span>{formOpen && !editingUserId ? 'Tutup form' : 'Tambah pengguna'}</span>
        </button>
      }
    >
      {/* Panel Form Tambah / Edit Pengguna */}
      <div
        id="admin-user-form-panel"
        className="motion-reveal"
        data-open={formOpen}
        aria-hidden={!formOpen}
      >
        <div>
          <section className="lg-panel rounded-[28px] p-4 sm:p-6 mb-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <h2 className="text-lg font-semibold text-zinc-900">
                  {editingUserId ? 'Edit data pengguna' : 'Tambah pengguna baru'}
                </h2>
                <p className="text-sm text-zinc-500 mt-0.5">
                  Nomor identitas (NIM / NIDN / ID Admin) harus unik dan langsung dapat dipakai untuk masuk
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="u-name" className="block text-sm font-medium text-zinc-700 mb-1.5">
                    Nama lengkap *
                  </label>
                  <input
                    id="u-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Contoh: Dimas Pratama"
                    className="w-full px-4 py-3 rounded-2xl border border-zinc-200 bg-zinc-50 text-base hover:border-zinc-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand transition-[border-color,background-color] duration-150"
                    required={formOpen}
                  />
                </div>

                <div>
                  <span aria-hidden="true" className="block text-sm font-medium text-zinc-700 mb-1.5">
                    Peran *
                  </span>
                  <SelectionDropdown
                    label="Peran *"
                    showLabel={false}
                    items={ROLE_OPTIONS}
                    value={role}
                    onChange={(v) => setRole(v as Role)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="u-id" className="block text-sm font-medium text-zinc-700 mb-1.5">
                    {idLabel}
                  </label>
                  <input
                    id="u-id"
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={idPlaceholder}
                    className="w-full px-4 py-3 rounded-2xl border border-zinc-200 bg-zinc-50 text-base tabular-nums hover:border-zinc-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand transition-[border-color,background-color] duration-150"
                    required={formOpen}
                  />
                </div>

                <div>
                  <label htmlFor="u-prodi" className="block text-sm font-medium text-zinc-700 mb-1.5">
                    Program studi / unit *
                  </label>
                  <input
                    id="u-prodi"
                    type="text"
                    value={programStudi}
                    onChange={(e) => setProgramStudi(e.target.value)}
                    placeholder="Teknik Informatika"
                    className="w-full px-4 py-3 rounded-2xl border border-zinc-200 bg-zinc-50 text-base hover:border-zinc-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand transition-[border-color,background-color] duration-150"
                    required={formOpen}
                  />
                </div>

                <div>
                  <label htmlFor="u-phone" className="block text-sm font-medium text-zinc-700 mb-1.5">
                    Nomor kontak
                  </label>
                  <input
                    id="u-phone"
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0812-0000-0000"
                    className="w-full px-4 py-3 rounded-2xl border border-zinc-200 bg-zinc-50 text-base tabular-nums hover:border-zinc-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand transition-[border-color,background-color] duration-150"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="u-email" className="block text-sm font-medium text-zinc-700 mb-1.5">
                    Alamat email *
                  </label>
                  <input
                    id="u-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@akademika.ac.id"
                    className="w-full px-4 py-3 rounded-2xl border border-zinc-200 bg-zinc-50 text-base hover:border-zinc-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand transition-[border-color,background-color] duration-150"
                    required={formOpen}
                  />
                </div>

                <div>
                  <label htmlFor="u-title" className="block text-sm font-medium text-zinc-700 mb-1.5">
                    Keterangan / jabatan (opsional)
                  </label>
                  <input
                    id="u-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Contoh: Mahasiswa Semester 6 / Dosen Pengampu"
                    className="w-full px-4 py-3 rounded-2xl border border-zinc-200 bg-zinc-50 text-base hover:border-zinc-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand transition-[border-color,background-color] duration-150"
                  />
                </div>
              </div>

              {formError && (
                <div
                  key={formErrorSeq}
                  role="alert"
                  className="motion-error-enter rounded-2xl bg-rose-50 p-3.5 text-sm font-semibold text-rose-700 flex items-center gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="pt-3 border-t border-zinc-100 flex flex-wrap items-center gap-2.5">
                <button
                  type="submit"
                  className="motion-press min-h-11 px-6 py-2.5 rounded-full bg-brand text-white text-sm font-semibold hover:bg-[#164694] inline-flex items-center gap-2 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>{editingUserId ? 'Simpan perubahan' : 'Tambahkan pengguna'}</span>
                </button>
                <button
                  type="button"
                  onClick={closeForm}
                  className="motion-press min-h-11 px-5 py-2.5 rounded-full bg-zinc-100 text-zinc-700 text-sm font-semibold hover:bg-zinc-200 cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>

      {/* Daftar Pengguna */}
      <section className="lg-panel rounded-[28px] p-4 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 mb-5 border-b border-zinc-100">
          <div
            ref={filterClip.containerRef}
            className="relative flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Filter peran pengguna"
          >
            {(
              [
                { id: 'semua', label: `Semua (${counts.semua})` },
                { id: 'dosen', label: `Dosen (${counts.dosen})` },
                { id: 'mahasiswa', label: `Mahasiswa (${counts.mahasiswa})` },
                { id: 'admin', label: `Admin (${counts.admin})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                data-pill-active={roleFilter === tab.id ? 'true' : undefined}
                aria-pressed={roleFilter === tab.id}
                onClick={() => setRoleFilter(tab.id)}
                className="motion-press min-h-11 whitespace-nowrap text-center px-3.5 py-2 rounded-full text-sm font-semibold tabular-nums cursor-pointer bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
              >
                {tab.label}
              </button>
            ))}
            <div
              ref={filterClip.indicatorRef}
              aria-hidden="true"
              className="motion-clip-indicator flex flex-wrap items-center gap-1.5"
            >
              {(
                [
                  { id: 'semua', label: `Semua (${counts.semua})` },
                  { id: 'dosen', label: `Dosen (${counts.dosen})` },
                  { id: 'mahasiswa', label: `Mahasiswa (${counts.mahasiswa})` },
                  { id: 'admin', label: `Admin (${counts.admin})` },
                ] as const
              ).map((tab) => (
                <span
                  key={tab.id}
                  className="min-h-11 inline-flex items-center whitespace-nowrap text-center px-3.5 py-2 rounded-full text-sm font-semibold tabular-nums bg-brand text-white"
                >
                  {tab.label}
                </span>
              ))}
            </div>
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="admin-user-search"
              name="admin-user-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama atau NIM"
              aria-label="Cari pengguna"
              className="w-full min-h-11 pl-10 pr-4 py-2.5 rounded-full border border-zinc-200 bg-zinc-50 text-sm text-zinc-900 placeholder:text-zinc-400 hover:border-zinc-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand transition-[border-color,background-color] duration-150"
            />
          </div>
        </div>

        {deleteError && (
          <div
            key={deleteErrorSeq}
            role="alert"
            className="motion-error-enter mb-4 rounded-2xl bg-rose-50 p-3.5 text-sm font-semibold text-rose-700 flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{deleteError}</span>
          </div>
        )}

        <div key={`${roleFilter}-${search}`} className="motion-panel-enter">
          {filteredUsers.length === 0 ? (
            <EmptyState
              title="Tidak ada pengguna yang cocok"
              description="Ubah kata kunci pencarian atau pilih filter peran lainnya."
            />
          ) : (
            <div className="flex flex-col divide-y divide-zinc-100">
              {filteredUsers.map((u) => {
                const badge = ROLE_BADGE_STYLE[u.role];
                const isSelf = u.id === currentUser.id;
                const courseRelationText =
                  u.role === 'dosen'
                    ? `Mengampu ${courses.filter((c) => c.lecturerId === u.id).length} kelas`
                    : u.role === 'mahasiswa'
                      ? `Mengikuti ${courses.filter((c) => c.studentIds.includes(u.id)).length} kelas`
                      : 'Pengelola sistem';

                return (
                  <div
                    key={u.id}
                    className="py-4 first:pt-0 last:pb-0 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                  >
                    <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                      <AvatarBadge name={u.name} bg={u.avatarBg} size="md" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-zinc-900 break-words">
                            {u.name}
                            {isSelf && (
                              <span className="ml-1.5 text-brand font-medium">(Anda)</span>
                            )}
                          </p>
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${badge.cls}`}
                          >
                            {badge.label}
                          </span>
                        </div>
                        <p className="text-sm tabular-nums text-zinc-600 mt-0.5 break-words">
                          {u.role === 'admin' ? 'ID' : u.role === 'dosen' ? 'NIDN' : 'NIM'}{' '}
                          <span className="font-semibold text-zinc-800">{u.identifier}</span> · {u.programStudi}
                        </p>
                        <p className="text-xs text-zinc-500 mt-0.5 break-words">
                          {u.email} · {courseRelationText}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditForm(u)}
                        className="motion-press min-h-11 px-3.5 py-2.5 rounded-full bg-zinc-100 text-zinc-700 hover:bg-zinc-200 text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>

                      {!isSelf && (
                        confirmDeleteId === u.id ? (
                          <div className="motion-item-enter flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDelete(u.id)}
                              className="motion-press min-h-11 px-3 py-2.5 rounded-full bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 cursor-pointer"
                            >
                              Hapus?
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="motion-press min-h-11 px-2.5 py-2.5 rounded-full bg-zinc-100 text-zinc-700 text-sm font-semibold hover:bg-zinc-200 cursor-pointer"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteError('');
                              setConfirmDeleteId(u.id);
                            }}
                            className="motion-press w-11 h-11 sm:w-10 sm:h-10 rounded-full bg-zinc-100 text-zinc-600 hover:bg-rose-100 hover:text-rose-700 flex items-center justify-center cursor-pointer"
                            title={`Hapus ${u.name}`}
                            aria-label={`Hapus ${u.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </AppShell>
  );
}
