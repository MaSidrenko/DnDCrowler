import { Flag, LayoutDashboard, LogOut, Shield } from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { Brand } from '../components/Brand'

export function AppLayout() {
  const { user, signOut } = useAuth()

  return (
    <div className="app-shell">
      <aside className="app-sidebar">
        <Brand />
        <nav className="main-nav" aria-label="Основная навигация">
          <NavLink to="/" end><LayoutDashboard size={19} /> Обзор</NavLink>
          <NavLink to="/campaigns"><Flag size={19} /> Кампании</NavLink>
          {user?.role === 'ADMIN' && <span className="nav-role"><Shield size={17} /> Администратор</span>}
        </nav>
        <div className="sidebar-account">
          <span className="avatar-fallback" aria-hidden="true">{user?.userName.charAt(0).toUpperCase()}</span>
          <span className="account-copy">
            <strong>{user?.userName}</strong>
            <small>{user?.email}</small>
          </span>
          <button className="icon-button" type="button" onClick={() => void signOut()} title="Выйти" aria-label="Выйти">
            <LogOut size={18} />
          </button>
        </div>
      </aside>
      <div className="app-main">
        <header className="mobile-header">
          <Brand compact />
          <strong>PartyForge</strong>
          <button className="icon-button" type="button" onClick={() => void signOut()} title="Выйти" aria-label="Выйти">
            <LogOut size={19} />
          </button>
        </header>
        <Outlet />
      </div>
    </div>
  )
}
