import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiRequest } from './http'

describe('apiRequest', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('reads an RFC 9457 problem response with a +json content type', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({
      title: 'Conflict',
      status: 409,
      detail: 'Email already registered.',
    }), {
      status: 409,
      headers: { 'Content-Type': 'application/problem+json' },
    })))

    await expect(apiRequest('/api/auth/register')).rejects.toMatchObject({
      name: 'ApiError',
      status: 409,
      message: 'Email already registered.',
    })
  })
})
