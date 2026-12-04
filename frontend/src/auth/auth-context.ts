import { createContext } from 'react'
import type { AuthUser, LoginPayload } from '../api/auth'

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous'

export interface AuthContextValue {
  status: AuthStatus
  user: AuthUser | null
  avatarRevision: number
  signIn: (payload: LoginPayload) => Promise<void>
  signOut: () => Promise<void>
  refreshSession: () => Promise<void>
  refreshAvatar: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)
