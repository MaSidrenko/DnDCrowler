import { EyeOff, Flag, ShieldCheck, UserRound, UserX, UsersRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getAdminDashboard, searchModerationActions, type AdminDashboard, type ModerationAction } from '../../api/admin'
import { AdminNav } from '../../components/AdminNav'
import { adminDateTime, moderationActionLabel } from '../../lib/admin'
import { getErrorMessage } from '../../lib/errors'

export function AdminDashboardPage() {
  const [dashboard, setDashboard] = useState<AdminDashboard | null>(null)
  const [actions, setActions] = useState<ModerationAction[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    Promise.all([
      getAdminDashboard(controller.signal),
      searchModerationActions({ page: 0, size: 5 }, controller.signal),
    ]).then(([summary, actionPage]) => {
      setDashboard(summary)
      setActions(actionPage.content)
    }).catch((requestError: unknown) => {
      if (requestError instanceof DOMException && requestError.name === 'AbortError') return
      setError(getErrorMessage(requestError, 'Не удалось загрузить административную сводку.'))
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false)
    })
    return () => controller.abort()
  }, [])

  return (
    <main className="workspace-page admin-page">
      <header className="workspace-heading"><div><span className="eyebrow">Администрирование</span><h1>Сводка системы</h1><p>Состояние аккаунтов, кампаний и последние действия модераторов.</p></div><span className="status-badge"><ShieldCheck size={15} /> Режим администратора</span></header>
      <AdminNav />
      {loading && <div className="workspace-state" role="status">Загружаем сводку...</div>}
      {!loading && error && <div className="workspace-state" role="alert"><h2>Сводка недоступна</h2><p>{error}</p></div>}
      {!loading && dashboard && <>
        <section className="admin-metrics" aria-label="Показатели системы">
          <Link to="/admin/users"><UsersRound size={20} /><span>Всего пользователей</span><strong>{dashboard.totalUsers}</strong></Link>
          <Link to="/admin/users?status=ACTIVE"><UserRound size={20} /><span>Активные</span><strong>{dashboard.activeUsers}</strong></Link>
          <Link to="/admin/users?status=BLOCKED"><UserX size={20} /><span>Заблокированные</span><strong>{dashboard.blockedUsers}</strong></Link>
          <Link to="/admin/campaigns"><Flag size={20} /><span>Всего кампаний</span><strong>{dashboard.totalCampaigns}</strong></Link>
          <Link to="/admin/campaigns?moderationStatus=VISIBLE"><ShieldCheck size={20} /><span>Показываются</span><strong>{dashboard.visibleCampaigns}</strong></Link>
          <Link to="/admin/campaigns?moderationStatus=HIDDEN"><EyeOff size={20} /><span>Скрытые</span><strong>{dashboard.hiddenCampaigns}</strong></Link>
        </section>
        <section className="admin-section" aria-labelledby="recent-actions-title">
          <div className="section-heading"><h2 id="recent-actions-title">Последние действия</h2><p>Недавние изменения, выполненные администраторами.</p></div>
          {actions.length === 0 ? <p className="admin-empty">Действий модерации пока нет.</p> : <div className="audit-list">{actions.map((action) => <Link key={action.id} to={`/admin/actions?targetId=${action.targetId}&targetType=${action.targetType}`}><span>{moderationActionLabel(action.actionType)}</span><strong>#{action.targetId}</strong><small>{adminDateTime(action.createdAt)} · администратор #{action.adminId}</small></Link>)}</div>}
        </section>
      </>}
    </main>
  )
}
