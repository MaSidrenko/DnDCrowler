import { apiRequest, csrfRequest } from './http'

export type CharacterRace =
  | 'HUMAN'
  | 'ELF'
  | 'TIEFLING'
  | 'TABAXI'
  | 'DROW'
  | 'HALF_ELF'
  | 'GNOME'
  | 'HALF_ORC'
  | 'DWARF'
  | 'DRAGONBORN'

export type CharacterClass = 'FIGHTER' | 'WIZARD' | 'ROGUE' | 'MONK'
export type CharacterVisibility = 'PRIVATE' | 'PUBLIC'
export type ActivationType = 'PASSIVE' | 'ACTIVE' | 'TRIGGERED'
export type UsagePolicy = 'ONE_DAY' | 'ONE_FIGHT' | 'ONE' | 'NONE'
export type EffectType = 'STAT_BONUS' | 'DAMAGE_BONUS'
export type Stat = 'STR' | 'DEX' | 'CON' | 'INT' | 'WIS' | 'CHA'

export interface AbilityScores {
  strength: number
  dexterity: number
  constitution: number
  intelligence: number
  wisdom: number
  charisma: number
}

export interface SkillEffect {
  type: EffectType
  stat: Stat | null
  amount: number
}

export interface CharacterSkill {
  id?: number
  name: string
  description: string
  activationType: ActivationType
  effects: SkillEffect[]
  usagePolicy: UsagePolicy
}

export interface Character {
  id: number
  ownerId: number
  name: string
  description: string
  race: CharacterRace
  level: number
  abilityScores: AbilityScores
  skills: CharacterSkill[]
  characterClass: CharacterClass
  visibility: CharacterVisibility
}

export interface CreateCharacterPayload {
  name: string
  description: string
  race: CharacterRace
  abilityScores: AbilityScores
  skills: CharacterSkill[]
  characterClass: CharacterClass
  visibility: CharacterVisibility
}

export interface UpdateCharacterPayload extends CreateCharacterPayload {
  level: number
}

export interface CharacterSearchFilters {
  name?: string
  race?: CharacterRace
  characterClass?: CharacterClass
}

export const getMyCharacters = (signal?: AbortSignal) =>
  apiRequest<Character[]>('/api/characters/me', { signal })

export const getCharacter = (characterId: number, signal?: AbortSignal) =>
  apiRequest<Character>(`/api/characters/${characterId}`, { signal })

export const getPublicCharacter = (characterId: number, signal?: AbortSignal) =>
  apiRequest<Character>(`/api/characters/public/${characterId}`, { signal })

export function searchPublicCharacters(filters: CharacterSearchFilters, signal?: AbortSignal) {
  const search = new URLSearchParams()
  if (filters.name) search.set('name', filters.name)
  if (filters.race) search.set('race', filters.race)
  if (filters.characterClass) search.set('characterClass', filters.characterClass)
  const query = search.size ? `?${search}` : ''
  return apiRequest<Character[]>(`/api/characters/public${query}`, { signal })
}

export const createCharacter = (payload: CreateCharacterPayload) =>
  csrfRequest<Character>('/api/characters', {
    method: 'POST',
    body: JSON.stringify(payload),
  })

export const updateCharacter = (characterId: number, payload: UpdateCharacterPayload) =>
  csrfRequest<Character>(`/api/characters/${characterId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
