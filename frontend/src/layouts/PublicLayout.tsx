import { Flag, Home, LogIn, UsersRound } from 'lucide-react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { Brand } from '../components/Brand'
import { UserAvatar } from '../components/UserAvatar'
import { ThemeToggle } from '../components/ThemeToggle'

export function PublicLayout() {
  const { status, user } = useAuth()

  return (
    <div className="public-shell">
      <header className="public-header">
        <div className="public-header-inner">
          <Brand />
          <nav className="public-nav" aria-label="Публичная навигация">
            <NavLink to="/" end>Главная</NavLink>
            <NavLink to="/campaigns">Кампании</NavLink>
            <NavLink to="/characters/public">Персонажи</NavLink>
          </nav>
          <div className="public-account-actions">
            <ThemeToggle />
            {status === 'authenticated' && user ? (
              <Link className="secondary-button compact-button" to="/dashboard"><UserAvatar name={user.userName} size="small" /> {user.userName}</Link>
            ) : status === 'anonymous' ? (
              <>
                <Link className="text-link-button" to="/login"><LogIn size={17} /> Войти</Link>
                <Link className="primary-button compact-button" to="/register">Регистрация</Link>
              </>
            ) : <span className="header-session-loading">Сессия...</span>}
          </div>
        </div>
      </header>
      <Outlet />
      <nav className="public-mobile-nav" aria-label="Мобильная публичная навигация">
        <NavLink to="/" end>
          <Home size={20} />
          <span>Главная</span>
        </NavLink>
        <NavLink to="/campaigns">
          <Flag size={20} />
          <span>Кампании</span>
        </NavLink>
        <NavLink to="/characters/public">
          <UsersRound size={20} />
          <span>Персонажи</span>
        </NavLink>
      </nav>
    </div>
  )
}
