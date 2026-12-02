import { ArrowLeft, Check, CircleStop, Edit3, Flag, Play, Trash2, UserRound, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  acceptCampaignApplication,
  getCampaignApplications,
  getCampaignMembers,
  rejectCampaignApplication,
  removeCampaignMember,
  type CampaignApplication,
  type CampaignMember,
} from '../api/campaignApplications'
import { changeCampaignStatus, getMyCampaign, type Campaign, type CampaignStatusAction } from '../api/campaigns'
import { applicationStatusClass, applicationStatusLabel, dateTimeLabel } from '../lib/campaignApplications'
import { campaignStatusLabel } from '../lib/campaigns'
import { getErrorMessage } from '../lib/errors'

export function CampaignManagementPage() {
  const campaignId = Number(useParams().campaignId)
  const invalidId = !Number.isInteger(campaignId) || campaignId <= 0
  const [campaign, setCampaign] = useState<Campaign | null>(null)
  const [applications, setApplications] = useState<CampaignApplication[]>([])
  const [members, setMembers] = useState<CampaignMember[]>([])
  const [loading, setLoading] = useState(!invalidId)
  const [actionId, setActionId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(invalidId ? 'Некорректный идентификатор кампании.' : null)

  const pendingCount = useMemo(() => applications.filter((application) => application.status === 'PENDING').length, [applications])

  useEffect(() => {
    if (invalidId) return
    const controller = new AbortController()
    Promise.all([
      getMyCampaign(campaignId, controller.signal),
      getCampaignApplications(campaignId, controller.signal),
      getCampaignMembers(campaignId, controller.signal),
    ])
      .then(([campaignResult, applicationResult, memberResult]) => {
        setCampaign(campaignResult)
        setApplications(applicationResult)
        setMembers(memberResult)
      })
      .catch((requestError: unknown) => {
        if (requestError instanceof DOMException && requestError.name === 'AbortError') return
        setError(getErrorMessage(requestError, 'Не удалось загрузить управление кампанией.'))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [campaignId, invalidId])

  async function decide(application: CampaignApplication, decision: 'accept' | 'reject') {
    setActionId(`${decision}-${application.id}`)
    setError(null)
    try {
      const updated = decision === 'accept'
        ? await acceptCampaignApplication(application.id)
        : await rejectCampaignApplication(application.id)
      setApplications((current) => current.map((item) => item.id === updated.id ? updated : item))
      if (decision === 'accept') {
        try {
          const [memberResult, campaignResult] = await Promise.all([
            getCampaignMembers(campaignId),
            getMyCampaign(campaignId),
          ])
          setMembers(memberResult)
          setCampaign(campaignResult)
        } catch {
          setError('Заявка принята, но обновить состав не удалось. Перезагрузите страницу.')
        }
      }
    } catch (requestError) {
      setError(getErrorMessage(requestError, decision === 'accept' ? 'Не удалось принять заявку.' : 'Не удалось отклонить заявку.'))
    } finally {
      setActionId(null)
    }
  }

  async function remove(member: CampaignMember) {
    if (!window.confirm(`Исключить участника #${member.userId} из кампании?`)) return
    setActionId(`member-${member.id}`)
    setError(null)
    try {
      await removeCampaignMember(campaignId, member.id)
      setMembers((current) => current.filter((item) => item.id !== member.id))
      try {
        setCampaign(await getMyCampaign(campaignId))
      } catch {
        setError('Участник исключён, но обновить статус кампании не удалось. Перезагрузите страницу.')
      }
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Не удалось исключить участника.'))
    } finally {
      setActionId(null)
    }
  }

  async function changeStatus(action: CampaignStatusAction) {
    const confirmations: Partial<Record<CampaignStatusAction, string>> = {
      start: 'Начать кампанию? После этого набор игроков будет закрыт.',
      complete: 'Завершить кампанию? Это действие нельзя отменить.',
      cancel: 'Отменить кампанию? Это действие нельзя отменить.',
    }
    if (confirmations[action] && !window.confirm(confirmations[action])) return
    setActionId(`status-${action}`)
    setError(null)
    try {
      setCampaign(await changeCampaignStatus(campaignId, action))
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Не удалось изменить статус кампании.'))
    } finally {
      setActionId(null)
    }
  }

  if (loading) return <main className="workspace-page"><div className="workspace-state" role="status">Загружаем управление кампанией...</div></main>
  if (error && !campaign) return <main className="workspace-page"><Link className="back-link" to="/campaign-management"><ArrowLeft size={17} /> К кампаниям</Link><div className="workspace-state" role="alert"><h1>Управление недоступно</h1><p>{error}</p></div></main>
  if (!campaign) return null

  return (
    <main className="workspace-page management-page">
      <Link className="back-link" to="/campaign-management"><ArrowLeft size={17} /> К кампаниям мастера</Link>
      <header className="management-heading"><div><span className="eyebrow">{campaignStatusLabel(campaign.status)}</span><h1>{campaign.name}</h1><p>Заявки: {pendingCount} ожидают решения · Участники: {members.length} из {campaign.maxPlayerCount}</p></div><div className="heading-actions"><Link className="secondary-button" to={`/campaign-management/${campaign.id}/edit`}><Edit3 size={16} /> Редактировать</Link>{!['DRAFT', 'CANCELLED'].includes(campaign.status) && <Link className="secondary-button" to={`/campaigns/${campaign.id}`}>Публичная страница</Link>}</div></header>
      {error && <div className="notice error applications-notice" role="alert">{error}</div>}

      <section className="campaign-lifecycle" aria-labelledby="campaign-lifecycle-title">
        <div><h2 id="campaign-lifecycle-title">Статус кампании</h2><p>{campaignStatusLabel(campaign.status)}. Доступны только допустимые переходы.</p></div>
        <div className="lifecycle-actions">
          {campaign.status === 'DRAFT' && <button className="primary-button compact-button" type="button" disabled={actionId !== null} onClick={() => void changeStatus('publish')}><Flag size={16} /> Открыть набор</button>}
          {(campaign.status === 'RECRUITING' || campaign.status === 'FULL') && <button className="primary-button compact-button" type="button" disabled={actionId !== null} onClick={() => void changeStatus('start')}><Play size={16} /> Начать игру</button>}
          {campaign.status === 'IN_PROGRESS' && <button className="primary-button compact-button" type="button" disabled={actionId !== null} onClick={() => void changeStatus('complete')}><Check size={16} /> Завершить</button>}
          {!['COMPLETED', 'CANCELLED'].includes(campaign.status) && <button className="secondary-button compact-button danger-button" type="button" disabled={actionId !== null} onClick={() => void changeStatus('cancel')}><CircleStop size={16} /> Отменить</button>}
          {['COMPLETED', 'CANCELLED'].includes(campaign.status) && <span className="lifecycle-final">Изменение статуса недоступно</span>}
        </div>
      </section>

      <section className="application-workspace" aria-labelledby="campaign-applications-title">
        <div className="section-heading"><h2 id="campaign-applications-title">Заявки игроков</h2><p>Принятие добавит персонажа в состав кампании.</p></div>
        {applications.length === 0 ? <div className="compact-empty"><UserRound size={25} /><div><strong>Заявок пока нет</strong><p>Новые обращения игроков появятся здесь.</p></div></div> : (
          <div className="application-list">
            {applications.map((application) => <article className="application-row master-application-row" key={application.id}><div className="application-row-main"><span className={applicationStatusClass(application.status)}>{applicationStatusLabel(application.status)}</span><h3>Игрок #{application.applicantId} · персонаж #{application.characterId}</h3><p>{application.message || 'Без сопроводительного сообщения.'}</p><small>{dateTimeLabel(application.createdAt)}</small></div>{application.status === 'PENDING' && <div className="decision-actions"><button className="secondary-button compact-button" type="button" disabled={actionId !== null} onClick={() => void decide(application, 'reject')}><X size={16} /> Отклонить</button><button className="primary-button compact-button" type="button" disabled={actionId !== null} onClick={() => void decide(application, 'accept')}><Check size={16} /> Принять</button></div>}</article>)}
          </div>
        )}
      </section>

      <section className="application-workspace" aria-labelledby="campaign-members-title">
        <div className="section-heading"><h2 id="campaign-members-title">Состав кампании</h2><p>Изменять состав можно во время набора и при заполненной группе.</p></div>
        {members.length === 0 ? <div className="compact-empty"><UserRound size={25} /><div><strong>Участников пока нет</strong><p>Принятые игроки появятся здесь.</p></div></div> : (
          <div className="membership-list">{members.map((member) => <article className="membership-row" key={member.id}><div><strong>Игрок #{member.userId}</strong><span>Персонаж #{member.characterId} · принят {dateTimeLabel(member.joinedAt)}</span></div><button className="icon-button danger-icon" type="button" disabled={actionId === `member-${member.id}`} onClick={() => void remove(member)} title="Исключить участника" aria-label={`Исключить участника ${member.userId}`}><Trash2 size={17} /></button></article>)}</div>
        )}
      </section>
    </main>
  )
}
