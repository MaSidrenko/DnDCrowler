import { Plus, SearchX, Settings2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { searchPublicCampaigns, type Campaign, type CampaignFilters, type CampaignFormat, type DayOfWeek } from '../api/campaigns'
import { useAuth } from '../auth/useAuth'
import { CampaignCard } from '../components/CampaignCard'
import { CampaignFiltersForm } from '../components/CampaignFilters'
import { getErrorMessage } from '../lib/errors'

const formats = new Set<CampaignFormat>(['ONLINE', 'OFFLINE', 'HYBRID'])
const days = new Set<DayOfWeek>(['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'])

function filtersFromParams(params: URLSearchParams): CampaignFilters {
  const name = params.get('name')?.trim() || undefined
  const rawFormat = params.get('format') as CampaignFormat | null
  const rawDay = params.get('dayOfWeek') as DayOfWeek | null
  const rawLevel = Number(params.get('characterLevel'))

  return {
    name,
    format: rawFormat && formats.has(rawFormat) ? rawFormat : undefined,
    characterLevel: Number.isInteger(rawLevel) && rawLevel >= 1 && rawLevel <= 20 ? rawLevel : undefined,
    dayOfWeek: rawDay && days.has(rawDay) ? rawDay : undefined,
  }
}

export function CampaignListPage() {
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const query = searchParams.toString()
  const filters = useMemo(() => filtersFromParams(new URLSearchParams(query)), [query])
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    // oxlint-disable-next-line react/set-state-in-effect -- synchronizes the view with a new API query
    setLoading(true)
    setError(null)

    searchPublicCampaigns(filters, controller.signal)
      .then(setCampaigns)
      .catch((requestError: unknown) => {
        if (requestError instanceof DOMException && requestError.name === 'AbortError') return
        setError(getErrorMessage(requestError, 'Не удалось загрузить кампании.'))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [filters, reloadKey])

  function applyFilters(formData: FormData) {
    const params = new URLSearchParams()
    for (const key of ['name', 'format', 'characterLevel', 'dayOfWeek']) {
      const value = formData.get(key)?.toString().trim()
      if (value) params.set(key, value)
    }
    setSearchParams(params)
  }

  return (
    <main className="campaign-list-page">
      <header className="catalog-heading">
        <div>
          <span className="eyebrow">Поиск группы</span>
          <h1>Кампании</h1>
          <p>Открытые наборы для персонажей с 1 по 20 уровень.</p>
        </div>
        <div className="catalog-heading-actions">
          {!loading && !error && <span className="result-count">Найдено: {campaigns.length}</span>}
          {user && (
            <div className="heading-actions">
              <Link className="secondary-button compact-button" to="/campaign-management"><Settings2 size={16} /> Мои кампании</Link>
              <Link className="primary-button compact-button" to="/campaign-management/new"><Plus size={16} /> Создать кампанию</Link>
            </div>
          )}
        </div>
      </header>

      <CampaignFiltersForm
        filters={filters}
        onSubmit={applyFilters}
        onReset={() => setSearchParams(new URLSearchParams(), { replace: true })}
      />

      {loading && (
        <div className="campaign-grid" aria-label="Загрузка кампаний">
          {[0, 1, 2].map((item) => <div className="campaign-card skeleton-card" key={item} />)}
        </div>
      )}

      {!loading && error && (
        <section className="catalog-state" role="alert">
          <SearchX size={30} />
          <h2>Кампании не загрузились</h2>
          <p>{error}</p>
          <button className="secondary-button" type="button" onClick={() => setReloadKey((value) => value + 1)}>Повторить</button>
        </section>
      )}

      {!loading && !error && campaigns.length === 0 && (
        <section className="catalog-state">
          <SearchX size={30} />
          <h2>Подходящих кампаний нет</h2>
          <p>Измените или сбросьте параметры поиска.</p>
        </section>
      )}

      {!loading && !error && campaigns.length > 0 && (
        <section className="campaign-grid" aria-label="Найденные кампании">
          {campaigns.map((campaign) => <CampaignCard campaign={campaign} key={campaign.id} />)}
        </section>
      )}
    </main>
  )
}
