import { Mail, UserRound } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { register } from '../api/auth'
import { ApiError } from '../api/http'
import { PasswordField } from '../components/PasswordField'
import { SubmitButton } from '../components/SubmitButton'
import { getErrorMessage } from '../lib/errors'

export function RegisterPage() {
  const navigate = useNavigate()
  const [userName, setUserName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordRepeat, setPasswordRepeat] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    if (password !== passwordRepeat) {
      setError('Пароли не совпадают.')
      return
    }

    setPending(true)
    try {
      const result = await register({ userName: userName.trim(), email: email.trim(), password })
      navigate(`/verify-email?email=${encodeURIComponent(result.email)}`, { replace: true })
    } catch (requestError) {
      setError(requestError instanceof ApiError && requestError.status === 409
        ? 'Аккаунт с таким email уже существует.'
        : getErrorMessage(requestError, 'Не удалось создать аккаунт.'))
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="auth-form-wrap auth-form-wide">
      <header className="form-heading">
        <span className="eyebrow">Новый участник</span>
        <h2>Создание аккаунта</h2>
        <p>Один профиль для персонажей, кампаний и заявок.</p>
      </header>
      {error && <div className="notice error" role="alert">{error}</div>}
      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="field-group">
          <label htmlFor="register-name">Имя пользователя</label>
          <div className="input-with-actions">
            <UserRound size={18} aria-hidden="true" />
            <input id="register-name" autoComplete="username" minLength={2} maxLength={50} value={userName} onChange={(event) => setUserName(event.target.value)} required />
          </div>
        </div>
        <div className="field-group">
          <label htmlFor="register-email">Email</label>
          <div className="input-with-actions">
            <Mail size={18} aria-hidden="true" />
            <input id="register-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          </div>
        </div>
        <PasswordField id="register-password" label="Пароль" hint="От 8 до 72 символов" autoComplete="new-password" minLength={8} maxLength={72} value={password} onChange={(event) => setPassword(event.target.value)} required />
        <PasswordField id="register-password-repeat" label="Повторите пароль" autoComplete="new-password" minLength={8} maxLength={72} value={passwordRepeat} onChange={(event) => setPasswordRepeat(event.target.value)} required />
        <SubmitButton type="submit" pending={pending}>Создать аккаунт</SubmitButton>
      </form>
      <p className="auth-switch">Уже зарегистрированы? <Link to="/login">Войти</Link></p>
    </div>
  )
}
