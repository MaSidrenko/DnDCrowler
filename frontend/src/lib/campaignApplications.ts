import type { CampaignApplicationStatus } from '../api/campaignApplications'

const statusLabels: Record<CampaignApplicationStatus, string> = {
  PENDING: 'На рассмотрении',
  ACCEPTED: 'Принята',
  REJECTED: 'Отклонена',
  WITHDRAWN: 'Отозвана',
}

export const applicationStatusLabel = (status: CampaignApplicationStatus) => statusLabels[status]

export const applicationStatusClass = (status: CampaignApplicationStatus) =>
  `application-status status-${status.toLowerCase()}`

export const dateTimeLabel = (value: string) => new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Europe/Moscow',
}).format(new Date(value))
