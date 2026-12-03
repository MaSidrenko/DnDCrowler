import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  changeCampaignStatus,
  createCampaign,
  getMyCampaigns,
  getPublicCampaign,
  searchPublicCampaigns,
  updateCampaign,
  type CampaignPayload,
} from './campaigns'

const payload: CampaignPayload = {
  name: 'Curse of Strahd',
  description: 'Gothic horror campaign',
  format: 'ONLINE',
  maxPlayerCount: 5,
  minLevel: 3,
  maxLevel: 8,
  schedule: { dayOfWeek: 'SATURDAY', startTime: '18:00', timeZone: 'Europe/Moscow' },
  requirements: 'Stable attendance',
}

function csrfFetchMock() {
  return vi.fn()
    .mockResolvedValueOnce(new Response(JSON.stringify({
      headerName: 'X-CSRF-TOKEN',
      parameterName: '_csrf',
      token: 'csrf-token',
    }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
    .mockResolvedValueOnce(new Response(JSON.stringify({ id: 42 }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }))
}

describe('campaign API', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('sends combined public campaign filters', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('[]', {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }))
    vi.stubGlobal('fetch', fetchMock)

    await searchPublicCampaigns({
      name: 'Curse of Strahd',
      format: 'ONLINE',
      characterLevel: 5,
      dayOfWeek: 'SATURDAY',
    })

    expect(fetchMock.mock.calls[0][0]).toBe(
      '/api/campaigns/public?name=Curse+of+Strahd&format=ONLINE&characterLevel=5&dayOfWeek=SATURDAY',
    )
  })

  it('loads a public campaign by id', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ id: 42 }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }))
    vi.stubGlobal('fetch', fetchMock)

    await getPublicCampaign(42)

    expect(fetchMock.mock.calls[0][0]).toBe('/api/campaigns/public/42')
  })

  it('loads campaigns owned by the current game master', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('[]', {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }))
    vi.stubGlobal('fetch', fetchMock)

    await getMyCampaigns()

    expect(fetchMock.mock.calls[0][0]).toBe('/api/campaigns/me')
  })

  it('creates a campaign with CSRF protection', async () => {
    const fetchMock = csrfFetchMock()
    vi.stubGlobal('fetch', fetchMock)

    await createCampaign(payload)

    expect(fetchMock.mock.calls[1][0]).toBe('/api/campaigns')
    expect(fetchMock.mock.calls[1][1]).toMatchObject({ method: 'POST', body: JSON.stringify(payload) })
    expect(new Headers(fetchMock.mock.calls[1][1].headers).get('X-CSRF-TOKEN')).toBe('csrf-token')
  })

  it('updates the selected campaign', async () => {
    const fetchMock = csrfFetchMock()
    vi.stubGlobal('fetch', fetchMock)

    await updateCampaign(42, payload)

    expect(fetchMock.mock.calls[1][0]).toBe('/api/campaigns/42')
    expect(fetchMock.mock.calls[1][1]).toMatchObject({ method: 'PUT', body: JSON.stringify(payload) })
  })

  it('executes a campaign status transition', async () => {
    const fetchMock = csrfFetchMock()
    vi.stubGlobal('fetch', fetchMock)

    await changeCampaignStatus(42, 'publish')

    expect(fetchMock.mock.calls[1][0]).toBe('/api/campaigns/42/publish')
    expect(fetchMock.mock.calls[1][1]).toMatchObject({ method: 'POST' })
  })
})
