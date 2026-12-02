import { apiRequest, csrfRequest } from './http'

export type UserRole = 'USER' | 'ADMIN'

export interface AuthUser {
  userId: number
  userName: string
  email: string
  role: UserRole
}

export interface RegisterResult {
  userId: number
  userName: string
  email: string
}

export interface LoginPayload {
  email: string
  password: string
}

export interface RegisterPayload extends LoginPayload {
  userName: string
}

export const getCurrentUser = () => apiRequest<AuthUser>('/api/auth/me')

export const login = (payload: LoginPayload) => csrfRequest<AuthUser>('/api/auth/login', {
  method: 'POST',
  body: JSON.stringify(payload),
})

export const logout = () => csrfRequest<void>('/api/auth/logout', { method: 'POST' })

export const register = (payload: RegisterPayload) => apiRequest<RegisterResult>('/api/auth/register', {
  method: 'POST',
  body: JSON.stringify(payload),
})

export const confirmEmail = (email: string, code: string) => apiRequest<void>('/api/auth/email/confirm', {
  method: 'POST',
  body: JSON.stringify({ email, code }),
})

export const resendEmailCode = (email: string) => apiRequest<void>('/api/auth/email/resend', {
  method: 'POST',
  body: JSON.stringify({ email }),
})

export const requestPasswordReset = (email: string) => apiRequest<void>('/api/auth/password/reset/request', {
  method: 'POST',
  body: JSON.stringify({ email }),
})

export const confirmPasswordReset = (email: string, code: string, newPassword: string) =>
  apiRequest<void>('/api/auth/password/reset/confirm', {
    method: 'POST',
    body: JSON.stringify({ email, code, newPassword }),
  })
