import { LogIn, UserRound } from 'lucide-react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { Brand } from '../components/Brand'

export function PublicLayout() {
  const { status, user } = useAuth()

  return (
    <div className="public-shell">
      <header className="public-header">
        <div className="public-header-inner">
          <Brand />
          <nav className="public-nav" aria-label="Публичная навигация">
            <NavLink to="/campaigns">Кампании</NavLink>
          </nav>
          <div className="public-account-actions">
            {status === 'authenticated' && user ? (
              <Link className="secondary-button compact-button" to="/"><UserRound size={17} /> {user.userName}</Link>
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
    </div>
  )
}
