import { Outlet } from 'react-router-dom'
import { Brand } from '../components/Brand'
import { ThemeToggle } from '../components/ThemeToggle'

export function AuthLayout() {
  return (
    <main className="auth-layout">
      <aside className="auth-context" aria-label="О PartyForge">
        <Brand />
        <div className="auth-context-copy">
          <span className="eyebrow">Площадка для настольных приключений</span>
          <h1>От листа персонажа до первой игровой сессии.</h1>
          <p>Создавайте героев, находите кампании и собирайте партию в одном месте.</p>
        </div>
      </aside>
      <section className="auth-workspace">
        <ThemeToggle className="auth-theme-toggle" />
        <div className="auth-mobile-brand"><Brand /></div>
        <Outlet />
      </section>
    </main>
  )
}
