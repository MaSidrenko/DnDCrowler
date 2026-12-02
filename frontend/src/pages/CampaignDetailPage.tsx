import { ArrowLeft, CalendarDays, Clock3, MapPin, Signal, UsersRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getPublicCampaign, type Campaign } from '../api/campaigns'
import { CampaignApplicationPanel } from '../components/CampaignApplicationPanel'
import { campaignFormatLabel, campaignLevelLabel, campaignScheduleLabel, campaignStatusLabel, campaignTimeZoneLabel } from '../lib/campaigns'
import { getErrorMessage } from '../lib/errors'

export function CampaignDetailPage() {
  const campaignId = Number(useParams().campaignId)
  const invalidCampaignId = !Number.isInteger(campaignId) || campaignId <= 0
  const [campaign, setCampaign] = useState<Campaign | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (invalidCampaignId) return

    const controller = new AbortController()
    // oxlint-disable-next-line react/set-state-in-effect -- synchronizes the view with the requested campaign
    setLoading(true)
    setError(null)
    setCampaign(null)
    getPublicCampaign(campaignId, controller.signal)
      .then(setCampaign)
      .catch((requestError: unknown) => {
        if (requestError instanceof DOMException && requestError.name === 'AbortError') return
        setError(getErrorMessage(requestError, 'Не удалось загрузить кампанию.'))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [campaignId, invalidCampaignId])

  if (invalidCampaignId) {
    return (
      <main className="campaign-detail-page">
        <Link className="back-link" to="/campaigns"><ArrowLeft size={17} /> К кампаниям</Link>
        <section className="catalog-state" role="alert"><h1>Кампания недоступна</h1><p>Некорректный идентификатор кампании.</p></section>
      </main>
    )
  }

  if (loading) {
    return <main className="campaign-detail-page"><div className="detail-loading" role="status">Загружаем кампанию...</div></main>
  }

  if (error || !campaign) {
    return (
      <main className="campaign-detail-page">
        <Link className="back-link" to="/campaigns"><ArrowLeft size={17} /> К кампаниям</Link>
        <section className="catalog-state" role="alert"><h1>Кампания недоступна</h1><p>{error}</p></section>
      </main>
    )
  }

  return (
    <main className="campaign-detail-page">
      <Link className="back-link" to="/campaigns"><ArrowLeft size={17} /> К кампаниям</Link>
      <header className="campaign-detail-heading">
        <div className="campaign-detail-title">
          <span className="status-badge"><Signal size={15} /> {campaignStatusLabel(campaign.status)}</span>
          <h1>{campaign.name}</h1>
          <p>{campaign.description}</p>
        </div>
        <dl className="campaign-facts">
          <div><dt><MapPin size={17} /> Формат</dt><dd>{campaignFormatLabel(campaign.format)}</dd></div>
          <div><dt><UsersRound size={17} /> Размер группы</dt><dd>До {campaign.maxPlayerCount} игроков</dd></div>
          <div><dt>Уровни персонажей</dt><dd>{campaignLevelLabel(campaign.minLevel, campaign.maxLevel)}</dd></div>
        </dl>
      </header>

      <div className="campaign-detail-grid">
        <section className="detail-section">
          <span className="section-icon"><CalendarDays size={20} /></span>
          <div><h2>Расписание</h2><p>{campaignScheduleLabel(campaign.schedule)}</p></div>
        </section>
        <section className="detail-section">
          <span className="section-icon"><Clock3 size={20} /></span>
          <div><h2>Часовой пояс</h2><p>{campaignTimeZoneLabel(campaign.schedule.timeZone)}</p></div>
        </section>
      </div>

      <section className="requirements-section">
        <h2>Требования к участникам</h2>
        <p>{campaign.requirements || 'Особых требований нет.'}</p>
      </section>
      <CampaignApplicationPanel campaign={campaign} />
    </main>
  )
}
