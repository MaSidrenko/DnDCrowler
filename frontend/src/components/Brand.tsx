import { Dices } from 'lucide-react'
import { Link } from 'react-router-dom'

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link className="brand" to="/" aria-label="PartyForge, на главную">
      <span className="brand-mark" aria-hidden="true"><Dices size={22} strokeWidth={2.2} /></span>
      {!compact && <span className="brand-name">PartyForge</span>}
    </Link>
  )
}
