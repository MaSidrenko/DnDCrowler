import type {
  CampaignModerationStatus,
  ModerationActionType,
  ModerationTargetType,
  UserStatus,
} from '../api/admin'

export const userStatusLabel = (status: UserStatus) => status === 'ACTIVE' ? 'Активен' : 'Заблокирован'
export const moderationStatusLabel = (status: CampaignModerationStatus) => status === 'VISIBLE' ? 'Показывается' : 'Скрыта'
export const targetTypeLabel = (type: ModerationTargetType) => type === 'USER' ? 'Пользователь' : 'Кампания'

export function moderationActionLabel(action: ModerationActionType): string {
  return {
    USER_BLOCKED: 'Пользователь заблокирован',
    USER_UNBLOCKED: 'Пользователь разблокирован',
    CAMPAIGN_HIDDEN: 'Кампания скрыта',
    CAMPAIGN_RESTORED: 'Кампания восстановлена',
  }[action]
}

export function adminDateTime(value: string | null): string {
  if (!value) return '—'
  return new Intl.DateTimeFormat('ru-RU', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Europe/Moscow',
  }).format(new Date(value))
}
