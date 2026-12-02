import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  acceptCampaignApplication,
  leaveCampaign,
  rejectCampaignApplication,
  removeCampaignMember,
  submitCampaignApplication,
  withdrawCampaignApplication,
} from './campaignApplications'

const csrfResponse = () => new Response(JSON.stringify({
  headerName: 'X-CSRF-TOKEN', parameterName: '_csrf', token: 'csrf-value',
}), { status: 200, headers: { 'Content-Type': 'application/json' } })

const applicationResponse = () => new Response(JSON.stringify({
  id: 8,
  campaignId: 4,
  applicantId: 7,
  characterId: 21,
  status: 'PENDING',
  message: 'Готов играть по пятницам',
  createdAt: '2026-12-01T10:00:00Z',
  updatedAt: '2026-12-01T10:00:00Z',
}), { status: 200, headers: { 'Content-Type': 'application/json' } })

describe('campaign application API', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('submits the selected character and message with CSRF', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(csrfResponse())
      .mockResolvedValueOnce(applicationResponse())
    vi.stubGlobal('fetch', fetchMock)

    await submitCampaignApplication(4, { characterId: 21, message: 'Готов играть по пятницам' })

    expect(fetchMock.mock.calls[1][0]).toBe('/api/campaigns/4/applications')
    const init = fetchMock.mock.calls[1][1] as RequestInit
    expect(init.method).toBe('POST')
    expect(new Headers(init.headers).get('X-CSRF-TOKEN')).toBe('csrf-value')
    expect(JSON.parse(String(init.body))).toEqual({ characterId: 21, message: 'Готов играть по пятницам' })
  })

  it.each([
    ['accept', acceptCampaignApplication, '/api/campaign-applications/8/accept'],
    ['reject', rejectCampaignApplication, '/api/campaign-applications/8/reject'],
    ['withdraw', withdrawCampaignApplication, '/api/campaign-applications/8/withdraw'],
  ])('uses the %s status endpoint', async (_name, action, expectedPath) => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(csrfResponse())
      .mockResolvedValueOnce(applicationResponse())
    vi.stubGlobal('fetch', fetchMock)

    await action(8)

    expect(fetchMock.mock.calls[1][0]).toBe(expectedPath)
    expect((fetchMock.mock.calls[1][1] as RequestInit).method).toBe('POST')
  })

  it('uses separate DELETE endpoints for removing a member and leaving a campaign', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(csrfResponse())
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(csrfResponse())
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
    vi.stubGlobal('fetch', fetchMock)

    await removeCampaignMember(4, 12)
    await leaveCampaign(4)

    expect(fetchMock.mock.calls[1][0]).toBe('/api/campaigns/4/members/12')
    expect((fetchMock.mock.calls[1][1] as RequestInit).method).toBe('DELETE')
    expect(fetchMock.mock.calls[3][0]).toBe('/api/campaigns/4/membership')
    expect((fetchMock.mock.calls[3][1] as RequestInit).method).toBe('DELETE')
  })
})
