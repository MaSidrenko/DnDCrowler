import { Search, X } from 'lucide-react'
import type { CampaignFilters } from '../api/campaigns'
import { campaignFormats, weekDays } from '../lib/campaigns'

interface CampaignFiltersProps {
  filters: CampaignFilters
  onSubmit: (formData: FormData) => void
  onReset: () => void
}

export function CampaignFiltersForm({ filters, onSubmit, onReset }: CampaignFiltersProps) {
  return (
    <form
      className="campaign-filters"
      key={JSON.stringify(filters)}
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit(new FormData(event.currentTarget))
      }}
    >
      <div className="filter-search">
        <label htmlFor="campaign-name">Название</label>
        <div className="input-with-actions">
          <Search size={18} aria-hidden="true" />
          <input id="campaign-name" name="name" defaultValue={filters.name} placeholder="Например, Проклятие Страда" />
        </div>
      </div>
      <div className="filter-field">
        <label htmlFor="campaign-format">Формат</label>
        <select id="campaign-format" name="format" defaultValue={filters.format ?? ''}>
          <option value="">Любой</option>
          {campaignFormats.map((format) => <option key={format.value} value={format.value}>{format.label}</option>)}
        </select>
      </div>
      <div className="filter-field">
        <label htmlFor="character-level">Уровень героя</label>
        <input id="character-level" name="characterLevel" type="number" min="1" max="20" defaultValue={filters.characterLevel ?? ''} placeholder="1–20" />
      </div>
      <div className="filter-field">
        <label htmlFor="campaign-day">День игры</label>
        <select id="campaign-day" name="dayOfWeek" defaultValue={filters.dayOfWeek ?? ''}>
          <option value="">Любой</option>
          {weekDays.map((day) => <option key={day.value} value={day.value}>{day.label}</option>)}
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
            onReset()
          }}
        >
          <X size={19} />
        </button>
      </div>
    </form>
  )
}
