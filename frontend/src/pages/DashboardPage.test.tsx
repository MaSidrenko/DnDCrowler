import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as applicationApi from '../api/campaignApplications'
import * as campaignApi from '../api/campaigns'
import * as characterApi from '../api/characters'
import { AuthContext, type AuthContextValue } from '../auth/auth-context'
import { DashboardPage } from './DashboardPage'

vi.mock('../api/campaignApplications')
vi.mock('../api/campaigns')
vi.mock('../api/characters')

const authValue: AuthContextValue = {
  status: 'authenticated',
  user: { userId: 1, userName: 'Алиса', email: 'alice@example.com', role: 'USER' },
  avatarRevision: 0,
  signIn: vi.fn(),
  signOut: vi.fn(),
  refreshSession: vi.fn(),
  refreshAvatar: vi.fn(),
}

function renderDashboard() {
  return render(
    <AuthContext.Provider value={authValue}>
      <MemoryRouter><DashboardPage /></MemoryRouter>
    </AuthContext.Provider>,
  )
}

describe('DashboardPage', () => {
  afterEach(cleanup)

  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(characterApi.getMyCharacters).mockResolvedValue([{
      id: 11,
      ownerId: 1,
      name: 'Ария',
      description: 'Следопыт из северных земель',
      race: 'ELF',
      level: 4,
      abilityScores: { strength: 10, dexterity: 16, constitution: 12, intelligence: 11, wisdom: 14, charisma: 9 },
      skills: [],
      characterClass: 'ROGUE',
      visibility: 'PUBLIC',
    }])
    vi.mocked(campaignApi.getMyCampaigns).mockResolvedValue([{
      id: 21,
      gameMasterId: 1,
      name: 'Тени над портом',
      description: 'Городское приключение',
      status: 'RECRUITING',
      format: 'ONLINE',
      maxPlayerCount: 5,
      minLevel: 3,
      maxLevel: 6,
      schedule: { dayOfWeek: 'SATURDAY', startTime: '18:00:00', timeZone: 'Europe/Moscow' },
      requirements: '',
      createdAt: '2026-11-01T10:00:00Z',
      updatedAt: '2026-12-01T10:00:00Z',
    }])
    vi.mocked(applicationApi.getMyApplications).mockResolvedValue([{
      id: 31,
      campaignId: 22,
      applicantId: 1,
      characterId: 11,
      status: 'PENDING',
      message: null,
      createdAt: '2026-12-01T11:00:00Z',
      updatedAt: '2026-12-01T11:00:00Z',
    }])
    vi.mocked(applicationApi.getApplicationsForCampaigns).mockResolvedValue([{
      id: 32,
      campaignId: 21,
      applicantId: 2,
      characterId: 12,
      status: 'PENDING',
      message: 'Хочу присоединиться',
      createdAt: '2026-12-02T11:00:00Z',
      updatedAt: '2026-12-02T11:00:00Z',
    }])
    vi.mocked(applicationApi.getMyMemberships).mockResolvedValue([{
      id: 41,
      campaignId: 23,
      userId: 1,
      characterId: 11,
      joinedAt: '2026-11-20T11:00:00Z',
    }])
  })

  it('shows account metrics and recent activity', async () => {
    renderDashboard()

    expect(screen.getByText('Собираем данные аккаунта...')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Мои персонажи' })).toBeInTheDocument()
    expect(screen.getByText('Ария')).toBeInTheDocument()
    expect(screen.getAllByText('Тени над портом')).toHaveLength(2)
    expect(screen.getByText('Кампания #22')).toBeInTheDocument()
    expect(screen.getByText('Кампания #23')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Входящие заявки' })).toBeInTheDocument()
    expect(screen.getByText('Игрок #2 · персонаж #12')).toBeInTheDocument()
    expect(screen.getAllByText('1')).toHaveLength(4)
  })

  it('shows a useful error when dashboard data cannot be loaded', async () => {
    vi.mocked(characterApi.getMyCharacters).mockRejectedValue(new Error('Network failed'))

    renderDashboard()

    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Не удалось загрузить обзор аккаунта.'))
    expect(screen.queryByRole('heading', { name: 'Мои персонажи' })).not.toBeInTheDocument()
  })
})
