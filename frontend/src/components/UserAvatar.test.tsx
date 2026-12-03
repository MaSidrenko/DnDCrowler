import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AuthContext, type AuthContextValue } from '../auth/auth-context'
import { UserAvatar } from './UserAvatar'

const baseAuthValue: AuthContextValue = {
  status: 'authenticated',
  user: { userId: 42, userName: 'Алиса', email: 'alice@example.com', role: 'USER' },
  avatarRevision: 0,
  signIn: vi.fn(),
  signOut: vi.fn(),
  refreshSession: vi.fn(),
  refreshAvatar: vi.fn(),
}

function renderAvatar(authValue = baseAuthValue) {
  return render(
    <AuthContext.Provider value={authValue}>
      <UserAvatar name="Алиса" />
    </AuthContext.Provider>,
  )
}

describe('UserAvatar', () => {
  afterEach(cleanup)

  it('loads the current user avatar with a user-specific cache key', () => {
    renderAvatar()

    expect(screen.getByRole('img', { name: 'Аватар пользователя Алиса' }))
      .toHaveAttribute('src', '/api/users/me/avatar?user=42&v=0')
  })

  it('shows the user initial when the avatar cannot be loaded', () => {
    renderAvatar()

    fireEvent.error(screen.getByRole('img'))

    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(screen.getByText('А')).toBeInTheDocument()
  })

  it('tries to load the avatar again after its revision changes', () => {
    const view = renderAvatar()
    fireEvent.error(screen.getByRole('img'))

    view.rerender(
      <AuthContext.Provider value={{ ...baseAuthValue, avatarRevision: 1 }}>
        <UserAvatar name="Алиса" />
      </AuthContext.Provider>,
    )

    expect(screen.getByRole('img')).toHaveAttribute(
      'src',
      '/api/users/me/avatar?user=42&v=1',
    )
  })
})
