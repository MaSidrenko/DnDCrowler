import {
  ArrowRight,
  CalendarClock,
  ClipboardList,
  Flag,
  Plus,
  Search,
  ShieldCheck,
  Swords,
  UsersRound,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  getApplicationsForCampaigns,
  getMyApplications,
  getMyMemberships,
  type CampaignApplication,
  type CampaignMember,
} from '../api/campaignApplications'
import { getMyCampaigns, type Campaign } from '../api/campaigns'
import { getMyCharacters, type Character } from '../api/characters'
import { useAuth } from '../auth/useAuth'
import { applicationStatusClass, applicationStatusLabel, dateTimeLabel } from '../lib/campaignApplications'
import { campaignStatusLabel } from '../lib/campaigns'
import { classLabel, raceLabel } from '../lib/characters'
import { getErrorMessage } from '../lib/errors'

interface DashboardData {
  characters: Character[]
  campaigns: Campaign[]
  applications: CampaignApplication[]
  incomingApplications: CampaignApplication[]
  memberships: CampaignMember[]
}

export function DashboardPage() {
  const { user } = useAuth()
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    const campaignsRequest = getMyCampaigns(controller.signal)
    Promise.all([
      getMyCharacters(controller.signal),
      campaignsRequest,
      getMyApplications(controller.signal),
      getMyMemberships(controller.signal),
      campaignsRequest.then((campaigns) => (
        getApplicationsForCampaigns(campaigns.map(({ id }) => id), controller.signal)
      )),
    ]).then(([characters, campaigns, applications, memberships, incomingApplications]) => {
      setData({ characters, campaigns, applications, memberships, incomingApplications })
    }).catch((requestError: unknown) => {
      if (requestError instanceof DOMException && requestError.name === 'AbortError') return
      setError(getErrorMessage(requestError, 'Не удалось загрузить обзор аккаунта.'))
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false)
    })
    return () => controller.abort()
  }, [])

  const activeCampaignCount = data?.campaigns.filter(
    ({ status }) => status !== 'COMPLETED' && status !== 'CANCELLED',
  ).length ?? 0
  const pendingIncomingApplications = data?.incomingApplications.filter(({ status }) => status === 'PENDING') ?? []
  const recentCampaigns = [...(data?.campaigns ?? [])]
    .sort((left, right) => Date.parse(right.updatedAt) - Date.parse(left.updatedAt))
    .slice(0, 3)
  const recentApplications = [...(data?.applications ?? [])]
    .sort((left, right) => Date.parse(right.updatedAt) - Date.parse(left.updatedAt))
    .slice(0, 3)
  const recentIncomingApplications = [...pendingIncomingApplications]
    .sort((left, right) => Date.parse(right.updatedAt) - Date.parse(left.updatedAt))
    .slice(0, 3)
  const recentMemberships = [...(data?.memberships ?? [])]
    .sort((left, right) => Date.parse(right.joinedAt) - Date.parse(left.joinedAt))
    .slice(0, 3)
  const campaignNames = new Map(data?.campaigns.map(({ id, name }) => [id, name]) ?? [])

  return (
    <main className="dashboard-page">
      <header className="page-heading dashboard-heading">
        <div>
          <span className="eyebrow">Рабочий обзор</span>
          <h1>Здравствуйте, {user?.userName}</h1>
          <p>Персонажи, кампании и заявки в одном месте.</p>
        </div>
        <div className="heading-actions">
          <Link className="secondary-button" to="/campaigns"><Search size={17} /> Найти игру</Link>
        </div>
      </header>

      {error && <div className="notice error dashboard-notice" role="alert">{error}</div>}
      {loading && <div className="workspace-state" role="status">Собираем данные аккаунта...</div>}

      {!loading && data && (
        <>
          <section className="dashboard-metrics" aria-label="Сводка аккаунта">
            <Link to="/characters"><UsersRound size={20} /><span>Персонажи</span><strong>{data.characters.length}</strong></Link>
            <Link to="/campaign-management"><Flag size={20} /><span>Активные кампании</span><strong>{activeCampaignCount}</strong></Link>
            <Link to="/applications#incoming"><ClipboardList size={20} /><span>Заявки в мои кампании</span><strong>{pendingIncomingApplications.length}</strong></Link>
            <Link to="/applications"><Swords size={20} /><span>Участие в кампаниях</span><strong>{data.memberships.length}</strong></Link>
          </section>

          <section className="dashboard-actions" aria-label="Быстрые действия">
            <Link to="/characters/new"><Plus size={18} /><span><strong>Новый персонаж</strong><small>Создать лист для следующей игры</small></span><ArrowRight size={17} /></Link>
            <Link to="/campaign-management/new"><Flag size={18} /><span><strong>Новая кампания</strong><small>Подготовить объявление о наборе</small></span><ArrowRight size={17} /></Link>
            <Link to="/campaigns"><Search size={18} /><span><strong>Каталог кампаний</strong><small>Найти подходящую группу</small></span><ArrowRight size={17} /></Link>
          </section>

          <div className="dashboard-workspace">
            <section className="dashboard-panel" aria-labelledby="dashboard-characters-title">
              <header><div><h2 id="dashboard-characters-title">Мои персонажи</h2><p>Готовые листы для подачи заявок.</p></div><Link to="/characters">Все персонажи</Link></header>
              {data.characters.length === 0 ? (
                <div className="dashboard-empty"><UsersRound size={22} /><span><strong>Персонажей пока нет</strong><small>Создайте первый лист персонажа.</small></span></div>
              ) : (
                <div className="dashboard-list">
                  {data.characters.slice(0, 3).map((character) => (
                    <Link key={character.id} to={`/characters/${character.id}`}>
                      <span><strong>{character.name}</strong><small>{raceLabel(character.race)} · {classLabel(character.characterClass)}</small></span>
                      <b>{character.level} ур.</b>
                    </Link>
                  ))}
                </div>
              )}
            </section>

            <section className="dashboard-panel" aria-labelledby="dashboard-campaigns-title">
              <header><div><h2 id="dashboard-campaigns-title">Кампании мастера</h2><p>Недавно обновлённые кампании.</p></div><Link to="/campaign-management">Управление</Link></header>
              {recentCampaigns.length === 0 ? (
                <div className="dashboard-empty"><Flag size={22} /><span><strong>Кампаний пока нет</strong><small>Создайте кампанию и откройте набор.</small></span></div>
              ) : (
                <div className="dashboard-list">
                  {recentCampaigns.map((campaign) => (
                    <Link key={campaign.id} to={`/campaign-management/${campaign.id}`}>
                      <span><strong>{campaign.name}</strong><small>Обновлена {dateTimeLabel(campaign.updatedAt)}</small></span>
                      <b>{campaignStatusLabel(campaign.status)}</b>
                    </Link>
                  ))}
                </div>
              )}
            </section>

            <section className="dashboard-panel" aria-labelledby="dashboard-applications-title">
              <header><div><h2 id="dashboard-applications-title">Мои заявки</h2><p>Текущий статус заявок в игровые группы.</p></div><Link to="/applications">Все заявки</Link></header>
              {recentApplications.length === 0 ? (
                <div className="dashboard-empty"><ClipboardList size={22} /><span><strong>Заявок пока нет</strong><small>Выберите кампанию в каталоге.</small></span></div>
              ) : (
                <div className="dashboard-list">
                  {recentApplications.map((application) => (
                    <Link key={application.id} to={`/campaigns/${application.campaignId}`}>
                      <span><strong>Кампания #{application.campaignId}</strong><small>Персонаж #{application.characterId} · {dateTimeLabel(application.updatedAt)}</small></span>
                      <b className={applicationStatusClass(application.status)}>{applicationStatusLabel(application.status)}</b>
                    </Link>
                  ))}
                </div>
              )}
            </section>

            <section className="dashboard-panel" aria-labelledby="dashboard-incoming-title">
              <header><div><h2 id="dashboard-incoming-title">Входящие заявки</h2><p>Игроки, ожидающие решения по вашим кампаниям.</p></div><Link to="/applications#incoming">Рассмотреть все</Link></header>
              {recentIncomingApplications.length === 0 ? (
                <div className="dashboard-empty"><ClipboardList size={22} /><span><strong>Новых заявок нет</strong><small>Новые обращения игроков появятся здесь.</small></span></div>
              ) : (
                <div className="dashboard-list">
                  {recentIncomingApplications.map((application) => (
                    <Link key={application.id} to={`/campaign-management/${application.campaignId}`}>
                      <span><strong>{campaignNames.get(application.campaignId) ?? `Кампания #${application.campaignId}`}</strong><small>Игрок #{application.applicantId} · персонаж #{application.characterId}</small></span>
                      <b className={applicationStatusClass(application.status)}>{applicationStatusLabel(application.status)}</b>
                    </Link>
                  ))}
                </div>
              )}
            </section>

            <section className="dashboard-panel" aria-labelledby="dashboard-memberships-title">
              <header><div><h2 id="dashboard-memberships-title">Играю сейчас</h2><p>Кампании, в которые принят персонаж.</p></div><Link to="/applications">Моё участие</Link></header>
              {recentMemberships.length === 0 ? (
                <div className="dashboard-empty"><ShieldCheck size={22} /><span><strong>Активных участий нет</strong><small>Принятые заявки появятся здесь.</small></span></div>
              ) : (
                <div className="dashboard-list">
                  {recentMemberships.map((membership) => (
                    <Link key={membership.id} to={`/campaigns/${membership.campaignId}`}>
                      <span><strong>Кампания #{membership.campaignId}</strong><small>Персонаж #{membership.characterId}</small></span>
                      <b><CalendarClock size={14} /> с {dateTimeLabel(membership.joinedAt)}</b>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </main>
  )
}
