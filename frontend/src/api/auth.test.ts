import { afterEach, describe, expect, it, vi } from 'vitest'
import { login, register } from './auth'

describe('auth API', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('adds the Spring CSRF header when logging in', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({
        headerName: 'X-CSRF-TOKEN', parameterName: '_csrf', token: 'csrf-value',
      }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
      .mockResolvedValueOnce(new Response(JSON.stringify({
        userId: 7, userName: 'Aria', email: 'aria@example.com', role: 'USER',
      }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
    vi.stubGlobal('fetch', fetchMock)

    await login({ email: 'aria@example.com', password: 'secret123' })

    expect(fetchMock).toHaveBeenCalledTimes(2)
    const loginInit = fetchMock.mock.calls[1][1] as RequestInit
    expect(new Headers(loginInit.headers).get('X-CSRF-TOKEN')).toBe('csrf-value')
    expect(loginInit.credentials).toBe('include')
  })

  it('registers without requesting CSRF for the public endpoint', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      userId: 8, userName: 'Mira', email: 'mira@example.com',
    }), { status: 201, headers: { 'Content-Type': 'application/json' } }))
    vi.stubGlobal('fetch', fetchMock)

    await register({ userName: 'Mira', email: 'mira@example.com', password: 'secret123' })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0][0]).toBe('/api/auth/register')
  })
})
