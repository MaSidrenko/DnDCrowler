import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthProvider'
import { useAuth } from './auth/useAuth'
import { AppLayout } from './layouts/AppLayout'
import { AuthLayout } from './layouts/AuthLayout'
import { PublicLayout } from './layouts/PublicLayout'
import { CampaignDetailPage } from './pages/CampaignDetailPage'
import { CampaignListPage } from './pages/CampaignListPage'
import { CampaignManagementListPage } from './pages/CampaignManagementListPage'
import { CampaignManagementPage } from './pages/CampaignManagementPage'
import { CampaignEditorPage } from './pages/CampaignEditorPage'
import { CharacterDetailPage } from './pages/CharacterDetailPage'
import { CharacterEditorPage } from './pages/CharacterEditorPage'
import { CharacterListPage } from './pages/CharacterListPage'
import { DashboardPage } from './pages/DashboardPage'
import { ForgotPasswordPage } from './pages/ForgotPasswordPage'
import { LoginPage } from './pages/LoginPage'
import { MyApplicationsPage } from './pages/MyApplicationsPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { PublicCharacterListPage } from './pages/PublicCharacterListPage'
import { RegisterPage } from './pages/RegisterPage'
import { ResetPasswordPage } from './pages/ResetPasswordPage'
import { ProfilePage } from './pages/ProfilePage'
import { VerifyEmailPage } from './pages/VerifyEmailPage'
import { HomePage } from './pages/HomePage'
import { AdminAuditPage } from './pages/admin/AdminAuditPage'
import { AdminCampaignDetailPage } from './pages/admin/AdminCampaignDetailPage'
import { AdminCampaignsPage } from './pages/admin/AdminCampaignsPage'
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage'
import { AdminUserDetailPage } from './pages/admin/AdminUserDetailPage'
import { AdminUsersPage } from './pages/admin/AdminUsersPage'

function ProtectedRoute() {
  const { status, user } = useAuth()
  if (status === 'loading') return <div className="app-loading" role="status">Проверяем сессию...</div>
  return user ? <Outlet /> : <Navigate to="/login" replace />
}

function AnonymousRoute() {
  const { status, user } = useAuth()
  if (status === 'loading') return <div className="app-loading" role="status">Проверяем сессию...</div>
  return user ? <Navigate to="/dashboard" replace /> : <Outlet />
}

function AdminRoute() {
  const { user } = useAuth()
  return user?.role === 'ADMIN' ? <Outlet /> : <Navigate to="/dashboard" replace />
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<AnonymousRoute />}>
            <Route element={<AuthLayout />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/verify-email" element={<VerifyEmailPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
            </Route>
          </Route>
          <Route element={<PublicLayout />}>
            <Route index element={<HomePage />} />
            <Route path="/campaigns" element={<CampaignListPage />} />
            <Route path="/campaigns/:campaignId" element={<CampaignDetailPage />} />
            <Route path="/characters/public" element={<PublicCharacterListPage />} />
            <Route path="/characters/public/:characterId" element={<CharacterDetailPage publicView />} />
          </Route>
          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/characters" element={<CharacterListPage />} />
              <Route path="/characters/new" element={<CharacterEditorPage />} />
              <Route path="/characters/:characterId" element={<CharacterDetailPage />} />
              <Route path="/characters/:characterId/edit" element={<CharacterEditorPage />} />
              <Route path="/applications" element={<MyApplicationsPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/campaign-management" element={<CampaignManagementListPage />} />
              <Route path="/campaign-management/new" element={<CampaignEditorPage />} />
              <Route path="/campaign-management/:campaignId" element={<CampaignManagementPage />} />
              <Route path="/campaign-management/:campaignId/edit" element={<CampaignEditorPage />} />
              <Route element={<AdminRoute />}>
                <Route path="/admin" element={<AdminDashboardPage />} />
                <Route path="/admin/users" element={<AdminUsersPage />} />
                <Route path="/admin/users/:userId" element={<AdminUserDetailPage />} />
                <Route path="/admin/campaigns" element={<AdminCampaignsPage />} />
                <Route path="/admin/campaigns/:campaignId" element={<AdminCampaignDetailPage />} />
                <Route path="/admin/actions" element={<AdminAuditPage />} />
              </Route>
            </Route>
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
