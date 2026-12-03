import type { UserRole } from './auth'
import type { CampaignFormat, CampaignSchedule, CampaignStatus } from './campaigns'
import { apiRequest, csrfRequest } from './http'

export type UserStatus = 'ACTIVE' | 'BLOCKED'
export type CampaignModerationStatus = 'VISIBLE' | 'HIDDEN'
export type ModerationTargetType = 'USER' | 'CAMPAIGN'
export type ModerationActionType = 'USER_BLOCKED' | 'USER_UNBLOCKED' | 'CAMPAIGN_HIDDEN' | 'CAMPAIGN_RESTORED'

export interface PageResponse<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export interface AdminDashboard {
  totalUsers: number
  activeUsers: number
  blockedUsers: number
  totalCampaigns: number
  visibleCampaigns: number
  hiddenCampaigns: number
}

export interface AdminUser {
  id: number
  username: string
  email: string
  role: UserRole
  avatarKey: string | null
  accountStatus: UserStatus
  moderationReason: string | null
  blockedAt: string | null
  createdAt: string
  updatedAt: string
  emailVerifiedAt: string | null
}

export interface AdminCampaign {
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
  moderationStatus: CampaignModerationStatus
  moderationReason: string | null
  moderatedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface ModerationAction {
  id: number
  adminId: number
  targetType: ModerationTargetType
  targetId: number
  actionType: ModerationActionType
  reason: string
  createdAt: string
}

export interface AdminUserFilters {
  query?: string
  status?: UserStatus
  role?: UserRole
  page?: number
  size?: number
}

export interface AdminCampaignFilters {
  query?: string
  moderationStatus?: CampaignModerationStatus
  campaignStatus?: CampaignStatus
  page?: number
  size?: number
}

export interface ModerationActionFilters {
  adminId?: number
  targetType?: ModerationTargetType
  actionType?: ModerationActionType
  targetId?: number
  page?: number
  size?: number
}

function queryString(filters: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams()
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== '') search.set(key, String(value))
  })
  const query = search.toString()
  return query ? `?${query}` : ''
}

export const getAdminDashboard = (signal?: AbortSignal) =>
  apiRequest<AdminDashboard>('/api/admin/dashboard', { signal })

export const searchAdminUsers = (filters: AdminUserFilters, signal?: AbortSignal) =>
  apiRequest<PageResponse<AdminUser>>(`/api/admin/users${queryString({ ...filters })}`, { signal })

export const getAdminUser = (userId: number, signal?: AbortSignal) =>
  apiRequest<AdminUser>(`/api/admin/users/${userId}`, { signal })

export const moderateAdminUser = (userId: number, action: 'block' | 'unblock', reason: string) =>
  csrfRequest<AdminUser>(`/api/admin/users/${userId}/${action}`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  })

export const searchAdminCampaigns = (filters: AdminCampaignFilters, signal?: AbortSignal) =>
  apiRequest<PageResponse<AdminCampaign>>(`/api/admin/campaigns${queryString({ ...filters })}`, { signal })

export const getAdminCampaign = (campaignId: number, signal?: AbortSignal) =>
  apiRequest<AdminCampaign>(`/api/admin/campaigns/${campaignId}`, { signal })

export const moderateAdminCampaign = (campaignId: number, action: 'hide' | 'restore', reason: string) =>
  csrfRequest<AdminCampaign>(`/api/admin/campaigns/${campaignId}/${action}`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  })

export const searchModerationActions = (filters: ModerationActionFilters, signal?: AbortSignal) =>
  apiRequest<PageResponse<ModerationAction>>(`/api/admin/moderation-actions${queryString({ ...filters })}`, { signal })
