import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../theme/useTheme'

interface ThemeToggleProps {
  className?: string
}

export function ThemeToggle({ className = '' }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme()
  const nextThemeLabel = theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'

  return (
    <button
      className={`icon-button theme-toggle ${className}`.trim()}
      type="button"
      onClick={toggleTheme}
      title={nextThemeLabel}
      aria-label={nextThemeLabel}
    >
      {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  )
}
