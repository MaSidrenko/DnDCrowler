import { afterEach, describe, expect, it, vi } from 'vitest'
import { getMyCampaigns, getPublicCampaign, searchPublicCampaigns } from './campaigns'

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
})
