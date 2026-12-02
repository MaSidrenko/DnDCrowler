import { ArrowLeft, Plus, Save, Trash2 } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  createCharacter,
  getCharacter,
  updateCharacter,
  type AbilityScores,
  type ActivationType,
  type Character,
  type CharacterClass,
  type CharacterRace,
  type CharacterSkill,
  type CharacterVisibility,
  type EffectType,
  type SkillEffect,
  type Stat,
  type UpdateCharacterPayload,
  type UsagePolicy,
} from '../api/characters'
import {
  activationOptions,
  classOptions,
  raceOptions,
  statOptions,
  usageOptions,
} from '../lib/characters'
import { getErrorMessage } from '../lib/errors'

interface CharacterDraft {
  name: string
  description: string
  race: CharacterRace
  level: number
  abilityScores: AbilityScores
  skills: CharacterSkill[]
  characterClass: CharacterClass
  visibility: CharacterVisibility
}

const initialDraft: CharacterDraft = {
  name: '',
  description: '',
  race: 'HUMAN',
  level: 1,
  abilityScores: { strength: 10, dexterity: 10, constitution: 10, intelligence: 10, wisdom: 10, charisma: 10 },
  skills: [],
  characterClass: 'FIGHTER',
  visibility: 'PRIVATE',
}

const scoreFields: ReadonlyArray<{ key: keyof AbilityScores, label: string, short: string }> = [
  { key: 'strength', label: 'Сила', short: 'STR' },
  { key: 'dexterity', label: 'Ловкость', short: 'DEX' },
  { key: 'constitution', label: 'Телосложение', short: 'CON' },
  { key: 'intelligence', label: 'Интеллект', short: 'INT' },
  { key: 'wisdom', label: 'Мудрость', short: 'WIS' },
  { key: 'charisma', label: 'Харизма', short: 'CHA' },
]

const newSkill = (): CharacterSkill => ({
  name: '',
  description: '',
  activationType: 'ACTIVE',
  effects: [],
  usagePolicy: 'NONE',
})

const newEffect = (): SkillEffect => ({ type: 'STAT_BONUS', stat: 'STR', amount: 1 })

function toDraft(character: Character): CharacterDraft {
  return {
    name: character.name,
    description: character.description,
    race: character.race,
    level: character.level,
    abilityScores: { ...character.abilityScores },
    skills: character.skills.map((skill) => ({ ...skill, effects: skill.effects.map((effect) => ({ ...effect })) })),
    characterClass: character.characterClass,
    visibility: character.visibility,
  }
}

