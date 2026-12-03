import { ArrowLeft, Ban, CheckCircle2, Mail, Shield, UserRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getAdminUser, moderateAdminUser, type AdminUser } from '../../api/admin'
import { useAuth } from '../../auth/useAuth'
import { AdminNav } from '../../components/AdminNav'
import { ModerationReasonDialog } from '../../components/ModerationReasonDialog'
import { adminDateTime, userStatusLabel } from '../../lib/admin'
import { getErrorMessage } from '../../lib/errors'

export function AdminUserDetailPage() {
  const userId = Number(useParams().userId)
  const validUserId = Number.isInteger(userId) && userId > 0
  const { user: currentUser } = useAuth()
  const [target, setTarget] = useState<AdminUser | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(validUserId)
  const [error, setError] = useState<string | null>(validUserId ? null : 'Некорректный идентификатор пользователя.')

  useEffect(() => {
    if (!validUserId) return
    const controller = new AbortController()
    getAdminUser(userId, controller.signal).then(setTarget).catch((requestError: unknown) => {
      if (requestError instanceof DOMException && requestError.name === 'AbortError') return
      setError(getErrorMessage(requestError, 'Не удалось загрузить пользователя.'))
    }).finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [userId, validUserId])

  async function moderate(reason: string) {
    if (!target) return
    setBusy(true)
    setError(null)
    try {
      const action = target.accountStatus === 'ACTIVE' ? 'block' : 'unblock'
      setTarget(await moderateAdminUser(target.id, action, reason))
      setDialogOpen(false)
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Не удалось изменить состояние аккаунта.'))
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <main className="workspace-page"><div className="workspace-state" role="status">Загружаем пользователя...</div></main>
  if (!target) return <main className="workspace-page"><Link className="back-link" to="/admin/users"><ArrowLeft size={17} /> К пользователям</Link><div className="workspace-state" role="alert"><h1>Пользователь недоступен</h1><p>{error}</p></div></main>
  const canModerate = target.role !== 'ADMIN' && target.id !== currentUser?.userId

  return <main className="workspace-page admin-page">
    <header className="admin-detail-heading"><div><Link className="back-link" to="/admin/users"><ArrowLeft size={17} /> К пользователям</Link><span className="eyebrow">Пользователь #{target.id}</span><h1>{target.username}</h1><p>{target.email}</p></div>{canModerate && <button className={target.accountStatus === 'ACTIVE' ? 'secondary-button danger-button' : 'primary-button'} type="button" onClick={() => setDialogOpen(true)}>{target.accountStatus === 'ACTIVE' ? <><Ban size={17} /> Заблокировать</> : <><CheckCircle2 size={17} /> Разблокировать</>}</button>}</header>
    <AdminNav />
    {error && <div className="notice error" role="alert">{error}</div>}
    <section className="admin-detail-grid" aria-label="Данные пользователя">
      <div><UserRound size={18} /><span>Статус</span><strong>{userStatusLabel(target.accountStatus)}</strong></div>
      <div><Shield size={18} /><span>Роль</span><strong>{target.role === 'ADMIN' ? 'Администратор' : 'Пользователь'}</strong></div>
      <div><Mail size={18} /><span>Email</span><strong>{target.emailVerifiedAt ? 'Подтверждён' : 'Не подтверждён'}</strong></div>
      <div><span>Создан</span><strong>{adminDateTime(target.createdAt)}</strong></div>
      <div><span>Обновлён</span><strong>{adminDateTime(target.updatedAt)}</strong></div>
      <div><span>Блокировка</span><strong>{adminDateTime(target.blockedAt)}</strong></div>
    </section>
    {target.accountStatus === 'BLOCKED' && <section className="moderation-record"><h2>Причина блокировки</h2><p>{target.moderationReason}</p></section>}
    {!canModerate && <div className="notice admin-protected-notice">Административные аккаунты и собственный аккаунт защищены от модерации.</div>}
    {dialogOpen && <ModerationReasonDialog title={target.accountStatus === 'ACTIVE' ? 'Заблокировать пользователя' : 'Разблокировать пользователя'} description="Причина будет сохранена в журнале модерации." actionLabel={target.accountStatus === 'ACTIVE' ? 'Заблокировать' : 'Разблокировать'} busy={busy} onCancel={() => setDialogOpen(false)} onConfirm={(reason) => void moderate(reason)} />}
  </main>
}
