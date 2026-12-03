import { Flag, Search } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { searchAdminCampaigns, type AdminCampaign, type CampaignModerationStatus, type PageResponse } from '../../api/admin'
import type { CampaignStatus } from '../../api/campaigns'
import { AdminNav } from '../../components/AdminNav'
import { Pagination } from '../../components/Pagination'
import { adminDateTime, moderationStatusLabel } from '../../lib/admin'
import { campaignStatusLabel } from '../../lib/campaigns'
import { getErrorMessage } from '../../lib/errors'

interface CampaignFilters { query: string, moderationStatus: CampaignModerationStatus | '', campaignStatus: CampaignStatus | '' }

export function AdminCampaignsPage() {
  const [searchParams] = useSearchParams()
  const initialModeration = searchParams.get('moderationStatus') === 'HIDDEN' ? 'HIDDEN' : searchParams.get('moderationStatus') === 'VISIBLE' ? 'VISIBLE' : ''
  const [draft, setDraft] = useState<CampaignFilters>({ query: '', moderationStatus: initialModeration, campaignStatus: '' })
  const [filters, setFilters] = useState<CampaignFilters>(draft)
  const [page, setPage] = useState(0)
  const [result, setResult] = useState<PageResponse<AdminCampaign> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    searchAdminCampaigns({ query: filters.query || undefined, moderationStatus: filters.moderationStatus || undefined, campaignStatus: filters.campaignStatus || undefined, page, size: 20 }, controller.signal)
      .then(setResult)
      .catch((requestError: unknown) => {
        if (requestError instanceof DOMException && requestError.name === 'AbortError') return
        setError(getErrorMessage(requestError, 'Не удалось загрузить кампании.'))
      }).finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [filters, page])

  function applyFilters(event: FormEvent<HTMLFormElement>) { event.preventDefault(); setLoading(true); setError(null); setPage(0); setFilters({ ...draft }) }
  function changePage(nextPage: number) { setLoading(true); setError(null); setPage(nextPage) }

  return <main className="workspace-page admin-page">
    <header className="workspace-heading"><div><span className="eyebrow">Администрирование</span><h1>Кампании</h1><p>Проверка опубликованных игр и управление их видимостью.</p></div>{result && <span className="result-count">Найдено: {result.totalElements}</span>}</header>
    <AdminNav />
    <form className="admin-filters" onSubmit={applyFilters}>
      <div className="field-group admin-search"><label htmlFor="admin-campaign-query">Название</label><div className="input-with-actions"><Search size={17} /><input id="admin-campaign-query" value={draft.query} onChange={(event) => setDraft({ ...draft, query: event.target.value })} placeholder="Поиск кампании" /></div></div>
      <div className="field-group"><label htmlFor="admin-moderation-status">Видимость</label><select id="admin-moderation-status" value={draft.moderationStatus} onChange={(event) => setDraft({ ...draft, moderationStatus: event.target.value as CampaignModerationStatus | '' })}><option value="">Все</option><option value="VISIBLE">Показываются</option><option value="HIDDEN">Скрытые</option></select></div>
      <div className="field-group"><label htmlFor="admin-campaign-status">Статус игры</label><select id="admin-campaign-status" value={draft.campaignStatus} onChange={(event) => setDraft({ ...draft, campaignStatus: event.target.value as CampaignStatus | '' })}><option value="">Все</option><option value="DRAFT">Черновик</option><option value="RECRUITING">Идёт набор</option><option value="FULL">Группа собрана</option><option value="IN_PROGRESS">Игра идёт</option><option value="COMPLETED">Завершена</option><option value="CANCELLED">Отменена</option></select></div>
      <button className="primary-button" type="submit">Применить</button>
    </form>
    {loading && <div className="workspace-state" role="status">Загружаем кампании...</div>}
    {!loading && error && <div className="workspace-state" role="alert"><h2>Кампании недоступны</h2><p>{error}</p></div>}
    {!loading && !error && result && result.content.length === 0 && <div className="workspace-state empty-state"><Flag size={28} /><h2>Ничего не найдено</h2><p>Измените параметры поиска.</p></div>}
    {!loading && !error && result && result.content.length > 0 && <>
      <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Кампания</th><th>Мастер</th><th>Статус</th><th>Видимость</th><th>Обновлена</th></tr></thead><tbody>{result.content.map((campaign) => <tr key={campaign.id}><td data-label="Кампания"><Link to={`/admin/campaigns/${campaign.id}`}><strong>{campaign.name}</strong><small>#{campaign.id}</small></Link></td><td data-label="Мастер"><Link to={`/admin/users/${campaign.gameMasterId}`}>#{campaign.gameMasterId}</Link></td><td data-label="Статус">{campaignStatusLabel(campaign.status)}</td><td data-label="Видимость"><span className={`admin-status ${campaign.moderationStatus.toLowerCase()}`}>{moderationStatusLabel(campaign.moderationStatus)}</span></td><td data-label="Обновлена">{adminDateTime(campaign.updatedAt)}</td></tr>)}</tbody></table></div>
      <Pagination page={result.page} totalPages={result.totalPages} totalElements={result.totalElements} onChange={changePage} />
    </>}
  </main>
}
