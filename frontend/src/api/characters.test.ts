import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createCharacter,
  getPublicCharacter,
  searchPublicCharacters,
  updateCharacter,
  type CreateCharacterPayload,
} from './characters'

const characterPayload: CreateCharacterPayload = {
  name: 'Aria',
  description: 'Следопыт из северных земель',
  race: 'ELF',
  abilityScores: {
    strength: 10,
    dexterity: 16,
    constitution: 12,
    intelligence: 11,
    wisdom: 14,
    charisma: 9,
  },
  skills: [],
  characterClass: 'ROGUE',
  visibility: 'PRIVATE',
}

describe('character API', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('sends combined public character filters', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('[]', {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }))
    vi.stubGlobal('fetch', fetchMock)

    await searchPublicCharacters({ name: 'Aria', race: 'ELF', characterClass: 'ROGUE' })

    expect(fetchMock.mock.calls[0][0]).toBe('/api/characters/public?name=Aria&race=ELF&characterClass=ROGUE')
  })

  it('loads a public character through the anonymous endpoint', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      id: 21,
      ownerId: 7,
      level: 1,
      ...characterPayload,
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }))
    vi.stubGlobal('fetch', fetchMock)

    await getPublicCharacter(21)

    expect(fetchMock.mock.calls[0][0]).toBe('/api/characters/public/21')
  })

  it('creates a character with CSRF and without an owner supplied by the client', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({
        headerName: 'X-CSRF-TOKEN', parameterName: '_csrf', token: 'csrf-value',
      }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: 21, ...characterPayload }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      }))
    vi.stubGlobal('fetch', fetchMock)

    await createCharacter(characterPayload)

    const createInit = fetchMock.mock.calls[1][1] as RequestInit
    expect(fetchMock.mock.calls[1][0]).toBe('/api/characters')
    expect(createInit.method).toBe('POST')
    expect(new Headers(createInit.headers).get('X-CSRF-TOKEN')).toBe('csrf-value')
    expect(JSON.parse(String(createInit.body))).not.toHaveProperty('ownerId')
  })

  it('updates the selected character with PUT', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({
        headerName: 'X-CSRF-TOKEN', parameterName: '_csrf', token: 'csrf-value',
      }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: 21, ...characterPayload, level: 4 }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }))
    vi.stubGlobal('fetch', fetchMock)

    await updateCharacter(21, { ...characterPayload, level: 4 })

    expect(fetchMock.mock.calls[1][0]).toBe('/api/characters/21')
    expect((fetchMock.mock.calls[1][1] as RequestInit).method).toBe('PUT')
  })
})
