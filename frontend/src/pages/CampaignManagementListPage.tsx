import { ClipboardCheck, Plus, Settings2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getMyCampaigns, type Campaign } from '../api/campaigns'
import { campaignFormatLabel, campaignStatusLabel } from '../lib/campaigns'
import { getErrorMessage } from '../lib/errors'

export function CampaignManagementListPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    getMyCampaigns(controller.signal)
      .then(setCampaigns)
      .catch((requestError: unknown) => {
        if (requestError instanceof DOMException && requestError.name === 'AbortError') return
        setError(getErrorMessage(requestError, 'Не удалось загрузить кампании.'))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [])

  return (
    <main className="workspace-page">
      <header className="workspace-heading"><div><span className="eyebrow">Кабинет мастера</span><h1>Управление кампаниями</h1><p>Создавайте игровые группы, ведите набор и управляйте составом.</p></div><div className="heading-actions"><Link className="secondary-button" to="/applications">Мои заявки</Link><Link className="primary-button" to="/campaign-management/new"><Plus size={17} /> Новая кампания</Link></div></header>
      {loading && <div className="workspace-state" role="status">Загружаем кампании...</div>}
      {!loading && error && <div className="workspace-state" role="alert"><h2>Кампании недоступны</h2><p>{error}</p></div>}
      {!loading && !error && campaigns.length === 0 && <div className="workspace-state empty-state"><ClipboardCheck size={30} /><h2>Вы пока не ведёте кампании</h2><p>Создайте черновик, настройте расписание и откройте набор игроков.</p><Link className="primary-button" to="/campaign-management/new"><Plus size={17} /> Создать кампанию</Link></div>}
      {!loading && !error && campaigns.length > 0 && <div className="managed-campaign-list">{campaigns.map((campaign) => <article className="managed-campaign-row" key={campaign.id}><div><span>{campaignStatusLabel(campaign.status)}</span><h2>{campaign.name}</h2><p>{campaignFormatLabel(campaign.format)} · уровни {campaign.minLevel}–{campaign.maxLevel} · до {campaign.maxPlayerCount} игроков</p></div><Link className="secondary-button compact-button" to={`/campaign-management/${campaign.id}`}><Settings2 size={16} /> Управлять</Link></article>)}</div>}
    </main>
  )
}
