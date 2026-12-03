import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute, GuestRoute } from '@/components/ProtectedRoute';
import LoginPage from '@/pages/LoginPage';
import RegisterPage from '@/pages/RegisterPage';
import DashboardPage from '@/pages/DashboardPage';
import { AppLayout } from '@/components/AppLayout';
import WorkspacePage from '@/pages/WorkspacePage';
import BoardPage from '@/pages/BoardPage';
import BoardStatsPage from '@/pages/BoardStatsPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<GuestRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        <Route element={<ProtectedRoute />}>
  <Route element={<AppLayout />}>
    <Route path="/" element={<DashboardPage />} />
    <Route path="/w/:workspaceId" element={<WorkspacePage />} />
<Route path="/b/:boardId" element={<BoardPage />} />
<Route path="/b/:boardId/stats" element={<BoardStatsPage />} />
  </Route>
</Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}