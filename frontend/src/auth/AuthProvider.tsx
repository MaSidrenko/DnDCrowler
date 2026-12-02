import { useCallback, useEffect, useMemo, useState, type PropsWithChildren } from 'react'
import * as authApi from '../api/auth'
import { AuthContext, type AuthStatus } from './auth-context'

export function AuthProvider({ children }: PropsWithChildren) {
  const [status, setStatus] = useState<AuthStatus>('loading')
  const [user, setUser] = useState<authApi.AuthUser | null>(null)

  const refreshSession = useCallback(async () => {
    try {
      const currentUser = await authApi.getCurrentUser()
      setUser(currentUser)
      setStatus('authenticated')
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
  }, [])

  const signOut = useCallback(async () => {
    await authApi.logout()
    setUser(null)
    setStatus('anonymous')
  }, [])

  const value = useMemo(
    () => ({ status, user, signIn, signOut, refreshSession }),
    [refreshSession, signIn, signOut, status, user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
