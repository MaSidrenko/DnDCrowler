import { CalendarDays, MapPin, Signal, UsersRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Campaign } from '../api/campaigns'
import { campaignFormatLabel, campaignLevelLabel, campaignScheduleLabel } from '../lib/campaigns'

export function CampaignCard({ campaign }: { campaign: Campaign }) {
  return (
    <article className="campaign-card">
      <div className="campaign-card-topline">
        <span className="status-badge"><Signal size={15} /> Идёт набор</span>
        <span className="campaign-format"><MapPin size={15} /> {campaignFormatLabel(campaign.format)}</span>
      </div>
      <div className="campaign-card-copy">
        <h2><Link to={`/campaigns/${campaign.id}`}>{campaign.name}</Link></h2>
        <p>{campaign.description}</p>
      </div>
      <dl className="campaign-card-meta">
        <div><dt><CalendarDays size={16} /> Расписание</dt><dd>{campaignScheduleLabel(campaign.schedule)}</dd></div>
        <div><dt><UsersRound size={16} /> Группа</dt><dd>До {campaign.maxPlayerCount} игроков</dd></div>
        <div><dt>Уровни</dt><dd>{campaignLevelLabel(campaign.minLevel, campaign.maxLevel)}</dd></div>
      </dl>
      <Link className="campaign-card-link" to={`/campaigns/${campaign.id}`}>Подробнее</Link>
    </article>
  )
}
