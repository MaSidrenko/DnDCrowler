import { CheckCircle2, LogIn, Send, Settings2, UserPlus } from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { submitCampaignApplication } from '../api/campaignApplications'
import type { Campaign } from '../api/campaigns'
import { getMyCharacters, type Character } from '../api/characters'
import { useAuth } from '../auth/useAuth'
import { classLabel, raceLabel } from '../lib/characters'
import { getErrorMessage } from '../lib/errors'

interface CampaignApplicationPanelProps {
  campaign: Campaign
}

export function CampaignApplicationPanel({ campaign }: CampaignApplicationPanelProps) {
  const { status, user } = useAuth()
  const [characters, setCharacters] = useState<Character[]>([])
  const [selectedCharacterId, setSelectedCharacterId] = useState('')
  const [loading, setLoading] = useState(Boolean(user && user.userId !== campaign.gameMasterId))
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const eligibleCharacters = useMemo(() => characters.filter((character) =>
    character.level >= campaign.minLevel && character.level <= campaign.maxLevel), [campaign.maxLevel, campaign.minLevel, characters])

  useEffect(() => {
    if (!user || user.userId === campaign.gameMasterId) return
    const controller = new AbortController()
    getMyCharacters(controller.signal)
      .then((result) => {
        setCharacters(result)
        const firstEligible = result.find((character) => character.level >= campaign.minLevel && character.level <= campaign.maxLevel)
        if (firstEligible) setSelectedCharacterId(String(firstEligible.id))
      })
      .catch((requestError: unknown) => {
        if (requestError instanceof DOMException && requestError.name === 'AbortError') return
        setError(getErrorMessage(requestError, 'Не удалось загрузить персонажей.'))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [campaign.gameMasterId, campaign.maxLevel, campaign.minLevel, user])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedCharacterId) return
    const data = new FormData(event.currentTarget)
    setError(null)
    setSubmitting(true)
    try {
      await submitCampaignApplication(campaign.id, {
        characterId: Number(selectedCharacterId),
        message: String(data.get('message') ?? '').trim() || undefined,
      })
      setSubmitted(true)
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Не удалось отправить заявку.'))
      setSubmitting(false)
    }
  }

  if (status === 'loading') {
    return <section className="application-panel"><p className="muted-copy" role="status">Проверяем возможность участия...</p></section>
  }

  if (campaign.status !== 'RECRUITING' && user?.userId !== campaign.gameMasterId) {
    return <section className="application-panel"><div><span className="eyebrow">Участие</span><h2>Набор закрыт</h2><p>Эта кампания сейчас не принимает новые заявки.</p></div></section>
  }

  if (!user) {
    return <section className="application-panel"><div><span className="eyebrow">Участие</span><h2>Хотите присоединиться?</h2><p>Войдите в аккаунт, чтобы выбрать персонажа и отправить заявку мастеру.</p></div><Link className="primary-button" to="/login"><LogIn size={18} /> Войти</Link></section>
  }

  if (user.userId === campaign.gameMasterId) {
    return <section className="application-panel"><div><span className="eyebrow">Ваша кампания</span><h2>Управление набором</h2><p>Просмотрите заявки игроков и текущий состав группы.</p></div><Link className="secondary-button" to={`/campaign-management/${campaign.id}`}><Settings2 size={18} /> Управлять</Link></section>
  }

  if (submitted) {
    return <section className="application-panel success-panel"><CheckCircle2 size={28} /><div><h2>Заявка отправлена</h2><p>Её статус можно отслеживать в разделе «Заявки».</p></div><Link className="secondary-button" to="/applications">Мои заявки</Link></section>
  }

  return (
    <section className="application-panel application-form-panel">
      <div className="application-panel-heading"><span className="eyebrow">Участие</span><h2>Подать заявку</h2><p>Мастер получит выбранного персонажа и ваше сообщение.</p></div>
      {loading && <p className="muted-copy" role="status">Загружаем персонажей...</p>}
      {!loading && error && <div className="notice error" role="alert">{error}</div>}
      {!loading && !error && eligibleCharacters.length === 0 && <div className="eligible-empty"><UserPlus size={22} /><div><strong>Нет подходящего персонажа</strong><p>Нужен герой {campaign.minLevel}–{campaign.maxLevel} уровня.</p></div><Link className="secondary-button compact-button" to="/characters/new">Создать</Link></div>}
      {!loading && !error && eligibleCharacters.length > 0 && (
        <form className="application-submit-form" onSubmit={(event) => void submit(event)}>
          <div className="field-group"><label htmlFor="application-character">Персонаж</label><select id="application-character" value={selectedCharacterId} onChange={(event) => setSelectedCharacterId(event.target.value)}>{eligibleCharacters.map((character) => <option key={character.id} value={character.id}>{character.name} · {raceLabel(character.race)}, {classLabel(character.characterClass)} · {character.level} ур.</option>)}</select></div>
          <div className="field-group"><label htmlFor="application-message">Сообщение мастеру <span>необязательно</span></label><textarea id="application-message" name="message" rows={4} maxLength={1000} placeholder="Коротко расскажите о себе и ожиданиях от игры" /></div>
          <button className="primary-button" type="submit" disabled={submitting}><Send size={17} /> {submitting ? 'Отправляем...' : 'Отправить заявку'}</button>
        </form>
      )}
    </section>
  )
}
