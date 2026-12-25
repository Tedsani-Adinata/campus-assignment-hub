import type { AkademikaSnapshot, NotificationPreferences } from '../shared/types/models';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

function offsetFromNow(ms: number): string {
  return new Date(Date.now() + ms).toISOString();
}

export function createDefaultNotificationPrefs(): NotificationPreferences {
  return {
    enabled: true,
    mutedByUser: false,
    tiers: {
      'H-3': true,
      'H-1': true,
      '2_JAM': true,
    },
  };
}

export const DEFAULT_ADMIN_USER = {
  id: 'adm-1',
  name: 'Admin Akademika',
  role: 'admin' as const,
  identifier: 'ADM001',
  programStudi: 'Administrasi Akademik',
  email: 'admin@akademika.ac.id',
  phone: '0811-2200-0001',
  title: 'Administrator Sistem Akademika',
  avatarBg: '#c7d2fe',
};

export function createSeedSnapshot(): AkademikaSnapshot {
  const users = [
    DEFAULT_ADMIN_USER,
    {
      id: 'dsn-1',
      name: 'Dr. Hendra Wijaya, M.Kom.',
      role: 'dosen' as const,
      identifier: '0014058102',
      programStudi: 'Teknik Informatika',
      email: 'hendra.wijaya@akademika.ac.id',
      phone: '0812-3401-8891',
      title: 'Dosen Pengampu — Rekayasa Perangkat Lunak',
      avatarBg: '#fde68a',
    },
    {
      id: 'dsn-2',
      name: 'Siti Rahmawati, S.T., M.T.',
      role: 'dosen' as const,
      identifier: '0022098704',
      programStudi: 'Sistem Informasi',
      email: 'siti.rahmawati@akademika.ac.id',
      phone: '0813-7745-2209',
      title: 'Dosen Pengampu — Desain Interaksi',
      avatarBg: '#fbcfe8',
    },
    {
      id: 'mhs-1',
      name: 'Raka Pratama',
      role: 'mahasiswa' as const,
      identifier: '22051204001',
      programStudi: 'Teknik Informatika',
      email: 'raka.pratama@student.akademika.ac.id',
      phone: '0857-9012-4410',
      title: 'Mahasiswa Semester 6',
      avatarBg: '#bfdbfe',
    },
    {
      id: 'mhs-2',
      name: 'Nadia Kusuma',
      role: 'mahasiswa' as const,
      identifier: '22051204015',
      programStudi: 'Teknik Informatika',
      email: 'nadia.kusuma@student.akademika.ac.id',
      phone: '0856-4418-9021',
      title: 'Mahasiswa Semester 6',
      avatarBg: '#fecdd3',
    },
    {
      id: 'mhs-3',
      name: 'Bima Sakti Putra',
      role: 'mahasiswa' as const,
      identifier: '22051204023',
      programStudi: 'Teknik Informatika',
      email: 'bima.sakti@student.akademika.ac.id',
      phone: '0812-8812-3345',
      title: 'Mahasiswa Semester 6',
      avatarBg: '#a7f3d0',
    },
    {
      id: 'mhs-4',
      name: 'Aulia Azzahra',
      role: 'mahasiswa' as const,
      identifier: '22051204037',
      programStudi: 'Sistem Informasi',
      email: 'aulia.azzahra@student.akademika.ac.id',
      phone: '0852-1190-7832',
      title: 'Mahasiswa Semester 6',
      avatarBg: '#ddd6fe',
    },
    {
      id: 'mhs-5',
      name: 'Fajar Nugroho',
      role: 'mahasiswa' as const,
      identifier: '22051204044',
      programStudi: 'Teknik Informatika',
      email: 'fajar.nugroho@student.akademika.ac.id',
      phone: '0819-6632-0194',
      title: 'Mahasiswa Semester 6',
      avatarBg: '#fed7aa',
    },
  ];

  const courses = [
    {
      id: 'kls-ppl',
      name: 'Proyek Perangkat Lunak',
      code: 'IF308',
      sks: 3,
      classGroup: 'IF-A',
      schedule: 'Senin, 08.00 - 10.30',
      room: 'Lab Rekayasa 2',
      theme: 'yellow' as const,
      joinCode: 'PPL24A',
      lecturerId: 'dsn-1',
      studentIds: ['mhs-1', 'mhs-2', 'mhs-3', 'mhs-4', 'mhs-5'],
      createdAt: offsetFromNow(-30 * DAY),
    },
    {
      id: 'kls-web',
      name: 'Pemrograman Web Lanjut',
      code: 'IF312',
      sks: 3,
      classGroup: 'IF-B',
      schedule: 'Rabu, 13.00 - 15.30',
      room: 'Lab Komputasi 1',
      theme: 'blue' as const,
      joinCode: 'WEB31B',
      lecturerId: 'dsn-1',
      studentIds: ['mhs-1', 'mhs-2', 'mhs-3', 'mhs-5'],
      createdAt: offsetFromNow(-26 * DAY),
    },
    {
      id: 'kls-db',
      name: 'Basis Data Terdistribusi',
      code: 'IF315',
      sks: 2,
      classGroup: 'IF-A',
      schedule: 'Kamis, 10.00 - 11.40',
      room: 'Ruang Kuliah 304',
      theme: 'pink' as const,
      joinCode: 'DBT77C',
      lecturerId: 'dsn-1',
      studentIds: ['mhs-1', 'mhs-2', 'mhs-4'],
      createdAt: offsetFromNow(-21 * DAY),
    },
    {
      id: 'kls-imk',
      name: 'Interaksi Manusia & Komputer',
      code: 'SI209',
      sks: 3,
      classGroup: 'SI-A',
      schedule: 'Jumat, 09.00 - 11.30',
      room: 'Studio Desain UI',
      theme: 'mint' as const,
      joinCode: 'IMK88K',
      lecturerId: 'dsn-2',
      studentIds: ['mhs-2', 'mhs-4', 'mhs-5'], // Raka (mhs-1) belum gabung -> siap untuk demo Gabung Kelas!
      createdAt: offsetFromNow(-18 * DAY),
    },
  ];

  const assignments = [
    {
      id: 'mtr-1',
      courseId: 'kls-ppl',
      kind: 'materi' as const,
      title: 'Materi Pertemuan 6: Scrum Ceremonies & Burndown Chart',
      description:
        'Pelajari panduan pelaksanaan Sprint Review, Retrospective, dan cara membaca Burndown Chart sebelum menyusun laporan Sprint 2 tim Anda.',
      attachments: [
        {
          id: 'att-m1',
          name: 'Slide_Scrum_Burndown_PPL.pdf',
          kind: 'file' as const,
          sizeBytes: 845120,
          mimeType: 'application/pdf',
        },
        {
          id: 'att-m2',
          name: 'Panduan Scrum Guide 2020',
          kind: 'link' as const,
          url: 'https://scrumguides.org/',
        },
      ],
      createdAt: offsetFromNow(-7 * DAY),
      updatedAt: offsetFromNow(-7 * DAY),
    },
    {
      id: 'mtr-2',
      courseId: 'kls-web',
      kind: 'materi' as const,
      title: 'Modul Praktikum React Router v6 & Zustand',
      description:
        'Ringkasan materi arsitektur routing berbasis peran (RBAC), protected route, dan pola penyimpanan state menggunakan Zustand.',
      attachments: [
        {
          id: 'att-m3',
          name: 'Modul_React_Router_Zustand.pdf',
          kind: 'file' as const,
          sizeBytes: 612400,
          mimeType: 'application/pdf',
        },
      ],
      createdAt: offsetFromNow(-5 * DAY),
      updatedAt: offsetFromNow(-5 * DAY),
    },
    {
      id: 'tgs-1',
      courseId: 'kls-ppl',
      kind: 'tugas' as const,
      title: 'Sprint 2 Review & Burndown Chart',
      description:
        'Unggah dokumen Sprint Review ke-2 lengkap dengan grafik Burndown Chart, daftar User Story yang tuntas sesuai Definition of Done, serta catatan Sprint Retrospective tim Anda.',

      deadline: offsetFromNow(10 * HOUR), // < 24 jam -> MERAH
      attachments: [
        {
          id: 'att-d1',
          name: 'Template_Sprint_Review_PPL.pdf',
          kind: 'file' as const,
          sizeBytes: 482300,
          mimeType: 'application/pdf',
        },
        {
          id: 'att-d2',
          name: 'Panduan Scrum Guide 2020',
          kind: 'link' as const,
          url: 'https://scrumguides.org/',
        },
      ],
      createdAt: offsetFromNow(-6 * DAY),
      updatedAt: offsetFromNow(-5 * DAY),
    },
    {
      id: 'tgs-2',
      courseId: 'kls-web',
      kind: 'tugas' as const,
      title: 'Implementasi Protected Route & RBAC React',
      description:
        'Bangun sistem autentikasi berbasis peran (RBAC) menggunakan React Router v6+ dan Zustand. Sertakan bukti tangkapan layar pengalihan otomatis ketika peran tidak sesuai.',

      deadline: offsetFromNow(44 * HOUR), // 24j - 3 hari -> KUNING
      attachments: [
        {
          id: 'att-d3',
          name: 'Spesifikasi_RBAC_Akademika.docx',
          kind: 'file' as const,
          sizeBytes: 215040,
          mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        },
      ],
      createdAt: offsetFromNow(-4 * DAY),
      updatedAt: offsetFromNow(-4 * DAY),
    },
    {
      id: 'tgs-3',
      courseId: 'kls-db',
      kind: 'tugas' as const,
      title: 'Analisis Replikasi & Sharding Cluster',
      description:
        'Bandingkan strategi Primary-Replica vs Multi-Leader Replication pada studi kasus sistem akademik berbeban tinggi. Sertakan diagram arsitektur dan estimasi latensi.',

      deadline: offsetFromNow(4 * DAY + 5 * HOUR),
      attachments: [
        {
          id: 'att-d4',
          name: 'Studi_Kasus_Cluster_DB.pdf',
          kind: 'file' as const,
          sizeBytes: 1120000,
          mimeType: 'application/pdf',
        },
      ],
      createdAt: offsetFromNow(-3 * DAY),
      updatedAt: offsetFromNow(-3 * DAY),
    },
    {
      id: 'tgs-4',
      courseId: 'kls-ppl',
      kind: 'tugas' as const,
      title: 'Validasi Product Backlog & Estimasi Fibonacci',
      description:
        'Susun ulang Product Backlog minimal 12 User Story dengan prioritas MoSCoW dan berikan justifikasi angka Fibonacci untuk setiap item prioritas Must Have.',

      deadline: offsetFromNow(-7 * HOUR), // Lewat tenggat -> MERAH (Pengumpulan ditutup)
      attachments: [],
      createdAt: offsetFromNow(-8 * DAY),
      updatedAt: offsetFromNow(-8 * DAY),
    },
    {
      id: 'tgs-5',
      courseId: 'kls-web',
      kind: 'tugas' as const,
      title: 'Eksplorasi Visualisasi Data dengan Recharts',
      description:
        'Buat komponen Grafik Donat dan Progress Bar responsif untuk memantau ketuntasan mahasiswa beserta tooltip interaktif.',

      deadline: offsetFromNow(6 * DAY),
      attachments: [],
      createdAt: offsetFromNow(-2 * DAY),
      updatedAt: offsetFromNow(-2 * DAY),
    },
    {
      id: 'tgs-6',
      courseId: 'kls-db',
      kind: 'tugas' as const,
      title: 'Resume Paper CAP Theorem & Eventual Consistency',
      description:
        'Tuliskan ringkasan kritis maksimal 2 halaman mengenai tradeoff konsistensi dan ketersediaan pada basis data NoSQL modern.',

      deadline: offsetFromNow(9 * DAY),
      attachments: [],
      createdAt: offsetFromNow(-1 * DAY),
      updatedAt: offsetFromNow(-1 * DAY),
    },
    {
      id: 'tgs-7',
      courseId: 'kls-ppl',
      kind: 'tugas' as const,
      title: 'Inisiasi Repositori & Arsitektur Feature-First',
      description:
        'Siapkan proyek Vite + React + TypeScript dengan pola Feature-First dan Repository Pattern. Pastikan perintah build berjalan tanpa galat.',

      deadline: offsetFromNow(-3 * DAY), // Sudah diselesaikan oleh mayoritas mahasiswa (untuk Riwayat & Monitoring)
      attachments: [
        {
          id: 'att-d5',
          name: 'Panduan_Struktur_Folder.md',
          kind: 'file' as const,
          sizeBytes: 12480,
          mimeType: 'text/markdown',
        },
      ],
      createdAt: offsetFromNow(-12 * DAY),
      updatedAt: offsetFromNow(-12 * DAY),
    },
    {
      id: 'tgs-8',
      courseId: 'kls-imk',
      kind: 'tugas' as const,
      title: 'Audit Heuristik Nielsen & Wireframe Low-Fi',
      description:
        'Lakukan evaluasi 10 prinsip heuristik Nielsen pada aplikasi akademik pilihan dan rancang perbaikan wireframe low-fidelity.',

      deadline: offsetFromNow(2 * DAY + 4 * HOUR),
      attachments: [],
      createdAt: offsetFromNow(-3 * DAY),
      updatedAt: offsetFromNow(-3 * DAY),
    },
  ];

  const submissions = [
    // tgs-1 (deadline +10h): 2 dari 5 sudah selesai tepat waktu
    {
      id: 'sub-1',
      assignmentId: 'tgs-1',
      studentId: 'mhs-2',
      note: 'Dokumen Sprint 2 Review dan Burndown Chart tim 2 sudah lengkap terlampir.',
      attachments: [
        {
          id: 'att-s1',
          name: 'Sprint2_Review_Nadia.pdf',
          kind: 'file' as const,
          sizeBytes: 632000,
          mimeType: 'application/pdf',
        },
      ],
      submittedAt: offsetFromNow(-5 * HOUR),
      status: 'tepat_waktu' as const,
    },
    {
      id: 'sub-2',
      assignmentId: 'tgs-1',
      studentId: 'mhs-3',
      note: 'Sudah upload laporan dan tautan papan Scrum tim.',
      attachments: [
        {
          id: 'att-s2',
          name: 'Board Sprint 2 Tim Bima',
          kind: 'link' as const,
          url: 'https://trello.com/b/demo-ppl',
        },
      ],
      submittedAt: offsetFromNow(-2 * HOUR),
      status: 'tepat_waktu' as const,
    },
    // tgs-4 (deadline -7h): 3 mengumpulkan sebelum tenggat, Raka & Fajar belum
    {
      id: 'sub-3',
      assignmentId: 'tgs-4',
      studentId: 'mhs-2',
      note: 'Backlog 12 User Story beserta perhitungan MoSCoW.',
      attachments: [],
      submittedAt: offsetFromNow(-14 * HOUR),
      status: 'tepat_waktu' as const,
    },
    {
      id: 'sub-4',
      assignmentId: 'tgs-4',
      studentId: 'mhs-3',
      note: 'Estimasi Fibonacci telah direvisi bersama Scrum Master.',
      attachments: [],
      submittedAt: offsetFromNow(-10 * HOUR),
      status: 'tepat_waktu' as const,
    },
    {
      id: 'sub-5',
      assignmentId: 'tgs-4',
      studentId: 'mhs-4',
      note: 'Dokumen final product backlog dan estimasi Fibonacci sudah terlampir.',
      attachments: [
        {
          id: 'att-s5',
          name: 'Backlog_Aulia_Final.docx',
          kind: 'file' as const,
          sizeBytes: 94200,
          mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        },
      ],
      submittedAt: offsetFromNow(-8 * HOUR),
      status: 'tepat_waktu' as const,
    },
    // tgs-7 (deadline -3d): Raka selesai -> tampil di tab Dikumpulkan!
    {
      id: 'sub-6',
      assignmentId: 'tgs-7',
      studentId: 'mhs-1',
      note: 'Struktur Feature-First + Repository Pattern selesai dan build TypeScript bersih.',
      attachments: [
        {
          id: 'att-s6',
          name: 'Repositori GitHub Akademika',
          kind: 'link' as const,
          url: 'https://github.com/akademika-demo/ppl-starter',
        },
      ],
      submittedAt: offsetFromNow(-3 * DAY - 4 * HOUR),
      status: 'tepat_waktu' as const,
    },
    {
      id: 'sub-7',
      assignmentId: 'tgs-7',
      studentId: 'mhs-2',
      note: 'Arsitektur proyek sudah diuji dengan npm run build.',
      attachments: [],
      submittedAt: offsetFromNow(-3 * DAY - 2 * HOUR),
      status: 'tepat_waktu' as const,
    },
    {
      id: 'sub-8',
      assignmentId: 'tgs-7',
      studentId: 'mhs-3',
      note: 'Repositori dan dokumentasi struktur folder selesai sebelum tenggat.',
      attachments: [],
      submittedAt: offsetFromNow(-3 * DAY - 1 * HOUR),
      status: 'tepat_waktu' as const,
    },
    {
      id: 'sub-9',
      assignmentId: 'tgs-7',
      studentId: 'mhs-4',
      note: 'Selesai tepat waktu beserta dokumentasi README.',
      attachments: [],
      submittedAt: offsetFromNow(-3 * DAY - 6 * HOUR),
      status: 'tepat_waktu' as const,
    },
    // tgs-2: Nadia sudah mengumpulkan
    {
      id: 'sub-10',
      assignmentId: 'tgs-2',
      studentId: 'mhs-2',
      note: 'RBAC dan ProtectedRoute untuk Dosen & Mahasiswa sudah diuji.',
      attachments: [],
      submittedAt: offsetFromNow(-3 * HOUR),
      status: 'tepat_waktu' as const,
    },
    // tgs-8 (IMK): Nadia & Aulia selesai
    {
      id: 'sub-11',
      assignmentId: 'tgs-8',
      studentId: 'mhs-4',
      note: 'Evaluasi 10 heuristik Nielsen & sketsa Figma selesai.',
      attachments: [],
      submittedAt: offsetFromNow(-6 * HOUR),
      status: 'tepat_waktu' as const,
    },
  ];

  const notifications = [
    {
      id: 'ntf-1',
      userId: 'mhs-1',
      assignmentId: 'tgs-1',
      title: 'Pengingat H-1: Sprint 2 Review & Burndown Chart',
      message: 'Tenggat kurang dari 24 jam lagi untuk mata kuliah Proyek Perangkat Lunak.',
      tier: 'H-1' as const,
      createdAt: offsetFromNow(-3 * HOUR),
      read: false,
    },
    {
      id: 'ntf-2',
      userId: 'mhs-1',
      assignmentId: 'tgs-4',
      title: 'Tenggat Terlewati: Validasi Product Backlog',
      message: 'Tugas melewati tenggat 7 jam lalu. Pengumpulan sudah ditutup.',
      tier: '2_JAM' as const,
      createdAt: offsetFromNow(-7 * HOUR),
      read: false,
    },
    {
      id: 'ntf-3',
      userId: 'mhs-1',
      assignmentId: 'tgs-2',
      title: 'Pengingat H-3: Implementasi Protected Route & RBAC',
      message: 'Tersisa kurang dari 2 hari untuk Pemrograman Web Lanjut.',
      tier: 'H-3' as const,
      createdAt: offsetFromNow(-18 * HOUR),
      read: true,
    },
  ];

  const notificationPrefs: Record<string, NotificationPreferences> = {};
  for (const user of users) {
    notificationPrefs[user.id] = createDefaultNotificationPrefs();
  }

  return {
    version: 1,
    users,
    courses,
    assignments,
    submissions,
    notifications,
    notificationPrefs,
    currentUserId: null,
  };
}
