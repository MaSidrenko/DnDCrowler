import type { UserRole } from './auth'
import { apiRequest, csrfRequest } from './http'

export interface UserProfile {
  userId: number
  username: string
  email: string
  role: UserRole
  avatarUrl: string | null
  createdAt: string
  updatedAt: string
  emailVerified: boolean
}

export const getMyProfile = (signal?: AbortSignal) =>
  apiRequest<UserProfile>('/api/users/me', { signal })

export const updateMyProfile = (username: string) =>
  csrfRequest<UserProfile>('/api/users/me', {
    method: 'PUT',
    body: JSON.stringify({ username }),
  })

export function updateMyAvatar(file: File) {
  const formData = new FormData()
  formData.set('file', file)
  return csrfRequest<UserProfile>('/api/users/me/avatar', {
    method: 'PUT',
    body: formData,
  })
}

export const deleteMyAvatar = () =>
  csrfRequest<void>('/api/users/me/avatar', { method: 'DELETE' })

export const changeMyPassword = (currentPassword: string, newPassword: string) =>
  csrfRequest<void>('/api/users/me/password', {
    method: 'PUT',
    body: JSON.stringify({ currentPassword, newPassword }),
  })
