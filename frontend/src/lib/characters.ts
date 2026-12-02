import type {
  ActivationType,
  CharacterClass,
  CharacterRace,
  CharacterVisibility,
  EffectType,
  Stat,
  UsagePolicy,
} from '../api/characters'

export const raceOptions: ReadonlyArray<{ value: CharacterRace, label: string }> = [
  { value: 'HUMAN', label: 'Человек' },
  { value: 'ELF', label: 'Эльф' },
  { value: 'TIEFLING', label: 'Тифлинг' },
  { value: 'TABAXI', label: 'Табакси' },
  { value: 'DROW', label: 'Дроу' },
  { value: 'HALF_ELF', label: 'Полуэльф' },
  { value: 'GNOME', label: 'Гном' },
  { value: 'HALF_ORC', label: 'Полуорк' },
  { value: 'DWARF', label: 'Дварф' },
  { value: 'DRAGONBORN', label: 'Драконорождённый' },
]

export const classOptions: ReadonlyArray<{ value: CharacterClass, label: string }> = [
  { value: 'FIGHTER', label: 'Воин' },
  { value: 'WIZARD', label: 'Волшебник' },
  { value: 'ROGUE', label: 'Плут' },
  { value: 'MONK', label: 'Монах' },
]

export const activationOptions: ReadonlyArray<{ value: ActivationType, label: string }> = [
  { value: 'PASSIVE', label: 'Пассивный' },
  { value: 'ACTIVE', label: 'Активный' },
  { value: 'TRIGGERED', label: 'По условию' },
]

export const usageOptions: ReadonlyArray<{ value: UsagePolicy, label: string }> = [
  { value: 'NONE', label: 'Без ограничений' },
  { value: 'ONE_FIGHT', label: 'Раз за бой' },
  { value: 'ONE_DAY', label: 'Раз в день' },
  { value: 'ONE', label: 'Одно применение' },
]

export const statOptions: ReadonlyArray<{ value: Stat, label: string }> = [
  { value: 'STR', label: 'Сила' },
  { value: 'DEX', label: 'Ловкость' },
  { value: 'CON', label: 'Телосложение' },
  { value: 'INT', label: 'Интеллект' },
  { value: 'WIS', label: 'Мудрость' },
  { value: 'CHA', label: 'Харизма' },
]

const label = <T extends string>(options: ReadonlyArray<{ value: T, label: string }>, value: T) =>
  options.find((option) => option.value === value)?.label ?? value

export const raceLabel = (race: CharacterRace) => label(raceOptions, race)
export const classLabel = (characterClass: CharacterClass) => label(classOptions, characterClass)
export const activationLabel = (activation: ActivationType) => label(activationOptions, activation)
export const usageLabel = (usage: UsagePolicy) => label(usageOptions, usage)
export const statLabel = (stat: Stat) => label(statOptions, stat)
export const visibilityLabel = (visibility: CharacterVisibility) =>
  visibility === 'PUBLIC' ? 'Публичный' : 'Приватный'
export const effectLabel = (type: EffectType, stat: Stat | null, amount: number) =>
  type === 'DAMAGE_BONUS'
    ? `${amount >= 0 ? '+' : ''}${amount} к урону`
    : `${amount >= 0 ? '+' : ''}${amount} к ${stat ? statLabel(stat).toLowerCase() : 'характеристике'}`
