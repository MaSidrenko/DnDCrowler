import { useState } from 'react'
import { useAuth } from '../auth/useAuth'

interface UserAvatarProps {
  name: string
  size?: 'small' | 'medium'
}

export function UserAvatar({ name, size = 'medium' }: UserAvatarProps) {
  const { user, avatarRevision } = useAuth()
  const [failedRevision, setFailedRevision] = useState<number | null>(null)
  const showImage = user && failedRevision !== avatarRevision
  const source = `/api/users/me/avatar?user=${user?.userId ?? 'anonymous'}&v=${avatarRevision}`

  return (
    <span className={`user-avatar user-avatar-${size}`}>
      {showImage ? (
        <img
          src={source}
          alt={`Аватар пользователя ${name}`}
          onError={() => setFailedRevision(avatarRevision)}
        />
      ) : (
        <span aria-hidden="true">{name.charAt(0).toUpperCase()}</span>
      )}
    </span>
  )
}
