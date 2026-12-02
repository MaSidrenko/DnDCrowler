import { Plus, Search, UsersRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getMyCharacters, type Character } from '../api/characters'
import { CharacterCard } from '../components/CharacterCard'
import { getErrorMessage } from '../lib/errors'

export function CharacterListPage() {
  const [characters, setCharacters] = useState<Character[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    getMyCharacters(controller.signal)
      .then(setCharacters)
      .catch((requestError: unknown) => {
        if (requestError instanceof DOMException && requestError.name === 'AbortError') return
        setError(getErrorMessage(requestError, 'Не удалось загрузить персонажей.'))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [])

  return (
    <main className="workspace-page">
      <header className="workspace-heading">
        <div>
          <span className="eyebrow">Листы персонажей</span>
          <h1>Мои персонажи</h1>
          <p>Создавайте героев и готовьте их к участию в кампаниях.</p>
        </div>
        <Link className="primary-button" to="/characters/new"><Plus size={18} /> Создать</Link>
      </header>

      <nav className="section-tabs" aria-label="Разделы персонажей">
        <Link className="active" to="/characters">Мои персонажи</Link>
        <Link to="/characters/public"><Search size={16} /> Публичные</Link>
      </nav>

      {loading && <div className="workspace-state" role="status">Загружаем персонажей...</div>}
      {!loading && error && <div className="workspace-state" role="alert"><h2>Не удалось открыть список</h2><p>{error}</p></div>}
      {!loading && !error && characters.length === 0 && (
        <section className="workspace-state empty-state">
          <UsersRound size={32} />
          <h2>Пока нет персонажей</h2>
          <p>Создайте первый лист: персонаж начнёт с первого уровня.</p>
          <Link className="primary-button" to="/characters/new"><Plus size={18} /> Создать персонажа</Link>
        </section>
      )}
      {!loading && !error && characters.length > 0 && (
        <section className="character-grid" aria-label="Мои персонажи">
          {characters.map((character) => <CharacterCard key={character.id} character={character} />)}
        </section>
      )}
    </main>
  )
}
