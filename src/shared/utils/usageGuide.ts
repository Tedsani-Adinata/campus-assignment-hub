import type { Role } from '../types/models';

export interface GuideControlHint {
  label: string;
  detail: string;
}

export interface UsageGuideSlide {
  id: string;
  title: string;
  focus: { x: number; y: number; width: number; height: number; label: string };
  image: string;
  alt: string;
  summary: string;
  controls: readonly GuideControlHint[];
}

export interface UsageGuideConfig {
  roleLabel: string;
  slides: readonly UsageGuideSlide[];
  action: { label: string; to: string };
}

export const USAGE_GUIDES: Record<Role, UsageGuideConfig> = {
  dosen: {
    roleLabel: 'Dosen',
    action: { label: 'Buat kelas', to: '/dosen/buat-kelas' },
    slides: [
      {
        id: 'dosen-beranda',
        title: 'Beranda Dosen',
        focus: { x: 2, y: 32, width: 66, height: 34, label: 'Kartu kelas dan kode gabung' },
        image: '/guide/dosen-beranda.png',
        alt: 'Tampilan halaman Beranda Dosen dengan ringkasan kelas dan daftar kartu mata kuliah',
        summary: 'Lihat ringkasan kelas, jumlah tugas aktif, mahasiswa terdaftar, dan jadwal tenggat dalam satu layar.',
        controls: [
          { label: 'Kode kelas (mis. PPL24A)', detail: 'Salin kode unik 6 karakter untuk dibagikan kepada mahasiswa.' },
          { label: 'Kartu kelas', detail: 'Buka detail kelas untuk mengelola tugas, materi, dan anggota.' },
          { label: 'Kalender tenggat', detail: 'Pilih tanggal untuk melihat tugas yang jatuh tempo.' },
        ],
      },
      {
        id: 'dosen-buat-kelas',
        title: 'Buat Kelas',
        focus: { x: 2, y: 23, width: 64, height: 55, label: 'Formulir informasi mata kuliah' },
        image: '/guide/dosen-buat-kelas.png',
        alt: 'Tampilan formulir Buat Kelas baru beserta pratinjau kartu kelas',
        summary: 'Tambahkan kelas kuliah baru lengkap dengan kode gabung otomatis.',
        controls: [
          { label: 'Data mata kuliah', detail: 'Isi nama kelas, kode, SKS, jadwal, dan ruang kuliah.' },
          { label: 'Warna kartu', detail: 'Pilih warna agar kelas mudah dibedakan di beranda.' },
          { label: 'Tombol Buat kelas', detail: 'Simpan kelas dan hasilkan kode gabung 6 karakter otomatis.' },
        ],
      },
      {
        id: 'dosen-buat-tugas',
        title: 'Buat Tugas / Materi',
        focus: { x: 2, y: 21, width: 55, height: 49, label: 'Pilihan Tugas atau Materi dan kelas tujuan' },
        image: '/guide/dosen-buat-tugas.png',
        alt: 'Tampilan formulir Buat Tugas atau Materi dengan pilihan lampiran dan tenggat',
        summary: 'Bagikan tugas berbatas waktu atau materi kuliah ke kelas yang Anda ampu.',
        controls: [
          { label: 'Pilihan Tugas / Materi', detail: 'Tentukan apakah kiriman berupa tugas bertenggat atau materi bacaan.' },
          { label: 'Lampiran', detail: 'Tambahkan berkas dari perangkat atau tautan referensi.' },
          { label: 'Tombol Publikasikan', detail: 'Kirim ke kelas agar langsung tampil di dashboard mahasiswa.' },
        ],
      },
      {
        id: 'dosen-monitoring',
        title: 'Monitoring Pengumpulan',
        focus: { x: 2, y: 21, width: 96, height: 51, label: 'Filter kelas, filter tugas, dan hasil pengumpulan' },
        image: '/guide/dosen-monitoring.png',
        alt: 'Tampilan halaman Monitoring dengan filter kelas, filter tugas, grafik donat, dan tabel mahasiswa',
        summary: 'Pantau siapa yang sudah mengumpulkan tepat waktu, terlambat, atau belum mengumpulkan.',
        controls: [
          { label: 'Pilih kelas & Pilih tugas', detail: 'Ganti kelas atau tugas untuk memperbarui grafik dan daftar mahasiswa.' },
          { label: 'Ekspor CSV', detail: 'Unduh rekap pengumpulan tugas dalam format spreadsheet.' },
          { label: 'Edit tugas', detail: 'Perbarui deskripsi, lampiran, atau tenggat tugas secara langsung.' },
        ],
      },
    ],
  },
  mahasiswa: {
    roleLabel: 'Mahasiswa',
    action: { label: 'Buka Kelas Saya', to: '/mahasiswa/kelas' },
    slides: [
      {
        id: 'mahasiswa-beranda',
        title: 'Beranda Mahasiswa',
        focus: { x: 2, y: 27, width: 64, height: 44, label: 'Tab status dan filter kelas' },
        image: '/guide/mahasiswa-beranda.png',
        alt: 'Tampilan Beranda Mahasiswa dengan daftar tugas, tab status, dan kalender tenggat',
        summary: 'Semua tugas diurutkan otomatis dari tenggat terdekat agar prioritas belajar jelas.',
        controls: [
          { label: 'Tab Ditugaskan / Terlewat / Dikumpulkan', detail: 'Saring tugas berdasarkan status pengerjaan Anda.' },
          { label: 'Filter kelas', detail: 'Tampilkan tugas dari satu mata kuliah tertentu.' },
          { label: 'Kalender tenggat', detail: 'Pantau tanggal jatuh tempo lewat penanda warna.' },
        ],
      },
      {
        id: 'mahasiswa-kelas',
        title: 'Kelas Saya',
        focus: { x: 2, y: 2, width: 84, height: 46, label: 'Tombol Gabung kelas dan kartu mata kuliah' },
        image: '/guide/mahasiswa-kelas.png',
        alt: 'Tampilan halaman Kelas Saya dengan kolom gabung kelas dan daftar mata kuliah diikuti',
        summary: 'Lihat seluruh kelas yang Anda ikuti beserta progres penyelesaiannya.',
        controls: [
          { label: 'Gabung kelas', detail: 'Masukkan kode kelas 6 karakter dari dosen untuk mendaftar.' },
          { label: 'Kartu kelas', detail: 'Buka tugas, materi kuliah, dan daftar teman sekelas.' },
        ],
      },
      {
        id: 'mahasiswa-tugas',
        title: 'Baca instruksi tugas',
        focus: { x: 2, y: 25, width: 57, height: 57, label: 'Tenggat, instruksi, dan lampiran dosen' },
        image: '/guide/mahasiswa-tugas.png',
        alt: 'Detail tugas dengan tenggat dan lampiran dari dosen',
        summary: 'Cek batas pengumpulan sebelum mulai mengerjakan.',
        controls: [
          { label: 'Instruksi tugas', detail: 'Baca apa yang perlu dikerjakan dan dikumpulkan.' },
          { label: 'Lampiran dosen', detail: 'Pilih Unduh untuk berkas atau Buka untuk tautan referensi.' },
        ],
      },
      {
        id: 'mahasiswa-kumpulkan',
        title: 'Kumpulkan tugas',
        focus: { x: 57, y: 26, width: 42, height: 69, label: 'Panel Pengumpulan tugas' },
        image: '/guide/mahasiswa-tugas.png',
        alt: 'Panel pengumpulan dengan tombol Pilih berkas, Tambah tautan, dan Kumpulkan tugas',
        summary: 'Tambahkan hasil pekerjaan, lalu periksa lampiran sebelum mengirim.',
        controls: [
          { label: 'Pilih berkas / Tambah tautan', detail: 'Unggah berkas tugas atau tempel tautan hasil kerja.' },
          { label: 'Kumpulkan tugas', detail: 'Kirim pekerjaan. Cek hasilnya di tab Dikumpulkan pada Beranda.' },
        ],
      },
    ],
  },
  admin: {
    roleLabel: 'Admin',
    action: { label: 'Kelola pengguna', to: '/admin/pengguna' },
    slides: [
      {
        id: 'admin-beranda',
        title: 'Beranda Admin',
        focus: { x: 2, y: 12, width: 96, height: 36, label: 'Ringkasan dan pintasan pengelolaan' },
        image: '/guide/admin-beranda.png',
        alt: 'Tampilan Beranda Admin dengan statistik sistem dan kartu pintasan pengelolaan',
        summary: 'Ringkasan pengguna, kelas aktif, tugas, materi, dan tingkat pengumpulan di seluruh sistem.',
        controls: [
          { label: 'Kartu statistik', detail: 'Buka daftar pengguna, kelas, atau monitoring dari angka ringkasan.' },
          { label: 'Pintasan cepat', detail: 'Akses pengelolaan akun, kelas, pembuatan tugas, dan monitoring.' },
        ],
      },
      {
        id: 'admin-pengguna',
        title: 'Kelola Pengguna',
        focus: { x: 2, y: 3, width: 96, height: 49, label: 'Tambah pengguna, filter peran, dan Edit' },
        image: '/guide/admin-pengguna.png',
        alt: 'Tampilan halaman Kelola Pengguna dengan tab peran dan daftar akun',
        summary: 'Atur akun Admin, Dosen, dan Mahasiswa dari satu tempat.',
        controls: [
          { label: 'Tab peran', detail: 'Saring daftar akun berdasarkan Dosen, Mahasiswa, atau Admin.' },
          { label: 'Tambah pengguna', detail: 'Buat akun baru beserta ID, nama, dan program studi.' },
          { label: 'Edit / Hapus', detail: 'Perbarui data akun atau hapus akun yang tidak lagi digunakan.' },
        ],
      },
      {
        id: 'admin-kelas',
        title: 'Kelola Semua Kelas',
        focus: { x: 2, y: 21, width: 96, height: 45, label: 'Tab status dan tindakan di daftar kelas' },
        image: '/guide/admin-kelas.png',
        alt: 'Tampilan halaman Kelola Semua Kelas dengan filter dosen dan tab aktif atau arsip',
        summary: 'Kelola seluruh kelas aktif maupun arsip lintas dosen pengampu.',
        controls: [
          { label: 'Tab Aktif / Diarsipkan', detail: 'Pisahkan kelas berjalan dari kelas yang sudah diarsipkan.' },
          { label: 'Filter dosen', detail: 'Tampilkan kelas yang diampu oleh dosen tertentu.' },
          { label: 'Buka kelas / Monitoring / Arsipkan', detail: 'Kelola isi kelas, pantau tugas, atau arsipkan kelas.' },
        ],
      },
      {
        id: 'admin-monitoring',
        title: 'Monitoring Global',
        focus: { x: 2, y: 20, width: 96, height: 50, label: 'Filter kelas dan tugas serta tombol Ekspor CSV' },
        image: '/guide/admin-monitoring.png',
        alt: 'Tampilan Monitoring Global dengan filter kelas, tugas, dan unduhan berkas',
        summary: 'Pantau pengumpulan tugas dan unduh berkas mahasiswa dari seluruh kelas.',
        controls: [
          { label: 'Pilih kelas & Pilih tugas', detail: 'Tinjau grafik dan tabel pengumpulan untuk kelas mana pun.' },
          { label: 'Ekspor CSV', detail: 'Unduh rekap data pengumpulan lintas kelas.' },
        ],
      },
    ],
  },
};

const storageKey = (userId: string) => `akademika:usage-guide:${userId}`;
const dismissedInMemory = new Set<string>();

export function hasDismissedGuide(userId: string): boolean {
  try {
    return localStorage.getItem(storageKey(userId)) === '1' || dismissedInMemory.has(userId);
  } catch {
    return dismissedInMemory.has(userId);
  }
}

export function dismissGuide(userId: string): void {
  try {
    localStorage.setItem(storageKey(userId), '1');
  } catch {
    dismissedInMemory.add(userId);
  }
}
