import { ArrowLeft, Eye, EyeOff, Flag, UserRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getAdminCampaign, moderateAdminCampaign, type AdminCampaign } from '../../api/admin'
import { AdminNav } from '../../components/AdminNav'
import { ModerationReasonDialog } from '../../components/ModerationReasonDialog'
import { adminDateTime, moderationStatusLabel } from '../../lib/admin'
import { campaignFormatLabel, campaignLevelLabel, campaignScheduleLabel, campaignStatusLabel } from '../../lib/campaigns'
import { getErrorMessage } from '../../lib/errors'

export function AdminCampaignDetailPage() {
  const campaignId = Number(useParams().campaignId)
  const validCampaignId = Number.isInteger(campaignId) && campaignId > 0
  const [campaign, setCampaign] = useState<AdminCampaign | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(validCampaignId)
  const [error, setError] = useState<string | null>(validCampaignId ? null : 'Некорректный идентификатор кампании.')

  useEffect(() => {
    if (!validCampaignId) return
    const controller = new AbortController()
    getAdminCampaign(campaignId, controller.signal).then(setCampaign).catch((requestError: unknown) => {
      if (requestError instanceof DOMException && requestError.name === 'AbortError') return
      setError(getErrorMessage(requestError, 'Не удалось загрузить кампанию.'))
    }).finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [campaignId, validCampaignId])

  async function moderate(reason: string) {
    if (!campaign) return
    setBusy(true)
    setError(null)
    try {
      const action = campaign.moderationStatus === 'VISIBLE' ? 'hide' : 'restore'
      setCampaign(await moderateAdminCampaign(campaign.id, action, reason))
      setDialogOpen(false)
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Не удалось изменить видимость кампании.'))
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <main className="workspace-page"><div className="workspace-state" role="status">Загружаем кампанию...</div></main>
  if (!campaign) return <main className="workspace-page"><Link className="back-link" to="/admin/campaigns"><ArrowLeft size={17} /> К кампаниям</Link><div className="workspace-state" role="alert"><h1>Кампания недоступна</h1><p>{error}</p></div></main>

  return <main className="workspace-page admin-page">
    <header className="admin-detail-heading"><div><Link className="back-link" to="/admin/campaigns"><ArrowLeft size={17} /> К кампаниям</Link><span className="eyebrow">Кампания #{campaign.id}</span><h1>{campaign.name}</h1><p>{campaignStatusLabel(campaign.status)} · {moderationStatusLabel(campaign.moderationStatus)}</p></div><button className={campaign.moderationStatus === 'VISIBLE' ? 'secondary-button danger-button' : 'primary-button'} type="button" onClick={() => setDialogOpen(true)}>{campaign.moderationStatus === 'VISIBLE' ? <><EyeOff size={17} /> Скрыть кампанию</> : <><Eye size={17} /> Восстановить</>}</button></header>
    <AdminNav />
    {error && <div className="notice error" role="alert">{error}</div>}
    <section className="admin-detail-grid" aria-label="Данные кампании">
      <div><Flag size={18} /><span>Формат</span><strong>{campaignFormatLabel(campaign.format)}</strong></div>
      <div><UserRound size={18} /><span>Мастер</span><strong><Link to={`/admin/users/${campaign.gameMasterId}`}>#{campaign.gameMasterId}</Link></strong></div>
      <div><span>Уровни</span><strong>{campaignLevelLabel(campaign.minLevel, campaign.maxLevel)}</strong></div>
      <div><span>Игроков</span><strong>До {campaign.maxPlayerCount}</strong></div>
      <div><span>Расписание</span><strong>{campaignScheduleLabel(campaign.schedule)}</strong></div>
      <div><span>Обновлена</span><strong>{adminDateTime(campaign.updatedAt)}</strong></div>
    </section>
    <section className="moderation-content"><div><h2>Описание</h2><p>{campaign.description}</p></div><div><h2>Требования</h2><p>{campaign.requirements || 'Не указаны.'}</p></div></section>
    {campaign.moderationStatus === 'HIDDEN' && <section className="moderation-record"><h2>Причина скрытия</h2><p>{campaign.moderationReason}</p><small>{adminDateTime(campaign.moderatedAt)}</small></section>}
    {dialogOpen && <ModerationReasonDialog title={campaign.moderationStatus === 'VISIBLE' ? 'Скрыть кампанию' : 'Восстановить кампанию'} description="Действие и причина будут сохранены в журнале модерации." actionLabel={campaign.moderationStatus === 'VISIBLE' ? 'Скрыть' : 'Восстановить'} busy={busy} onCancel={() => setDialogOpen(false)} onConfirm={(reason) => void moderate(reason)} />}
  </main>
}
