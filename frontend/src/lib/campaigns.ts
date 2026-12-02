import type { CampaignFormat, CampaignSchedule, CampaignStatus, DayOfWeek } from '../api/campaigns'

export const campaignFormats: Array<{ value: CampaignFormat; label: string }> = [
  { value: 'ONLINE', label: 'Онлайн' },
  { value: 'OFFLINE', label: 'За столом' },
  { value: 'HYBRID', label: 'Гибрид' },
]

export const weekDays: Array<{ value: DayOfWeek; label: string }> = [
  { value: 'MONDAY', label: 'Понедельник' },
  { value: 'TUESDAY', label: 'Вторник' },
  { value: 'WEDNESDAY', label: 'Среда' },
  { value: 'THURSDAY', label: 'Четверг' },
  { value: 'FRIDAY', label: 'Пятница' },
  { value: 'SATURDAY', label: 'Суббота' },
  { value: 'SUNDAY', label: 'Воскресенье' },
]

const formatLabels = Object.fromEntries(campaignFormats.map(({ value, label }) => [value, label])) as Record<CampaignFormat, string>
const dayLabels = Object.fromEntries(weekDays.map(({ value, label }) => [value, label])) as Record<DayOfWeek, string>

export function campaignFormatLabel(format: CampaignFormat): string {
  return formatLabels[format]
}

export function campaignStatusLabel(status: CampaignStatus): string {
  const labels: Record<CampaignStatus, string> = {
    DRAFT: 'Черновик',
    RECRUITING: 'Идёт набор',
    FULL: 'Группа собрана',
    IN_PROGRESS: 'Игра идёт',
    COMPLETED: 'Завершена',
    CANCELLED: 'Отменена',
  }
  return labels[status]
}

export function campaignLevelLabel(minLevel: number, maxLevel: number): string {
  return minLevel === maxLevel ? `${minLevel} уровень` : `${minLevel}–${maxLevel} уровни`
}

export function campaignScheduleLabel(schedule: CampaignSchedule): string {
  const time = schedule.startTime.slice(0, 5)
  return `${dayLabels[schedule.dayOfWeek]}, ${time}`
}

export function campaignTimeZoneLabel(timeZone: string): string {
  return timeZone.replaceAll('_', ' ')
}
