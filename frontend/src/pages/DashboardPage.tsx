import { Check, Mail, ShieldCheck, UserRound } from 'lucide-react'
import { useAuth } from '../auth/useAuth'

export function DashboardPage() {
  const { user } = useAuth()

  return (
    <main className="dashboard-page">
      <header className="page-heading">
        <div>
          <span className="eyebrow">Обзор аккаунта</span>
          <h1>Здравствуйте, {user?.userName}</h1>
          <p>Ваш аккаунт готов к новым персонажам и кампаниям.</p>
        </div>
        <span className="status-badge"><Check size={16} /> Активен</span>
      </header>
      <section className="account-summary" aria-labelledby="account-title">
        <div className="section-heading">
          <h2 id="account-title">Текущая сессия</h2>
          <p>Контактные данные и уровень доступа.</p>
        </div>
        <dl className="summary-list">
          <div><dt><UserRound size={18} /> Пользователь</dt><dd>{user?.userName}</dd></div>
          <div><dt><Mail size={18} /> Email</dt><dd>{user?.email}</dd></div>
          <div><dt><ShieldCheck size={18} /> Роль</dt><dd>{user?.role === 'ADMIN' ? 'Администратор' : 'Пользователь'}</dd></div>
        </dl>
      </section>
    </main>
  )
}
