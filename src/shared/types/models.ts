export type Role = 'admin' | 'dosen' | 'mahasiswa';

export interface User {
  id: string;
  name: string;
  role: Role;
  identifier: string; // NIM untuk mahasiswa, NIDN untuk dosen, ID Admin untuk admin
  programStudi: string;
  email: string;
  phone: string;
  title: string;
  avatarBg: string;
}

export type CourseTheme = 'yellow' | 'blue' | 'pink' | 'mint' | 'lavender' | 'peach';

export interface Course {
  id: string;
  name: string;
  code: string;
  sks: number;
  classGroup: string;
  schedule: string;
  room: string;
  theme: CourseTheme;
  joinCode: string;
  joinCodeLocked?: boolean;
  archived?: boolean;
  lecturerId: string;
  studentIds: string[];
  createdAt: string;
}


export interface Attachment {
  id: string;
  name: string;
  kind: 'file' | 'link';
  url?: string;
  sizeBytes?: number;
  mimeType?: string;
}

export type AssignmentKind = 'tugas' | 'materi';

export interface Assignment {
  id: string;
  courseId: string;
  kind: AssignmentKind;
  title: string;
  description: string;
  deadline?: string; // ISO string (wajib untuk 'tugas', kosong untuk 'materi')
  attachments: Attachment[];
  createdAt: string;
  updatedAt: string;
}

export type SubmissionStatus = 'tepat_waktu';

export interface Submission {
  id: string;
  assignmentId: string;
  studentId: string;
  note: string;
  attachments: Attachment[];
  submittedAt: string; // ISO string
  status: SubmissionStatus;
}

export type UrgencyLevel = 'merah' | 'kuning' | 'hijau';

export type ReminderTier = 'H-3' | 'H-1' | '2_JAM';

export interface NotificationLog {
  id: string;
  userId: string;
  assignmentId?: string;
  title: string;
  message: string;
  tier?: ReminderTier;
  createdAt: string;
  read: boolean;
}

export interface NotificationPreferences {
  enabled: boolean;
  mutedByUser: boolean;
  tiers: Record<ReminderTier, boolean>;
}

export interface AkademikaSnapshot {
  version: number;
  users: User[];
  courses: Course[];
  assignments: Assignment[];
  submissions: Submission[];
  notifications: NotificationLog[];
  notificationPrefs: Record<string, NotificationPreferences>;
  currentUserId: string | null;
}

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'error' | 'info' | 'warning';
}
