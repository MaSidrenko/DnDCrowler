import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as applicationApi from '../api/campaignApplications'
import * as campaignApi from '../api/campaigns'
import { MyApplicationsPage } from './MyApplicationsPage'

vi.mock('../api/campaignApplications')
vi.mock('../api/campaigns')

describe('MyApplicationsPage', () => {
  afterEach(cleanup)

  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(applicationApi.getMyApplications).mockResolvedValue([])
    vi.mocked(applicationApi.getMyMemberships).mockResolvedValue([])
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
  })

  it('shows incoming applications for campaigns owned by the current user', async () => {
    render(<MemoryRouter><MyApplicationsPage /></MemoryRouter>)

    expect(await screen.findByRole('heading', { name: 'Заявки в мои кампании' })).toBeInTheDocument()
    expect(screen.getByText('Тени над портом')).toBeInTheDocument()
    expect(screen.getByText(/Игрок #2 · персонаж #12/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Рассмотреть' })).toHaveAttribute('href', '/campaign-management/21')
    expect(screen.queryByRole('link', { name: 'Я мастер' })).not.toBeInTheDocument()
  })
})
