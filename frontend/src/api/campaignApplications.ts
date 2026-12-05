import { apiRequest, csrfRequest } from './http'

export type CampaignApplicationStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'WITHDRAWN'

export interface CampaignApplication {
  id: number
  campaignId: number
  applicantId: number
  characterId: number
  status: CampaignApplicationStatus
  message: string | null
  createdAt: string
  updatedAt: string
}

export interface CampaignMember {
  id: number
  campaignId: number
  userId: number
  characterId: number
  joinedAt: string
}

export interface SubmitCampaignApplicationPayload {
  characterId: number
  message?: string
}

export const submitCampaignApplication = (campaignId: number, payload: SubmitCampaignApplicationPayload) =>
  csrfRequest<CampaignApplication>(`/api/campaigns/${campaignId}/applications`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })

export const getMyApplications = (signal?: AbortSignal) =>
  apiRequest<CampaignApplication[]>('/api/campaign-applications/me', { signal })

export const getCampaignApplications = (campaignId: number, signal?: AbortSignal) =>
  apiRequest<CampaignApplication[]>(`/api/campaigns/${campaignId}/applications`, { signal })

export const getApplicationsForCampaigns = async (campaignIds: number[], signal?: AbortSignal) => {
  const applicationGroups = await Promise.all(
    campaignIds.map((campaignId) => getCampaignApplications(campaignId, signal)),
  )
  return applicationGroups.flat()
}

export const acceptCampaignApplication = (applicationId: number) =>
  csrfRequest<CampaignApplication>(`/api/campaign-applications/${applicationId}/accept`, { method: 'POST' })

export const rejectCampaignApplication = (applicationId: number) =>
  csrfRequest<CampaignApplication>(`/api/campaign-applications/${applicationId}/reject`, { method: 'POST' })

export const withdrawCampaignApplication = (applicationId: number) =>
  csrfRequest<CampaignApplication>(`/api/campaign-applications/${applicationId}/withdraw`, { method: 'POST' })

export const getMyMemberships = (signal?: AbortSignal) =>
  apiRequest<CampaignMember[]>('/api/campaign-members/me', { signal })

export const getCampaignMembers = (campaignId: number, signal?: AbortSignal) =>
  apiRequest<CampaignMember[]>(`/api/campaigns/${campaignId}/members`, { signal })

export const removeCampaignMember = (campaignId: number, memberId: number) =>
  csrfRequest<void>(`/api/campaigns/${campaignId}/members/${memberId}`, { method: 'DELETE' })

export const leaveCampaign = (campaignId: number) =>
  csrfRequest<void>(`/api/campaigns/${campaignId}/membership`, { method: 'DELETE' })
