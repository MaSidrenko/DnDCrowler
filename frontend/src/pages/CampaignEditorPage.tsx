import { ArrowLeft, Save } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  createCampaign,
  getMyCampaign,
  updateCampaign,
  type CampaignFormat,
  type CampaignPayload,
  type DayOfWeek,
} from '../api/campaigns'
import { campaignFormats, weekDays } from '../lib/campaigns'
import { getErrorMessage } from '../lib/errors'

const browserTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Moscow'
const timeZones = Array.from(new Set([
  browserTimeZone,
  'Europe/Moscow',
  'Europe/Kaliningrad',
  'Europe/London',
  'UTC',
  'Asia/Yekaterinburg',
  'Asia/Novosibirsk',
  'Asia/Vladivostok',
  'America/New_York',
]))

const initialDraft: CampaignPayload = {
  name: '',
  description: '',
  format: 'ONLINE',
  maxPlayerCount: 4,
  minLevel: 1,
  maxLevel: 5,
  schedule: {
    dayOfWeek: 'SATURDAY',
    startTime: '18:00',
    timeZone: browserTimeZone,
  },
  requirements: '',
}

export function CampaignEditorPage() {
  const campaignIdParam = useParams().campaignId
  const campaignId = campaignIdParam ? Number(campaignIdParam) : null
  const editing = campaignId !== null
  const invalidId = editing && (!Number.isInteger(campaignId) || campaignId <= 0)
  const navigate = useNavigate()
  const [draft, setDraft] = useState<CampaignPayload>(initialDraft)
  const [loading, setLoading] = useState(editing && !invalidId)
  const [submitting, setSubmitting] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(invalidId ? 'Некорректный идентификатор кампании.' : null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!editing || invalidId || campaignId === null) return
    const controller = new AbortController()
    getMyCampaign(campaignId, controller.signal)
      .then((campaign) => setDraft({
        name: campaign.name,
        description: campaign.description,
        format: campaign.format,
        maxPlayerCount: campaign.maxPlayerCount,
        minLevel: campaign.minLevel,
        maxLevel: campaign.maxLevel,
        schedule: { ...campaign.schedule, startTime: campaign.schedule.startTime.slice(0, 5) },
        requirements: campaign.requirements,
      }))
      .catch((requestError: unknown) => {
        if (requestError instanceof DOMException && requestError.name === 'AbortError') return
        setLoadError(getErrorMessage(requestError, 'Не удалось загрузить кампанию.'))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [campaignId, editing, invalidId])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    if (draft.minLevel > draft.maxLevel) {
      setError('Минимальный уровень не может быть выше максимального.')
      return
    }
    setSubmitting(true)
    const payload: CampaignPayload = {
      ...draft,
      name: draft.name.trim(),
      description: draft.description.trim(),
      requirements: draft.requirements.trim(),
    }
    try {
      const saved = editing && campaignId !== null
        ? await updateCampaign(campaignId, payload)
        : await createCampaign(payload)
      navigate(`/campaign-management/${saved.id}`, { replace: true })
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Не удалось сохранить кампанию.'))
      setSubmitting(false)
    }
  }

  const cancelPath = editing && campaignId !== null ? `/campaign-management/${campaignId}` : '/campaign-management'
  const availableTimeZones = Array.from(new Set([draft.schedule.timeZone, ...timeZones]))
  if (loading) return <main className="workspace-page"><div className="workspace-state" role="status">Загружаем редактор кампании...</div></main>
  if (loadError) return <main className="workspace-page"><Link className="back-link" to="/campaign-management"><ArrowLeft size={17} /> К кампаниям</Link><div className="workspace-state" role="alert"><h1>Редактирование недоступно</h1><p>{loadError}</p></div></main>

  return (
    <main className="workspace-page editor-page campaign-editor-page">
      <Link className="back-link" to={cancelPath}><ArrowLeft size={17} /> {editing ? 'К управлению кампанией' : 'К кампаниям мастера'}</Link>
      <header className="editor-heading"><span className="eyebrow">{editing ? 'Настройки кампании' : 'Новая кампания'}</span><h1>{editing ? draft.name || 'Редактирование' : 'Создание кампании'}</h1><p>Опишите игру, установите ограничения и выберите постоянное расписание.</p></header>

      <form className="character-form campaign-form" onSubmit={(event) => void submit(event)}>
        {error && <div className="notice error" role="alert">{error}</div>}
        <section className="form-section" aria-labelledby="campaign-basics-title">
          <div className="form-section-heading"><span>01</span><div><h2 id="campaign-basics-title">Основные сведения</h2><p>Название и описание будут видны игрокам после публикации.</p></div></div>
          <div className="form-grid two-columns">
            <div className="field-group full-width"><label htmlFor="campaign-name">Название</label><input id="campaign-name" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} required maxLength={255} placeholder="Например, Тени над Равенлофтом" /></div>
            <div className="field-group"><label htmlFor="campaign-format">Формат игры</label><select id="campaign-format" value={draft.format} onChange={(event) => setDraft({ ...draft, format: event.target.value as CampaignFormat })}>{campaignFormats.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></div>
            <div className="field-group"><label htmlFor="campaign-players">Максимум игроков</label><input id="campaign-players" type="number" min="1" value={draft.maxPlayerCount} onChange={(event) => setDraft({ ...draft, maxPlayerCount: Number(event.target.value) })} required /></div>
            <div className="field-group full-width"><label htmlFor="campaign-description">Описание</label><textarea id="campaign-description" rows={7} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} required placeholder="Сеттинг, завязка и стиль предстоящей игры" /></div>
          </div>
        </section>

        <section className="form-section" aria-labelledby="campaign-characters-title">
          <div className="form-section-heading"><span>02</span><div><h2 id="campaign-characters-title">Персонажи и требования</h2><p>Заявку смогут подать только персонажи подходящего уровня.</p></div></div>
          <div className="form-grid two-columns">
            <div className="field-group"><label htmlFor="campaign-min-level">Минимальный уровень</label><input id="campaign-min-level" type="number" min="1" max="20" value={draft.minLevel} onChange={(event) => setDraft({ ...draft, minLevel: Number(event.target.value) })} required /></div>
            <div className="field-group"><label htmlFor="campaign-max-level">Максимальный уровень</label><input id="campaign-max-level" type="number" min="1" max="20" value={draft.maxLevel} onChange={(event) => setDraft({ ...draft, maxLevel: Number(event.target.value) })} required /></div>
            <div className="field-group full-width"><label htmlFor="campaign-requirements">Требования к игрокам</label><textarea id="campaign-requirements" rows={5} value={draft.requirements} onChange={(event) => setDraft({ ...draft, requirements: event.target.value })} placeholder="Допустимые материалы, правила стола и пожелания к заявке" /></div>
          </div>
        </section>

        <section className="form-section" aria-labelledby="campaign-schedule-title">
          <div className="form-section-heading"><span>03</span><div><h2 id="campaign-schedule-title">Расписание</h2><p>Время хранится вместе с часовым поясом мастера.</p></div></div>
          <div className="form-grid schedule-grid">
            <div className="field-group"><label htmlFor="campaign-day">День недели</label><select id="campaign-day" value={draft.schedule.dayOfWeek} onChange={(event) => setDraft({ ...draft, schedule: { ...draft.schedule, dayOfWeek: event.target.value as DayOfWeek } })}>{weekDays.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></div>
            <div className="field-group"><label htmlFor="campaign-time">Время начала</label><input id="campaign-time" type="time" value={draft.schedule.startTime} onChange={(event) => setDraft({ ...draft, schedule: { ...draft.schedule, startTime: event.target.value } })} required /></div>
            <div className="field-group"><label htmlFor="campaign-zone">Часовой пояс</label><select id="campaign-zone" value={draft.schedule.timeZone} onChange={(event) => setDraft({ ...draft, schedule: { ...draft.schedule, timeZone: event.target.value } })}>{availableTimeZones.map((timeZone) => <option key={timeZone} value={timeZone}>{timeZone.replaceAll('_', ' ')}</option>)}</select></div>
          </div>
        </section>

        <div className="editor-actions"><Link className="secondary-button" to={cancelPath}>Отмена</Link><button className="primary-button" type="submit" disabled={submitting}><Save size={18} /> {submitting ? 'Сохраняем...' : editing ? 'Сохранить изменения' : 'Создать черновик'}</button></div>
      </form>
    </main>
  )
}
