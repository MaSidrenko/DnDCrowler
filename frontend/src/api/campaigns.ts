import { apiRequest, csrfRequest } from './http'

export type CampaignFormat = 'ONLINE' | 'OFFLINE' | 'HYBRID'
export type CampaignStatus = 'DRAFT' | 'RECRUITING' | 'FULL' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED'
export type DayOfWeek = 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY'

export interface CampaignSchedule {
  dayOfWeek: DayOfWeek
  startTime: string
  timeZone: string
}

export interface Campaign {
  id: number
  gameMasterId: number
  name: string
  description: string
  status: CampaignStatus
  format: CampaignFormat
  maxPlayerCount: number
  minLevel: number
  maxLevel: number
  schedule: CampaignSchedule
  requirements: string
  createdAt: string
  updatedAt: string
}

export interface CampaignFilters {
  name?: string
  format?: CampaignFormat
  characterLevel?: number
  dayOfWeek?: DayOfWeek
}

export interface CampaignPayload {
  name: string
  description: string
  format: CampaignFormat
  maxPlayerCount: number
  minLevel: number
  maxLevel: number
  schedule: CampaignSchedule
  requirements: string
}

function campaignQuery(filters: CampaignFilters): string {
  const params = new URLSearchParams()
  if (filters.name) params.set('name', filters.name)
  if (filters.format) params.set('format', filters.format)
  if (filters.characterLevel) params.set('characterLevel', filters.characterLevel.toString())
  if (filters.dayOfWeek) params.set('dayOfWeek', filters.dayOfWeek)
  const query = params.toString()
  return query ? `?${query}` : ''
}

export function searchPublicCampaigns(filters: CampaignFilters, signal?: AbortSignal): Promise<Campaign[]> {
  return apiRequest<Campaign[]>(`/api/campaigns/public${campaignQuery(filters)}`, { signal })
}

export function getPublicCampaign(campaignId: number, signal?: AbortSignal): Promise<Campaign> {
  return apiRequest<Campaign>(`/api/campaigns/public/${campaignId}`, { signal })
}

export const getMyCampaigns = (signal?: AbortSignal) =>
  apiRequest<Campaign[]>('/api/campaigns/me', { signal })

export const getMyCampaign = (campaignId: number, signal?: AbortSignal) =>
  apiRequest<Campaign>(`/api/campaigns/me/${campaignId}`, { signal })

export const createCampaign = (payload: CampaignPayload) =>
  csrfRequest<Campaign>('/api/campaigns', {
    method: 'POST',
    body: JSON.stringify(payload),
  })

export const updateCampaign = (campaignId: number, payload: CampaignPayload) =>
  csrfRequest<Campaign>(`/api/campaigns/${campaignId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })

export type CampaignStatusAction = 'publish' | 'start' | 'complete' | 'cancel'

export const changeCampaignStatus = (campaignId: number, action: CampaignStatusAction) =>
  csrfRequest<Campaign>(`/api/campaigns/${campaignId}/${action}`, { method: 'POST' })
