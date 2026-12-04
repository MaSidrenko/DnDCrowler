import { Mail } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { PasswordField } from '../components/PasswordField'
import { SubmitButton } from '../components/SubmitButton'
import { getErrorMessage } from '../lib/errors'

export function LoginPage() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const message = (location.state as { message?: string } | null)?.message
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setPending(true)
    try {
      await signIn({ email: email.trim(), password })
      navigate('/dashboard', { replace: true })
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Не удалось войти. Попробуйте ещё раз.'))
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="auth-form-wrap">
      <header className="form-heading">
        <span className="eyebrow">С возвращением</span>
        <h2>Вход в PartyForge</h2>
        <p>Продолжите работу со своими персонажами и кампаниями.</p>
      </header>
      {message && <div className="notice success" role="status">{message}</div>}
      {error && <div className="notice error" role="alert">{error}</div>}
      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="field-group">
          <label htmlFor="login-email">Email</label>
          <div className="input-with-actions">
            <Mail size={18} aria-hidden="true" />
            <input id="login-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          </div>
        </div>
        <PasswordField id="login-password" label="Пароль" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
        <div className="form-options"><Link to="/forgot-password">Не помню пароль</Link></div>
        <SubmitButton type="submit" pending={pending}>Войти</SubmitButton>
      </form>
      <p className="auth-switch">Нет аккаунта? <Link to="/register">Зарегистрироваться</Link></p>
    </div>
  )
}
