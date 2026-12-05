import { ArrowLeft, Edit3, Eye, EyeOff, Shield } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getCharacter, getPublicCharacter, type Character } from '../api/characters'
import { useAuth } from '../auth/useAuth'
import {
  activationLabel,
  classLabel,
  effectLabel,
  raceLabel,
  usageLabel,
  visibilityLabel,
} from '../lib/characters'
import { getErrorMessage } from '../lib/errors'

const abilityLabels = [
  ['strength', 'Сила', 'STR'],
  ['dexterity', 'Ловкость', 'DEX'],
  ['constitution', 'Телосложение', 'CON'],
  ['intelligence', 'Интеллект', 'INT'],
  ['wisdom', 'Мудрость', 'WIS'],
  ['charisma', 'Харизма', 'CHA'],
] as const

interface CharacterDetailPageProps {
  publicView?: boolean
}

export function CharacterDetailPage({ publicView = false }: CharacterDetailPageProps) {
  const characterId = Number(useParams().characterId)
  const invalidId = !Number.isInteger(characterId) || characterId <= 0
  const { user } = useAuth()
  const [character, setCharacter] = useState<Character | null>(null)
  const [loading, setLoading] = useState(!invalidId)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (invalidId) return
    const controller = new AbortController()
    // oxlint-disable-next-line react/set-state-in-effect -- synchronizes the view with the requested character
    setLoading(true)
    setError(null)
    setCharacter(null)
    const request = publicView ? getPublicCharacter : getCharacter
    request(characterId, controller.signal)
      .then(setCharacter)
      .catch((requestError: unknown) => {
        if (requestError instanceof DOMException && requestError.name === 'AbortError') return
        setError(getErrorMessage(requestError, 'Не удалось загрузить персонажа.'))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [characterId, invalidId, publicView])

  const listPath = publicView ? '/characters/public' : '/characters'

  if (invalidId || (!loading && (error || !character))) {
    return <main className="workspace-page"><Link className="back-link" to={listPath}><ArrowLeft size={17} /> К персонажам</Link><section className="workspace-state" role="alert"><h1>Персонаж недоступен</h1><p>{invalidId ? 'Некорректный идентификатор персонажа.' : error}</p></section></main>
  }
  if (loading || !character) return <main className="workspace-page"><div className="workspace-state" role="status">Загружаем лист персонажа...</div></main>

  const isOwner = user?.userId === character.ownerId

  return (
    <main className="workspace-page character-detail-page">
      <Link className="back-link" to={listPath}><ArrowLeft size={17} /> К персонажам</Link>
      <header className="character-detail-heading">
        <div>
          <div className="character-kicker">
            <span>{raceLabel(character.race)}</span><span>·</span><span>{classLabel(character.characterClass)}</span>
          </div>
          <h1>{character.name}</h1>
          <p>{character.description}</p>
        </div>
        <div className="character-heading-actions">
          <span className="visibility-badge">{character.visibility === 'PUBLIC' ? <Eye size={16} /> : <EyeOff size={16} />} {visibilityLabel(character.visibility)}</span>
          {isOwner && <Link className="secondary-button" to={`/characters/${character.id}/edit`}><Edit3 size={17} /> Редактировать</Link>}
        </div>
      </header>

      <section className="character-overview" aria-label="Основные сведения">
        <div><span>Уровень</span><strong>{character.level}</strong></div>
        <div><span>Раса</span><strong>{raceLabel(character.race)}</strong></div>
        <div><span>Класс</span><strong>{classLabel(character.characterClass)}</strong></div>
      </section>

      <section className="character-section" aria-labelledby="abilities-title">
        <div className="section-heading"><h2 id="abilities-title">Характеристики</h2><p>Базовые значения персонажа.</p></div>
        <div className="ability-grid">
          {abilityLabels.map(([key, title, short]) => (
            <div className="ability-tile" key={key}><span>{title}</span><strong>{character.abilityScores[key]}</strong><small>{short}</small></div>
          ))}
        </div>
      </section>

      <section className="character-section" aria-labelledby="skills-title">
        <div className="section-heading"><h2 id="skills-title">Навыки</h2><p>Особые действия и постоянные эффекты.</p></div>
        {character.skills.length === 0 ? <p className="muted-copy">У персонажа пока нет пользовательских навыков.</p> : (
          <div className="skill-list">
            {character.skills.map((skill) => (
              <article className="skill-row" key={skill.id ?? `${skill.name}-${skill.activationType}`}>
                <div className="skill-row-heading"><div><h3>{skill.name}</h3><span>{activationLabel(skill.activationType)} · {usageLabel(skill.usagePolicy)}</span></div><Shield size={18} /></div>
                <p>{skill.description}</p>
                {skill.effects.length > 0 && <ul>{skill.effects.map((effect, index) => <li key={`${effect.type}-${effect.stat}-${index}`}>{effectLabel(effect.type, effect.stat, effect.amount)}</li>)}</ul>}
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  )
}