export function CharacterEditorPage() {
  const characterIdParam = useParams().characterId
  const characterId = characterIdParam ? Number(characterIdParam) : null
  const editing = characterId !== null
  const invalidId = editing && (!Number.isInteger(characterId) || characterId <= 0)
  const navigate = useNavigate()
  const [draft, setDraft] = useState<CharacterDraft>(initialDraft)
  const [loading, setLoading] = useState(editing && !invalidId)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(invalidId ? 'Некорректный идентификатор персонажа.' : null)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    if (!editing || invalidId || characterId === null) return
    const controller = new AbortController()
    getCharacter(characterId, controller.signal)
      .then((character) => setDraft(toDraft(character)))
      .catch((requestError: unknown) => {
        if (requestError instanceof DOMException && requestError.name === 'AbortError') return
        setLoadError(getErrorMessage(requestError, 'Не удалось загрузить персонажа.'))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [characterId, editing, invalidId])

  function updateSkill(index: number, patch: Partial<CharacterSkill>) {
    setDraft((current) => ({
      ...current,
      skills: current.skills.map((skill, skillIndex) => skillIndex === index ? { ...skill, ...patch } : skill),
    }))
  }

  function updateEffect(skillIndex: number, effectIndex: number, patch: Partial<SkillEffect>) {
    const effects = draft.skills[skillIndex].effects.map((effect, index) =>
      index === effectIndex ? { ...effect, ...patch } : effect)
    updateSkill(skillIndex, { effects })
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    const cleanSkills = draft.skills.map(({ name, description, activationType, effects, usagePolicy }) => ({
      name: name.trim(),
      description: description.trim(),
      activationType,
      effects: effects.map((effect) => ({
        type: effect.type,
        stat: effect.type === 'STAT_BONUS' ? effect.stat : null,
        amount: effect.amount,
      })),
      usagePolicy,
    }))
    const basePayload = {
      name: draft.name.trim(),
      description: draft.description.trim(),
      race: draft.race,
      abilityScores: draft.abilityScores,
      skills: cleanSkills,
      characterClass: draft.characterClass,
      visibility: draft.visibility,
    }

    try {
      const saved = editing && characterId !== null
        ? await updateCharacter(characterId, { ...basePayload, level: draft.level } as UpdateCharacterPayload)
        : await createCharacter(basePayload)
      navigate(`/characters/${saved.id}`, { replace: true })
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Не удалось сохранить персонажа.'))
      setSubmitting(false)
    }
  }

  if (loading) return <main className="workspace-page"><div className="workspace-state" role="status">Загружаем редактор...</div></main>
  if (invalidId) return <main className="workspace-page"><div className="workspace-state" role="alert"><h1>Персонаж недоступен</h1><p>{error}</p></div></main>
  if (loadError) return <main className="workspace-page"><Link className="back-link" to="/characters"><ArrowLeft size={17} /> К персонажам</Link><div className="workspace-state" role="alert"><h1>Редактирование недоступно</h1><p>{loadError}</p></div></main>

  const cancelPath = editing && characterId !== null ? `/characters/${characterId}` : '/characters'

  return (
    <main className="workspace-page editor-page">
      <Link className="back-link" to={cancelPath}><ArrowLeft size={17} /> {editing ? 'К листу персонажа' : 'К персонажам'}</Link>
      <header className="editor-heading">
        <div><span className="eyebrow">{editing ? 'Редактирование листа' : 'Новый лист'}</span><h1>{editing ? draft.name || 'Персонаж' : 'Создание персонажа'}</h1><p>Заполните основные данные, характеристики и пользовательские навыки.</p></div>
      </header>

      <form className="character-form" onSubmit={(event) => void submit(event)}>
        {error && <div className="notice error" role="alert">{error}</div>}

        <section className="form-section" aria-labelledby="basic-title">
          <div className="form-section-heading"><span>01</span><div><h2 id="basic-title">Основные данные</h2><p>Имя, происхождение и доступ к листу.</p></div></div>
          <div className="form-grid two-columns">
            <div className="field-group full-width"><label htmlFor="character-editor-name">Имя</label><input id="character-editor-name" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} required maxLength={120} /></div>
            <div className="field-group"><label htmlFor="character-editor-race">Раса</label><select id="character-editor-race" value={draft.race} onChange={(event) => setDraft({ ...draft, race: event.target.value as CharacterRace })}>{raceOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></div>
            <div className="field-group"><label htmlFor="character-editor-class">Класс</label><select id="character-editor-class" value={draft.characterClass} onChange={(event) => setDraft({ ...draft, characterClass: event.target.value as CharacterClass })}>{classOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></div>
            {editing && <div className="field-group"><label htmlFor="character-editor-level">Уровень</label><input id="character-editor-level" type="number" min="1" max="20" value={draft.level} onChange={(event) => setDraft({ ...draft, level: Number(event.target.value) })} required /></div>}
            <div className="field-group"><label htmlFor="character-editor-visibility">Видимость</label><select id="character-editor-visibility" value={draft.visibility} onChange={(event) => setDraft({ ...draft, visibility: event.target.value as CharacterVisibility })}><option value="PRIVATE">Приватный</option><option value="PUBLIC">Публичный</option></select></div>
            <div className="field-group full-width"><label htmlFor="character-editor-description">Описание</label><textarea id="character-editor-description" rows={5} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} required maxLength={3000} placeholder="Предыстория, характер и важные детали персонажа" /></div>
          </div>
        </section>

        <section className="form-section" aria-labelledby="scores-title">
          <div className="form-section-heading"><span>02</span><div><h2 id="scores-title">Характеристики</h2><p>Все значения должны быть положительными.</p></div></div>
          <div className="score-editor-grid">
            {scoreFields.map((score) => <label key={score.key}><span>{score.label}</span><input type="number" min="1" value={draft.abilityScores[score.key]} onChange={(event) => setDraft({ ...draft, abilityScores: { ...draft.abilityScores, [score.key]: Number(event.target.value) } })} required /><small>{score.short}</small></label>)}
          </div>
        </section>

        <section className="form-section" aria-labelledby="skills-editor-title">
          <div className="form-section-heading form-section-heading-actions"><span>03</span><div><h2 id="skills-editor-title">Навыки</h2><p>Этот раздел можно оставить пустым.</p></div><button className="secondary-button compact-button" type="button" onClick={() => setDraft({ ...draft, skills: [...draft.skills, newSkill()] })}><Plus size={16} /> Добавить навык</button></div>
          {draft.skills.length === 0 && <p className="inline-empty">Пользовательские навыки ещё не добавлены.</p>}
          <div className="skill-editor-list">
            {draft.skills.map((skill, skillIndex) => (
              <fieldset className="skill-editor" key={skill.id ?? skillIndex}>
                <legend>Навык {skillIndex + 1}</legend>
                <button className="icon-button danger-icon" type="button" onClick={() => setDraft({ ...draft, skills: draft.skills.filter((_, index) => index !== skillIndex) })} title="Удалить навык" aria-label={`Удалить навык ${skillIndex + 1}`}><Trash2 size={17} /></button>
                <div className="form-grid two-columns">
                  <div className="field-group full-width"><label>Название</label><input value={skill.name} onChange={(event) => updateSkill(skillIndex, { name: event.target.value })} required maxLength={120} /></div>
                  <div className="field-group"><label>Тип активации</label><select value={skill.activationType} onChange={(event) => updateSkill(skillIndex, { activationType: event.target.value as ActivationType })}>{activationOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></div>
                  <div className="field-group"><label>Ограничение</label><select value={skill.usagePolicy} onChange={(event) => updateSkill(skillIndex, { usagePolicy: event.target.value as UsagePolicy })}>{usageOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></div>
                  <div className="field-group full-width"><label>Описание</label><textarea rows={3} value={skill.description} onChange={(event) => updateSkill(skillIndex, { description: event.target.value })} required maxLength={2000} /></div>
                </div>
                <div className="effect-editor-heading"><strong>Эффекты</strong><button className="text-link-button" type="button" onClick={() => updateSkill(skillIndex, { effects: [...skill.effects, newEffect()] })}><Plus size={15} /> Добавить эффект</button></div>
                <div className="effect-editor-list">
                  {skill.effects.map((effect, effectIndex) => (
                    <div className="effect-editor" key={effectIndex}>
                      <select aria-label="Тип эффекта" value={effect.type} onChange={(event) => { const type = event.target.value as EffectType; updateEffect(skillIndex, effectIndex, { type, stat: type === 'STAT_BONUS' ? effect.stat ?? 'STR' : null }) }}><option value="STAT_BONUS">Бонус характеристики</option><option value="DAMAGE_BONUS">Бонус урона</option></select>
                      {effect.type === 'STAT_BONUS' && <select aria-label="Характеристика" value={effect.stat ?? 'STR'} onChange={(event) => updateEffect(skillIndex, effectIndex, { stat: event.target.value as Stat })}>{statOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>}
                      <input aria-label="Размер бонуса" type="number" value={effect.amount} onChange={(event) => updateEffect(skillIndex, effectIndex, { amount: Number(event.target.value) })} required />
                      <button className="icon-button danger-icon" type="button" onClick={() => updateSkill(skillIndex, { effects: skill.effects.filter((_, index) => index !== effectIndex) })} title="Удалить эффект" aria-label="Удалить эффект"><Trash2 size={16} /></button>
                    </div>
                  ))}
                </div>
              </fieldset>
            ))}
          </div>
        </section>

        <div className="editor-actions"><Link className="secondary-button" to={cancelPath}>Отмена</Link><button className="primary-button" type="submit" disabled={submitting}><Save size={18} /> {submitting ? 'Сохраняем...' : 'Сохранить персонажа'}</button></div>
      </form>
    </main>
  )
}
