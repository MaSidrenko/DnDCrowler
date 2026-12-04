import { CircleUserRound, ClipboardList, Flag, LayoutDashboard, LogOut, Shield, UsersRound } from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { Brand } from '../components/Brand'
import { UserAvatar } from '../components/UserAvatar'
import { ThemeToggle } from '../components/ThemeToggle'

export function AppLayout() {
  const { user, signOut } = useAuth()

  return (
    <div className="app-shell">
      <aside className="app-sidebar">
        <Brand />
        <nav className="main-nav" aria-label="Основная навигация">
          <NavLink to="/dashboard"><LayoutDashboard size={19} /> Обзор</NavLink>
          <NavLink to="/characters"><UsersRound size={19} /> Персонажи</NavLink>
          <NavLink to="/campaigns"><Flag size={19} /> Кампании</NavLink>
          <NavLink to="/applications"><ClipboardList size={19} /> Заявки</NavLink>
          <NavLink to="/profile"><CircleUserRound size={19} /> Профиль</NavLink>
          {user?.role === 'ADMIN' && <NavLink className="nav-role" to="/admin"><Shield size={17} /> Администрирование</NavLink>}
        </nav>
        <ThemeToggle className="sidebar-theme-toggle" />
        <div className="sidebar-account">
          {user && <UserAvatar name={user.userName} />}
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
          <div className="mobile-header-actions"><ThemeToggle />{user && <NavLink className="mobile-avatar-link" to="/profile" title="Профиль" aria-label="Открыть профиль"><UserAvatar name={user.userName} size="small" /></NavLink>}{user?.role === 'ADMIN' && <NavLink className="icon-button" to="/admin" title="Администрирование" aria-label="Администрирование"><Shield size={18} /></NavLink>}<button className="icon-button" type="button" onClick={() => void signOut()} title="Выйти" aria-label="Выйти"><LogOut size={19} /></button></div>
        </header>
        <Outlet />
        <nav className="mobile-nav" aria-label="Мобильная навигация">
          <NavLink to="/dashboard"><LayoutDashboard size={19} /><span>Обзор</span></NavLink>
          <NavLink to="/characters"><UsersRound size={19} /><span>Персонажи</span></NavLink>
          <NavLink to="/campaigns"><Flag size={19} /><span>Кампании</span></NavLink>
          <NavLink to="/applications"><ClipboardList size={19} /><span>Заявки</span></NavLink>
          <NavLink to="/profile"><CircleUserRound size={19} /><span>Профиль</span></NavLink>
        </nav>
      </div>
    </div>
  )
}
