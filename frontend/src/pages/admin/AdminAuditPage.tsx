import { ClipboardList, Search } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { searchModerationActions, type ModerationAction, type ModerationActionType, type ModerationTargetType, type PageResponse } from '../../api/admin'
import { AdminNav } from '../../components/AdminNav'
import { Pagination } from '../../components/Pagination'
import { adminDateTime, moderationActionLabel, targetTypeLabel } from '../../lib/admin'
import { getErrorMessage } from '../../lib/errors'

interface AuditFilters { adminId: string, targetId: string, targetType: ModerationTargetType | '', actionType: ModerationActionType | '' }

export function AdminAuditPage() {
  const [searchParams] = useSearchParams()
  const initialTargetType = searchParams.get('targetType') === 'USER' ? 'USER' : searchParams.get('targetType') === 'CAMPAIGN' ? 'CAMPAIGN' : ''
  const initial: AuditFilters = { adminId: '', targetId: searchParams.get('targetId') ?? '', targetType: initialTargetType, actionType: '' }
  const [draft, setDraft] = useState(initial)
  const [filters, setFilters] = useState(initial)
  const [page, setPage] = useState(0)
  const [result, setResult] = useState<PageResponse<ModerationAction> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    searchModerationActions({ adminId: filters.adminId ? Number(filters.adminId) : undefined, targetId: filters.targetId ? Number(filters.targetId) : undefined, targetType: filters.targetType || undefined, actionType: filters.actionType || undefined, page, size: 20 }, controller.signal)
      .then(setResult).catch((requestError: unknown) => {
        if (requestError instanceof DOMException && requestError.name === 'AbortError') return
        setError(getErrorMessage(requestError, 'Не удалось загрузить журнал.'))
      }).finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [filters, page])

  function applyFilters(event: FormEvent<HTMLFormElement>) { event.preventDefault(); setLoading(true); setError(null); setPage(0); setFilters({ ...draft }) }
  function changePage(nextPage: number) { setLoading(true); setError(null); setPage(nextPage) }

  return <main className="workspace-page admin-page">
    <header className="workspace-heading"><div><span className="eyebrow">Администрирование</span><h1>Журнал модерации</h1><p>Неизменяемая история административных действий и причин.</p></div>{result && <span className="result-count">Записей: {result.totalElements}</span>}</header>
    <AdminNav />
    <form className="admin-filters audit-filters" onSubmit={applyFilters}>
      <div className="field-group"><label htmlFor="audit-admin">ID администратора</label><input id="audit-admin" type="number" min="1" value={draft.adminId} onChange={(event) => setDraft({ ...draft, adminId: event.target.value })} /></div>
      <div className="field-group"><label htmlFor="audit-target">ID объекта</label><div className="input-with-actions"><Search size={17} /><input id="audit-target" type="number" min="1" value={draft.targetId} onChange={(event) => setDraft({ ...draft, targetId: event.target.value })} /></div></div>
      <div className="field-group"><label htmlFor="audit-target-type">Объект</label><select id="audit-target-type" value={draft.targetType} onChange={(event) => setDraft({ ...draft, targetType: event.target.value as ModerationTargetType | '' })}><option value="">Все</option><option value="USER">Пользователь</option><option value="CAMPAIGN">Кампания</option></select></div>
      <div className="field-group"><label htmlFor="audit-action">Действие</label><select id="audit-action" value={draft.actionType} onChange={(event) => setDraft({ ...draft, actionType: event.target.value as ModerationActionType | '' })}><option value="">Все</option><option value="USER_BLOCKED">Блокировка пользователя</option><option value="USER_UNBLOCKED">Разблокировка пользователя</option><option value="CAMPAIGN_HIDDEN">Скрытие кампании</option><option value="CAMPAIGN_RESTORED">Восстановление кампании</option></select></div>
      <button className="primary-button" type="submit">Применить</button>
    </form>
    {loading && <div className="workspace-state" role="status">Загружаем журнал...</div>}
    {!loading && error && <div className="workspace-state" role="alert"><h2>Журнал недоступен</h2><p>{error}</p></div>}
    {!loading && !error && result && result.content.length === 0 && <div className="workspace-state empty-state"><ClipboardList size={28} /><h2>Записей нет</h2><p>По выбранным параметрам действия не найдены.</p></div>}
    {!loading && !error && result && result.content.length > 0 && <>
      <div className="admin-table-wrap"><table className="admin-table audit-table"><thead><tr><th>Действие</th><th>Объект</th><th>Администратор</th><th>Причина</th><th>Время</th></tr></thead><tbody>{result.content.map((action) => <tr key={action.id}><td data-label="Действие"><strong>{moderationActionLabel(action.actionType)}</strong></td><td data-label="Объект"><Link to={action.targetType === 'USER' ? `/admin/users/${action.targetId}` : `/admin/campaigns/${action.targetId}`}>{targetTypeLabel(action.targetType)} #{action.targetId}</Link></td><td data-label="Администратор"><Link to={`/admin/users/${action.adminId}`}>#{action.adminId}</Link></td><td data-label="Причина" className="reason-cell">{action.reason}</td><td data-label="Время">{adminDateTime(action.createdAt)}</td></tr>)}</tbody></table></div>
      <Pagination page={result.page} totalPages={result.totalPages} totalElements={result.totalElements} onChange={changePage} />
    </>}
  </main>
}
