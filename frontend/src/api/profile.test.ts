import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  changeMyPassword,
  deleteMyAvatar,
  getMyProfile,
  updateMyAvatar,
  updateMyProfile,
} from './profile'

function csrfFetchMock(responseBody = '{}', responseStatus = 200) {
  return vi.fn()
    .mockResolvedValueOnce(new Response(JSON.stringify({
      headerName: 'X-CSRF-TOKEN',
      parameterName: '_csrf',
      token: 'csrf-token',
    }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
    .mockResolvedValueOnce(new Response(responseStatus === 204 ? null : responseBody, {
      status: responseStatus,
      headers: responseStatus === 204 ? undefined : { 'Content-Type': 'application/json' },
    }))
}

describe('profile API', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('loads the current profile', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ userId: 7 }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }))
    vi.stubGlobal('fetch', fetchMock)

    await getMyProfile()

    expect(fetchMock.mock.calls[0][0]).toBe('/api/users/me')
  })

  it('updates the username with CSRF protection', async () => {
    const fetchMock = csrfFetchMock()
    vi.stubGlobal('fetch', fetchMock)

    await updateMyProfile('Alice')

    expect(fetchMock.mock.calls[1][0]).toBe('/api/users/me')
    expect(fetchMock.mock.calls[1][1]).toMatchObject({ method: 'PUT', body: JSON.stringify({ username: 'Alice' }) })
  })

  it('uploads avatar as multipart data without overriding its content type', async () => {
    const fetchMock = csrfFetchMock()
    vi.stubGlobal('fetch', fetchMock)
    const file = new File(['avatar'], 'avatar.webp', { type: 'image/webp' })

    await updateMyAvatar(file)

    const request = fetchMock.mock.calls[1][1]
    const headers = new Headers(request.headers)
    expect(fetchMock.mock.calls[1][0]).toBe('/api/users/me/avatar')
    expect(request).toMatchObject({ method: 'PUT' })
    expect(request.body).toBeInstanceOf(FormData)
    expect(headers.get('Content-Type')).toBeNull()
    expect(headers.get('X-CSRF-TOKEN')).toBe('csrf-token')
  })

  it('deletes an avatar through the protected endpoint', async () => {
    const deleteMock = csrfFetchMock('', 204)
    vi.stubGlobal('fetch', deleteMock)

    await deleteMyAvatar()

    expect(deleteMock.mock.calls[1][0]).toBe('/api/users/me/avatar')
    expect(deleteMock.mock.calls[1][1]).toMatchObject({ method: 'DELETE' })
  })

  it('changes the current user password', async () => {
    const passwordMock = csrfFetchMock('', 204)
    vi.stubGlobal('fetch', passwordMock)

    await changeMyPassword('old-secret', 'new-secret')

    expect(passwordMock.mock.calls[1][0]).toBe('/api/users/me/password')
    expect(passwordMock.mock.calls[1][1]).toMatchObject({
      method: 'PUT',
      body: JSON.stringify({ currentPassword: 'old-secret', newPassword: 'new-secret' }),
    })
  })
})
