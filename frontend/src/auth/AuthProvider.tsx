import { useCallback, useEffect, useMemo, useState, type PropsWithChildren } from 'react'
import * as authApi from '../api/auth'
import { AuthContext, type AuthStatus } from './auth-context'

export function AuthProvider({ children }: PropsWithChildren) {
  const [status, setStatus] = useState<AuthStatus>('loading')
  const [user, setUser] = useState<authApi.AuthUser | null>(null)
  const [avatarRevision, setAvatarRevision] = useState(0)

  const refreshSession = useCallback(async () => {
    try {
      const currentUser = await authApi.getCurrentUser()
      setUser(currentUser)
      setStatus('authenticated')
      setAvatarRevision((revision) => revision + 1)
    } catch {
      setUser(null)
      setStatus('anonymous')
    }
  }, [])

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- synchronizes React with the server session
    void refreshSession()
  }, [refreshSession])

  const signIn = useCallback(async (payload: authApi.LoginPayload) => {
    const authenticatedUser = await authApi.login(payload)
    setUser(authenticatedUser)
    setStatus('authenticated')
    setAvatarRevision((revision) => revision + 1)
  }, [])

  const signOut = useCallback(async () => {
    await authApi.logout()
    setUser(null)
    setStatus('anonymous')
    setAvatarRevision((revision) => revision + 1)
  }, [])

  const refreshAvatar = useCallback(() => {
    setAvatarRevision((revision) => revision + 1)
  }, [])

  const value = useMemo(
    () => ({ status, user, avatarRevision, signIn, signOut, refreshSession, refreshAvatar }),
    [avatarRevision, refreshAvatar, refreshSession, signIn, signOut, status, user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
