import { ArrowRight, Compass, Flag, LogIn, UsersRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { searchPublicCampaigns, type Campaign } from '../api/campaigns'
import { searchPublicCharacters, type Character } from '../api/characters'
import { useAuth } from '../auth/useAuth'
import { CampaignCard } from '../components/CampaignCard'
import { CharacterCard } from '../components/CharacterCard'

export function HomePage() {
  const { user } = useAuth()
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [characters, setCharacters] = useState<Character[]>([])
  const [loading, setLoading] = useState(true)
  const [unavailable, setUnavailable] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    Promise.all([
      searchPublicCampaigns({}, controller.signal),
      searchPublicCharacters({}, controller.signal),
    ])
      .then(([campaignResult, characterResult]) => {
        setCampaigns(campaignResult.slice(0, 3))
        setCharacters(characterResult.slice(0, 3))
      })
      .catch((requestError: unknown) => {
        if (requestError instanceof DOMException && requestError.name === 'AbortError') return
        setUnavailable(true)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [])

  return (
    <main className="home-page">
      <section className="home-intro">
        <div>
          <span className="eyebrow">Настольные приключения начинаются здесь</span>
          <h1>PartyForge</h1>
          <p>Открывайте кампании, знакомьтесь с героями сообщества и собирайте партию для следующей игры.</p>
        </div>
        <div className="home-actions">
          <Link className="primary-button" to="/campaigns"><Compass size={18} /> Найти кампанию</Link>
          {user ? (
            <Link className="secondary-button" to="/dashboard">Личный обзор <ArrowRight size={17} /></Link>
          ) : (
            <Link className="secondary-button" to="/login"><LogIn size={17} /> Войти</Link>
          )}
        </div>
      </section>

      {unavailable && <div className="notice error home-notice" role="alert">Не удалось загрузить подборки. Каталоги можно открыть напрямую.</div>}

      <section className="home-catalog-section" aria-labelledby="home-campaigns-title">
        <header>
          <div><Flag size={21} /><div><h2 id="home-campaigns-title">Открытые кампании</h2><p>Игры, в которых сейчас можно найти новую группу.</p></div></div>
          <Link to="/campaigns">Смотреть все <ArrowRight size={16} /></Link>
        </header>
        {loading ? <div className="home-loading" role="status">Загружаем кампании...</div> : campaigns.length > 0 ? (
          <div className="campaign-grid">{campaigns.map((campaign) => <CampaignCard campaign={campaign} key={campaign.id} />)}</div>
        ) : <div className="home-empty">Публичных кампаний пока нет.</div>}
      </section>

      <section className="home-catalog-section" aria-labelledby="home-characters-title">
        <header>
          <div><UsersRound size={21} /><div><h2 id="home-characters-title">Герои сообщества</h2><p>Публичные листы персонажей для идей и знакомства с игроками.</p></div></div>
          <Link to="/characters/public">Смотреть все <ArrowRight size={16} /></Link>
        </header>
        {loading ? <div className="home-loading" role="status">Загружаем персонажей...</div> : characters.length > 0 ? (
          <div className="character-grid">{characters.map((character) => <CharacterCard character={character} detailPath={`/characters/public/${character.id}`} key={character.id} />)}</div>
        ) : <div className="home-empty">Публичных персонажей пока нет.</div>}
      </section>
    </main>
  )
}
