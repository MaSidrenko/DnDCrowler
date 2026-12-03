import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  getAdminDashboard,
  moderateAdminCampaign,
  moderateAdminUser,
  searchAdminCampaigns,
  searchAdminUsers,
  searchModerationActions,
} from './admin'

const jsonResponse = (body: unknown) => new Response(JSON.stringify(body), {
  status: 200,
  headers: { 'Content-Type': 'application/json' },
})

function csrfFetchMock() {
  return vi.fn()
    .mockResolvedValueOnce(jsonResponse({ headerName: 'X-CSRF-TOKEN', parameterName: '_csrf', token: 'csrf-token' }))
    .mockResolvedValueOnce(jsonResponse({ id: 42 }))
}

describe('admin API', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('loads the dashboard', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ totalUsers: 10 }))
    vi.stubGlobal('fetch', fetchMock)

    await getAdminDashboard()

    expect(fetchMock.mock.calls[0][0]).toBe('/api/admin/dashboard')
  })

  it('sends user filters and pagination', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ content: [] }))
    vi.stubGlobal('fetch', fetchMock)

    await searchAdminUsers({ query: 'alice smith', status: 'BLOCKED', role: 'USER', page: 2, size: 20 })

    expect(fetchMock.mock.calls[0][0]).toBe('/api/admin/users?query=alice+smith&status=BLOCKED&role=USER&page=2&size=20')
  })

  it('sends campaign and audit filters', async () => {
    const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(jsonResponse({ content: [] })))
    vi.stubGlobal('fetch', fetchMock)

    await searchAdminCampaigns({ moderationStatus: 'HIDDEN', campaignStatus: 'RECRUITING', page: 0, size: 20 })
    await searchModerationActions({ adminId: 1, targetType: 'CAMPAIGN', actionType: 'CAMPAIGN_HIDDEN', targetId: 7, page: 0, size: 20 })

    expect(fetchMock.mock.calls[0][0]).toBe('/api/admin/campaigns?moderationStatus=HIDDEN&campaignStatus=RECRUITING&page=0&size=20')
    expect(fetchMock.mock.calls[1][0]).toBe('/api/admin/moderation-actions?adminId=1&targetType=CAMPAIGN&actionType=CAMPAIGN_HIDDEN&targetId=7&page=0&size=20')
  })

  it('moderates a user with a CSRF token and reason', async () => {
    const fetchMock = csrfFetchMock()
    vi.stubGlobal('fetch', fetchMock)

    await moderateAdminUser(42, 'block', 'Repeated abuse')

    expect(fetchMock.mock.calls[1][0]).toBe('/api/admin/users/42/block')
    expect(fetchMock.mock.calls[1][1]).toMatchObject({ method: 'POST', body: JSON.stringify({ reason: 'Repeated abuse' }) })
    expect(new Headers(fetchMock.mock.calls[1][1].headers).get('X-CSRF-TOKEN')).toBe('csrf-token')
  })

  it('moderates a campaign with a reason', async () => {
    const fetchMock = csrfFetchMock()
    vi.stubGlobal('fetch', fetchMock)

    await moderateAdminCampaign(9, 'hide', 'Forbidden content')

    expect(fetchMock.mock.calls[1][0]).toBe('/api/admin/campaigns/9/hide')
    expect(fetchMock.mock.calls[1][1]).toMatchObject({ method: 'POST', body: JSON.stringify({ reason: 'Forbidden content' }) })
  })
})
