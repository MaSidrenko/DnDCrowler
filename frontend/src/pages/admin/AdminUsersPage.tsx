import { Search, UserX } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { searchAdminUsers, type AdminUser, type PageResponse, type UserStatus } from '../../api/admin'
import type { UserRole } from '../../api/auth'
import { AdminNav } from '../../components/AdminNav'
import { Pagination } from '../../components/Pagination'
import { adminDateTime, userStatusLabel } from '../../lib/admin'
import { getErrorMessage } from '../../lib/errors'

interface UserFilters { query: string, status: UserStatus | '', role: UserRole | '' }

export function AdminUsersPage() {
  const [searchParams] = useSearchParams()
  const initialStatus = searchParams.get('status') === 'BLOCKED' ? 'BLOCKED' : searchParams.get('status') === 'ACTIVE' ? 'ACTIVE' : ''
  const [draft, setDraft] = useState<UserFilters>({ query: '', status: initialStatus, role: '' })
  const [filters, setFilters] = useState<UserFilters>(draft)
  const [page, setPage] = useState(0)
  const [result, setResult] = useState<PageResponse<AdminUser> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    searchAdminUsers({ query: filters.query || undefined, status: filters.status || undefined, role: filters.role || undefined, page, size: 20 }, controller.signal)
      .then(setResult)
      .catch((requestError: unknown) => {
        if (requestError instanceof DOMException && requestError.name === 'AbortError') return
        setError(getErrorMessage(requestError, 'Не удалось загрузить пользователей.'))
      }).finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [filters, page])

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setError(null)
    setPage(0)
    setFilters({ ...draft })
  }

  function changePage(nextPage: number) {
    setLoading(true)
    setError(null)
    setPage(nextPage)
  }

  return <main className="workspace-page admin-page">
    <header className="workspace-heading"><div><span className="eyebrow">Администрирование</span><h1>Пользователи</h1><p>Поиск аккаунтов и управление доступом к платформе.</p></div>{result && <span className="result-count">Найдено: {result.totalElements}</span>}</header>
    <AdminNav />
    <form className="admin-filters" onSubmit={applyFilters}>
      <div className="field-group admin-search"><label htmlFor="admin-user-query">Имя или email</label><div className="input-with-actions"><Search size={17} /><input id="admin-user-query" value={draft.query} onChange={(event) => setDraft({ ...draft, query: event.target.value })} placeholder="Поиск пользователя" /></div></div>
      <div className="field-group"><label htmlFor="admin-user-status">Статус</label><select id="admin-user-status" value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as UserStatus | '' })}><option value="">Все</option><option value="ACTIVE">Активные</option><option value="BLOCKED">Заблокированные</option></select></div>
      <div className="field-group"><label htmlFor="admin-user-role">Роль</label><select id="admin-user-role" value={draft.role} onChange={(event) => setDraft({ ...draft, role: event.target.value as UserRole | '' })}><option value="">Все</option><option value="USER">Пользователь</option><option value="ADMIN">Администратор</option></select></div>
      <button className="primary-button" type="submit">Применить</button>
    </form>
    {loading && <div className="workspace-state" role="status">Загружаем пользователей...</div>}
    {!loading && error && <div className="workspace-state" role="alert"><h2>Пользователи недоступны</h2><p>{error}</p></div>}
    {!loading && !error && result && result.content.length === 0 && <div className="workspace-state empty-state"><UserX size={28} /><h2>Ничего не найдено</h2><p>Измените параметры поиска.</p></div>}
    {!loading && !error && result && result.content.length > 0 && <>
      <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Пользователь</th><th>Роль</th><th>Статус</th><th>Email</th><th>Создан</th></tr></thead><tbody>{result.content.map((user) => <tr key={user.id}><td data-label="Пользователь"><Link to={`/admin/users/${user.id}`}><strong>{user.username}</strong><small>#{user.id}</small></Link></td><td data-label="Роль">{user.role === 'ADMIN' ? 'Администратор' : 'Пользователь'}</td><td data-label="Статус"><span className={`admin-status ${user.accountStatus.toLowerCase()}`}>{userStatusLabel(user.accountStatus)}</span></td><td data-label="Email">{user.email}</td><td data-label="Создан">{adminDateTime(user.createdAt)}</td></tr>)}</tbody></table></div>
      <Pagination page={result.page} totalPages={result.totalPages} totalElements={result.totalElements} onChange={changePage} />
    </>}
  </main>
}
