import {
  CircleUserRound,
  ClipboardList,
  Flag,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Shield,
  UsersRound,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { Brand } from './Brand'
import { ThemeToggle } from './ThemeToggle'
import { UserAvatar } from './UserAvatar'

export function SiteHeader() {
  const { status, user, signOut } = useAuth()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)

  const charactersPath = user ? '/characters' : '/characters/public'

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Brand />

        <button
          className="icon-button site-menu-toggle"
          type="button"
          aria-label={menuOpen ? 'Закрыть меню' : 'Открыть меню'}
          aria-expanded={menuOpen}
          aria-controls="site-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>

        <nav
          className={`site-nav${menuOpen ? ' is-open' : ''}`}
          id="site-navigation"
          aria-label="Основная навигация"
          onClick={() => setMenuOpen(false)}
        >
          <NavLink to="/" end><Home size={17} /> Главная</NavLink>
          {user && <NavLink to="/dashboard"><LayoutDashboard size={17} /> Обзор</NavLink>}
          <NavLink
            to="/campaigns"
            className={({ isActive }) => isActive || location.pathname.startsWith('/campaign-management') ? 'active' : undefined}
          >
            <Flag size={17} /> Кампании
          </NavLink>
          <NavLink
            to={charactersPath}
            className={() => location.pathname.startsWith('/characters') ? 'active' : undefined}
          >
            <UsersRound size={17} /> Персонажи
          </NavLink>
          {user && <NavLink to="/applications"><ClipboardList size={17} /> Заявки</NavLink>}
          {user?.role === 'ADMIN' && <NavLink className="admin-nav-link" to="/admin"><Shield size={16} /> Администрирование</NavLink>}
        </nav>

        <div className="site-account-actions">
          <ThemeToggle />
          {status === 'authenticated' && user ? (
            <>
              <Link className="site-profile-link" to="/profile" title="Открыть профиль">
                <UserAvatar name={user.userName} size="small" />
                <span>{user.userName}</span>
                <CircleUserRound className="profile-link-icon" size={16} />
              </Link>
              <button
                className="icon-button"
                type="button"
                onClick={() => void signOut()}
                title="Выйти"
                aria-label="Выйти"
              >
                <LogOut size={18} />
              </button>
            </>
          ) : status === 'anonymous' ? (
            <>
              <Link className="text-link-button header-login-link" to="/login"><LogIn size={17} /><span>Войти</span></Link>
              <Link className="primary-button compact-button header-register-link" to="/register">Регистрация</Link>
            </>
          ) : (
            <span className="header-session-loading">Сессия...</span>
          )}
        </div>
      </div>
    </header>
  )
}
