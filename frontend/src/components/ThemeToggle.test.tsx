import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { ThemeProvider } from '../theme/ThemeProvider'
import { ThemeToggle } from './ThemeToggle'

describe('ThemeToggle', () => {
  beforeEach(() => {
    window.localStorage.setItem('partyforge-theme', 'light')
    delete document.documentElement.dataset.theme
  })

  it('switches theme and remembers the selection', () => {
    render(<ThemeProvider><ThemeToggle /></ThemeProvider>)

    fireEvent.click(screen.getByRole('button', { name: 'Включить тёмную тему' }))

    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(window.localStorage.getItem('partyforge-theme')).toBe('dark')
    expect(screen.getByRole('button', { name: 'Включить светлую тему' })).toBeInTheDocument()
  })
})
