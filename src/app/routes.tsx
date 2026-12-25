import type { ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAkademikaStore } from '../store/useAkademikaStore';
import type { Role } from '../shared/types/models';
import { LoginPage } from '../features/auth/LoginPage';
import { LecturerDashboardPage } from '../features/dashboard/LecturerDashboardPage';
import { StudentDashboardPage } from '../features/dashboard/StudentDashboardPage';
import { CreateCoursePage } from '../features/courses/CreateCoursePage';
import { CourseDetailPage } from '../features/courses/CourseDetailPage';
import { StudentCoursesPage } from '../features/courses/StudentCoursesPage';
import { CreateEditAssignmentPage } from '../features/assignments/CreateEditAssignmentPage';
import { AssignmentDetailPage } from '../features/assignments/AssignmentDetailPage';
import { MonitoringPage } from '../features/monitoring/MonitoringPage';
import { NotificationsPage } from '../features/notifications/NotificationsPage';
import { ProfilePage } from '../features/profile/ProfilePage';
import { AdminDashboardPage } from '../features/admin/AdminDashboardPage';
import { AdminUsersPage } from '../features/admin/AdminUsersPage';
import { AdminCoursesPage } from '../features/admin/AdminCoursesPage';

function getRoleHome(role: Role): string {
  if (role === 'admin') return '/admin/beranda';
  return role === 'dosen' ? '/dosen/beranda' : '/mahasiswa/beranda';
}

function ProtectedRoute({
  allowedRoles,
  children,
}: {
  allowedRoles?: Role[];
  children: ReactNode;
}) {
  const currentUser = useAkademikaStore((s) =>
    s.users.find((u) => u.id === s.currentUserId) ?? null,
  );

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(currentUser.role)) {
    return <Navigate to={getRoleHome(currentUser.role)} replace />;
  }

  return <>{children}</>;
}

function RootRedirect() {
  const currentUser = useAkademikaStore((s) =>
    s.users.find((u) => u.id === s.currentUserId) ?? null,
  );
  if (!currentUser) return <Navigate to="/login" replace />;
  return <Navigate to={getRoleHome(currentUser.role)} replace />;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      {/* Rute khusus Dosen (RBAC) */}
      <Route
        path="/dosen/beranda"
        element={
          <ProtectedRoute allowedRoles={['dosen']}>
            <LecturerDashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/dosen/buat-kelas"
        element={
          <ProtectedRoute allowedRoles={['dosen']}>
            <CreateCoursePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/dosen/buat-tugas"
        element={
          <ProtectedRoute allowedRoles={['dosen']}>
            <CreateEditAssignmentPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/dosen/edit-tugas/:id"
        element={
          <ProtectedRoute allowedRoles={['dosen']}>
            <CreateEditAssignmentPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/dosen/monitoring"
        element={
          <ProtectedRoute allowedRoles={['dosen']}>
            <MonitoringPage />
          </ProtectedRoute>
        }
      />

      {/* Rute khusus Admin (RBAC) */}
      <Route
        path="/admin/beranda"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminDashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/pengguna"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminUsersPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/kelas"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminCoursesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/buat-tugas"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <CreateEditAssignmentPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/edit-tugas/:id"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <CreateEditAssignmentPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/monitoring"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <MonitoringPage />
          </ProtectedRoute>
        }
      />

      {/* Rute bersama Detail Kelas (Admin penuh / Dosen pengampu / Mahasiswa terdaftar) */}
      <Route
        path="/kelas/:id"
        element={
          <ProtectedRoute allowedRoles={['admin', 'dosen', 'mahasiswa']}>
            <CourseDetailPage />
          </ProtectedRoute>
        }
      />

      {/* Rute khusus Mahasiswa (RBAC) */}
      <Route
        path="/mahasiswa/beranda"
        element={
          <ProtectedRoute allowedRoles={['mahasiswa']}>
            <StudentDashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/mahasiswa/kelas"
        element={
          <ProtectedRoute allowedRoles={['mahasiswa']}>
            <StudentCoursesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/mahasiswa/tugas/:id"
        element={
          <ProtectedRoute allowedRoles={['mahasiswa']}>
            <AssignmentDetailPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/mahasiswa/riwayat"
        element={
          <ProtectedRoute allowedRoles={['mahasiswa']}>
            <Navigate to="/mahasiswa/beranda?tab=selesai" replace />
          </ProtectedRoute>
        }
      />
      <Route
        path="/mahasiswa/notifikasi"
        element={
          <ProtectedRoute allowedRoles={['mahasiswa']}>
            <NotificationsPage />
          </ProtectedRoute>
        }
      />

      {/* Profil & Pengaturan (Admin, Dosen & Mahasiswa) */}
      <Route
        path="/profil"
        element={
          <ProtectedRoute allowedRoles={['admin', 'dosen', 'mahasiswa']}>
            <ProfilePage />
          </ProtectedRoute>
        }
      />

      {/* Default & Fallback */}
      <Route path="/" element={<RootRedirect />} />
      <Route path="*" element={<RootRedirect />} />
    </Routes>
  );
}
