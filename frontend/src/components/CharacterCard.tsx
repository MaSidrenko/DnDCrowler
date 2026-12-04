import { Eye, EyeOff, Gauge, Shield } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Character } from '../api/characters'
import { classLabel, raceLabel } from '../lib/characters'

interface CharacterCardProps {
  character: Character
  detailPath?: string
}

export function CharacterCard({ character, detailPath = `/characters/${character.id}` }: CharacterCardProps) {
  return (
    <article className="character-card">
      <div className="character-card-topline">
        <span className="character-level"><Gauge size={15} /> {character.level} уровень</span>
        <span className="visibility-mark" title={character.visibility === 'PUBLIC' ? 'Публичный' : 'Приватный'}>
          {character.visibility === 'PUBLIC' ? <Eye size={16} /> : <EyeOff size={16} />}
        </span>
      </div>
      <div className="character-card-copy">
        <h2><Link to={detailPath}>{character.name}</Link></h2>
        <p>{raceLabel(character.race)} · {classLabel(character.characterClass)}</p>
      </div>
      <p className="character-description">{character.description}</p>
      <div className="character-card-footer">
        <span><Shield size={15} /> Навыков: {character.skills.length}</span>
        <Link to={detailPath}>Открыть лист</Link>
      </div>
    </article>
  )
}
