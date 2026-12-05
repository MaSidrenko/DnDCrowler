import { ClipboardList, DoorOpen, ExternalLink, LogOut, XCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  getApplicationsForCampaigns,
  getMyApplications,
  getMyMemberships,
  leaveCampaign,
  withdrawCampaignApplication,
  type CampaignApplication,
  type CampaignMember,
} from '../api/campaignApplications'
import { getMyCampaigns, type Campaign } from '../api/campaigns'
import { applicationStatusClass, applicationStatusLabel, dateTimeLabel } from '../lib/campaignApplications'
import { getErrorMessage } from '../lib/errors'

export function MyApplicationsPage() {
  const [applications, setApplications] = useState<CampaignApplication[]>([])
  const [incomingApplications, setIncomingApplications] = useState<CampaignApplication[]>([])
  const [managedCampaigns, setManagedCampaigns] = useState<Campaign[]>([])
  const [memberships, setMemberships] = useState<CampaignMember[]>([])
  const [loading, setLoading] = useState(true)
  const [actionId, setActionId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    const campaignsRequest = getMyCampaigns(controller.signal)
    Promise.all([
      getMyApplications(controller.signal),
      getMyMemberships(controller.signal),
      campaignsRequest,
      campaignsRequest.then((campaigns) => (
        getApplicationsForCampaigns(campaigns.map(({ id }) => id), controller.signal)
      )),
    ])
      .then(([applicationResult, membershipResult, campaignResult, incomingResult]) => {
        setApplications(applicationResult)
        setMemberships(membershipResult)
        setManagedCampaigns(campaignResult)
        setIncomingApplications(incomingResult)
      })
      .catch((requestError: unknown) => {
        if (requestError instanceof DOMException && requestError.name === 'AbortError') return
        setError(getErrorMessage(requestError, 'Не удалось загрузить заявки.'))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [])

  async function withdraw(applicationId: number) {
    if (!window.confirm('Отозвать эту заявку?')) return
    setActionId(`application-${applicationId}`)
    setError(null)
    try {
      const updated = await withdrawCampaignApplication(applicationId)
      setApplications((current) => current.map((application) => application.id === updated.id ? updated : application))
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Не удалось отозвать заявку.'))
    } finally {
      setActionId(null)
    }
  }

  async function leave(member: CampaignMember) {
    if (!window.confirm('Покинуть эту кампанию?')) return
    setActionId(`member-${member.id}`)
    setError(null)
    try {
      await leaveCampaign(member.campaignId)
      setMemberships((current) => current.filter((membership) => membership.id !== member.id))
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Не удалось покинуть кампанию.'))
    } finally {
      setActionId(null)
    }
  }

  const campaignNames = new Map(managedCampaigns.map(({ id, name }) => [id, name]))
  const sortedIncomingApplications = [...incomingApplications].sort((left, right) => {
    if (left.status === 'PENDING' && right.status !== 'PENDING') return -1
    if (left.status !== 'PENDING' && right.status === 'PENDING') return 1
    return Date.parse(right.updatedAt) - Date.parse(left.updatedAt)
  })
  const pendingIncomingCount = incomingApplications.filter(({ status }) => status === 'PENDING').length

  return (
    <main className="workspace-page applications-page">
      <header className="workspace-heading"><div><span className="eyebrow">Игровые группы</span><h1>Заявки и участие</h1><p>Рассматривайте обращения игроков и следите за собственными заявками.</p></div></header>
      {error && <div className="notice error applications-notice" role="alert">{error}</div>}
      {loading && <div className="workspace-state" role="status">Загружаем заявки...</div>}
      {!loading && (
        <>
          <section className="application-workspace" id="incoming" aria-labelledby="incoming-applications-title">
            <div className="section-heading"><h2 id="incoming-applications-title">Заявки в мои кампании</h2><p>{pendingIncomingCount > 0 ? `Ожидают решения: ${pendingIncomingCount}.` : 'Новых заявок на рассмотрение нет.'}</p></div>
            {sortedIncomingApplications.length === 0 ? (
              <div className="compact-empty"><ClipboardList size={25} /><div><strong>Входящих заявок пока нет</strong><p>{managedCampaigns.length === 0 ? 'Создайте кампанию и откройте набор игроков.' : 'Новые обращения игроков появятся здесь.'}</p></div><Link to={managedCampaigns.length === 0 ? '/campaign-management/new' : '/campaign-management'}>{managedCampaigns.length === 0 ? 'Создать кампанию' : 'Мои кампании'}</Link></div>
            ) : (
              <div className="application-list">
                {sortedIncomingApplications.map((application) => (
                  <article className="application-row master-application-row" key={application.id}>
                    <div className="application-row-main"><span className={applicationStatusClass(application.status)}>{applicationStatusLabel(application.status)}</span><h3>{campaignNames.get(application.campaignId) ?? `Кампания #${application.campaignId}`}</h3><p>{application.message || 'Без сопроводительного сообщения.'}</p><small>Игрок #{application.applicantId} · персонаж #{application.characterId} · {dateTimeLabel(application.createdAt)}</small></div>
                    <div className="application-row-actions"><Link className="secondary-button compact-button" to={`/campaign-management/${application.campaignId}`}>{application.status === 'PENDING' ? 'Рассмотреть' : 'Открыть кампанию'}</Link></div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="application-workspace" aria-labelledby="my-applications-title">
            <div className="section-heading"><h2 id="my-applications-title">Мои заявки</h2><p>Заявку можно отозвать, пока мастер её не рассмотрел.</p></div>
            {applications.length === 0 ? <div className="compact-empty"><ClipboardList size={25} /><div><strong>Заявок пока нет</strong><p>Откройте каталог и выберите подходящую кампанию.</p></div><Link to="/campaigns">Найти кампанию</Link></div> : (
              <div className="application-list">
                {applications.map((application) => (
                  <article className="application-row" key={application.id}>
                    <div className="application-row-main"><span className={applicationStatusClass(application.status)}>{applicationStatusLabel(application.status)}</span><h3>Кампания #{application.campaignId}</h3><p>{application.message || 'Без сопроводительного сообщения.'}</p><small>Персонаж #{application.characterId} · {dateTimeLabel(application.createdAt)}</small></div>
                    <div className="application-row-actions"><Link className="icon-button" to={`/campaigns/${application.campaignId}`} title="Открыть кампанию" aria-label="Открыть кампанию"><ExternalLink size={17} /></Link>{application.status === 'PENDING' && <button className="secondary-button compact-button danger-button" type="button" disabled={actionId === `application-${application.id}`} onClick={() => void withdraw(application.id)}><XCircle size={16} /> Отозвать</button>}</div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="application-workspace" aria-labelledby="memberships-title">
            <div className="section-heading"><h2 id="memberships-title">Мои кампании как игрока</h2><p>Кампании, в состав которых принят ваш персонаж.</p></div>
            {memberships.length === 0 ? <div className="compact-empty"><DoorOpen size={25} /><div><strong>Активных участий нет</strong><p>Принятые заявки появятся здесь.</p></div></div> : (
              <div className="membership-list">
                {memberships.map((member) => <article className="membership-row" key={member.id}><div><strong>Кампания #{member.campaignId}</strong><span>Персонаж #{member.characterId} · с {dateTimeLabel(member.joinedAt)}</span></div><div><Link className="text-link-button" to={`/campaigns/${member.campaignId}`}>Открыть</Link><button className="icon-button danger-icon" type="button" disabled={actionId === `member-${member.id}`} onClick={() => void leave(member)} title="Покинуть кампанию" aria-label={`Покинуть кампанию ${member.campaignId}`}><LogOut size={17} /></button></div></article>)}
              </div>
            )}
          </section>
        </>
      )}
    </main>
  )
}
