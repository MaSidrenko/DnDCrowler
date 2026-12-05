import { Plus, Search, UsersRound, X } from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  searchPublicCharacters,
  type Character,
  type CharacterClass,
  type CharacterRace,
  type CharacterSearchFilters,
} from '../api/characters'
import { CharacterCard } from '../components/CharacterCard'
import { classOptions, raceOptions } from '../lib/characters'
import { getErrorMessage } from '../lib/errors'
import { useAuth } from '../auth/useAuth'

const validRace = new Set(raceOptions.map((option) => option.value))
const validClass = new Set(classOptions.map((option) => option.value))

export function PublicCharacterListPage() {
  const { user } = useAuth()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const [characters, setCharacters] = useState<Character[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const filters = useMemo<CharacterSearchFilters>(() => {
    const race = searchParams.get('race') as CharacterRace | null
    const characterClass = searchParams.get('characterClass') as CharacterClass | null
    return {
      name: searchParams.get('name')?.trim() || undefined,
      race: race && validRace.has(race) ? race : undefined,
      characterClass: characterClass && validClass.has(characterClass) ? characterClass : undefined,
    }
  }, [searchParams])

  useEffect(() => {
    const controller = new AbortController()
    // oxlint-disable-next-line react/set-state-in-effect -- synchronizes results with URL filters
    setLoading(true)
    setError(null)
    searchPublicCharacters(filters, controller.signal)
      .then(setCharacters)
      .catch((requestError: unknown) => {
        if (requestError instanceof DOMException && requestError.name === 'AbortError') return
        setError(getErrorMessage(requestError, 'Не удалось выполнить поиск.'))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [filters])

  function submitFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const next = new URLSearchParams()
    for (const key of ['name', 'race', 'characterClass']) {
      const value = String(data.get(key) ?? '').trim()
      if (value) next.set(key, value)
    }
    navigate({ search: next.toString() })
  }

  return (
    <main className="workspace-page">
      <header className="workspace-heading">
        <div>
          <span className="eyebrow">Галерея героев</span>
          <h1>Публичные персонажи</h1>
          <p>Просматривайте листы, которыми поделились другие игроки.</p>
        </div>
        <div className="catalog-heading-actions">
          {!loading && !error && <span className="result-count">Найдено: {characters.length}</span>}
          {user && <Link className="primary-button compact-button" to="/characters/new"><Plus size={16} /> Создать персонажа</Link>}
        </div>
      </header>

      <nav className="section-tabs" aria-label="Разделы персонажей">
        {user && <Link to="/characters">Мои персонажи</Link>}
        <Link className="active" to="/characters/public"><Search size={16} /> Публичные</Link>
      </nav>

      <form className="character-filters" key={searchParams.toString()} onSubmit={submitFilters}>
        <div className="field-group filter-search">
          <label htmlFor="character-name">Имя</label>
          <input id="character-name" name="name" defaultValue={filters.name ?? ''} placeholder="Например, Астарион" />
        </div>
        <div className="field-group">
          <label htmlFor="character-race">Раса</label>
          <select id="character-race" name="race" defaultValue={filters.race ?? ''}>
            <option value="">Любая</option>
            {raceOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </div>
        <div className="field-group">
          <label htmlFor="character-class">Класс</label>
          <select id="character-class" name="characterClass" defaultValue={filters.characterClass ?? ''}>
            <option value="">Любой</option>
            {classOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </div>
        <div className="filter-actions">
          <button className="primary-button" type="submit"><Search size={17} /> Найти</button>
          <button
            className="icon-button filter-reset"
            type="button"
            title="Сбросить фильтры"
            aria-label="Сбросить фильтры"
            onClick={(event) => {
              event.currentTarget.form?.reset()
              navigate({ search: '' }, { replace: true })
            }}
          >
            <X size={19} />
          </button>
        </div>
      </form>

      {loading && <div className="workspace-state" role="status">Ищем персонажей...</div>}
      {!loading && error && <div className="workspace-state" role="alert"><h2>Поиск недоступен</h2><p>{error}</p></div>}
      {!loading && !error && characters.length === 0 && (
        <section className="workspace-state empty-state"><UsersRound size={32} /><h2>Ничего не найдено</h2><p>Попробуйте изменить или сбросить фильтры.</p></section>
      )}
      {!loading && !error && characters.length > 0 && (
        <section className="character-grid" aria-label="Публичные персонажи">
          {characters.map((character) => <CharacterCard key={character.id} character={character} detailPath={`/characters/public/${character.id}`} />)}
        </section>
      )}
    </main>
  )
}
