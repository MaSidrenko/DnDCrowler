import { Camera, CheckCircle2, ImageUp, Save, Trash2, X } from 'lucide-react'
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import {
  changeMyPassword,
  deleteMyAvatar,
  getMyProfile,
  updateMyAvatar,
  updateMyProfile,
  type UserProfile,
} from '../api/profile'
import { useAuth } from '../auth/useAuth'
import { PasswordField } from '../components/PasswordField'
import { getErrorMessage } from '../lib/errors'

const MAX_AVATAR_SIZE = 5 * 1024 * 1024
const ALLOWED_AVATAR_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
type Feedback = { text: string, kind: 'success' | 'error' } | null

function dateLabel(value: string): string {
  return new Intl.DateTimeFormat('ru-RU', {
    dateStyle: 'long',
    timeZone: 'Europe/Moscow',
  }).format(new Date(value))
}

export function ProfilePage() {
  const { refreshSession, refreshAvatar } = useAuth()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [username, setUsername] = useState('')
  const [selectedAvatar, setSelectedAvatar] = useState<File | null>(null)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const [avatarVersion, setAvatarVersion] = useState(0)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(true)
  const [profileBusy, setProfileBusy] = useState(false)
  const [avatarBusy, setAvatarBusy] = useState(false)
  const [passwordBusy, setPasswordBusy] = useState(false)
  const [pageError, setPageError] = useState<string | null>(null)
  const [profileMessage, setProfileMessage] = useState<Feedback>(null)
  const [avatarMessage, setAvatarMessage] = useState<Feedback>(null)
  const [passwordMessage, setPasswordMessage] = useState<Feedback>(null)

  useEffect(() => {
    const controller = new AbortController()
    getMyProfile(controller.signal)
      .then((result) => {
        setProfile(result)
        setUsername(result.username)
      })
      .catch((requestError: unknown) => {
        if (requestError instanceof DOMException && requestError.name === 'AbortError') return
        setPageError(getErrorMessage(requestError, 'Не удалось загрузить профиль.'))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [])

  useEffect(() => () => {
    if (avatarPreview) URL.revokeObjectURL(avatarPreview)
  }, [avatarPreview])

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setProfileMessage(null)
    setProfileBusy(true)
    try {
      const updated = await updateMyProfile(username.trim())
      setProfile(updated)
      setUsername(updated.username)
      await refreshSession()
      setProfileMessage({ text: 'Имя профиля обновлено.', kind: 'success' })
    } catch (requestError) {
      setProfileMessage({ text: getErrorMessage(requestError, 'Не удалось обновить профиль.'), kind: 'error' })
    } finally {
      setProfileBusy(false)
    }
  }

  function chooseAvatar(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    setAvatarMessage(null)
    if (!file) return
    if (!ALLOWED_AVATAR_TYPES.has(file.type)) {
      setAvatarMessage({ text: 'Выберите изображение JPEG, PNG или WebP.', kind: 'error' })
      event.target.value = ''
      return
    }
    if (file.size > MAX_AVATAR_SIZE) {
      setAvatarMessage({ text: 'Размер изображения не должен превышать 5 МБ.', kind: 'error' })
      event.target.value = ''
      return
    }
    setSelectedAvatar(file)
    setAvatarPreview(URL.createObjectURL(file))
  }

  async function saveAvatar() {
    if (!selectedAvatar) return
    setAvatarMessage(null)
    setAvatarBusy(true)
    try {
      const updated = await updateMyAvatar(selectedAvatar)
      setProfile(updated)
      setSelectedAvatar(null)
      setAvatarPreview(null)
      setAvatarVersion(Date.now())
      refreshAvatar()
      if (fileInputRef.current) fileInputRef.current.value = ''
      setAvatarMessage({ text: 'Аватар обновлён.', kind: 'success' })
    } catch (requestError) {
      setAvatarMessage({ text: getErrorMessage(requestError, 'Не удалось загрузить аватар.'), kind: 'error' })
    } finally {
      setAvatarBusy(false)
    }
  }

  function cancelAvatarSelection() {
    setSelectedAvatar(null)
    setAvatarPreview(null)
    setAvatarMessage(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  async function removeAvatar() {
    if (!profile?.avatarUrl || !window.confirm('Удалить текущий аватар?')) return
    setAvatarMessage(null)
    setAvatarBusy(true)
    try {
      await deleteMyAvatar()
      setProfile({ ...profile, avatarUrl: null })
      setSelectedAvatar(null)
      setAvatarPreview(null)
      refreshAvatar()
      setAvatarMessage({ text: 'Аватар удалён.', kind: 'success' })
    } catch (requestError) {
      setAvatarMessage({ text: getErrorMessage(requestError, 'Не удалось удалить аватар.'), kind: 'error' })
    } finally {
      setAvatarBusy(false)
    }
  }

  async function savePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPasswordMessage(null)
    if (newPassword !== confirmPassword) {
      setPasswordMessage({ text: 'Новые пароли не совпадают.', kind: 'error' })
      return
    }
    setPasswordBusy(true)
    try {
      await changeMyPassword(currentPassword, newPassword)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setPasswordMessage({ text: 'Пароль изменён.', kind: 'success' })
    } catch (requestError) {
      setPasswordMessage({ text: getErrorMessage(requestError, 'Не удалось изменить пароль.'), kind: 'error' })
    } finally {
      setPasswordBusy(false)
    }
  }

  if (loading) return <main className="workspace-page"><div className="workspace-state" role="status">Загружаем профиль...</div></main>
  if (pageError || !profile) return <main className="workspace-page"><div className="workspace-state" role="alert"><h1>Профиль недоступен</h1><p>{pageError}</p></div></main>

  const avatarSource = avatarPreview ?? (profile.avatarUrl ? `${profile.avatarUrl}?v=${avatarVersion}` : null)

  return (
    <main className="workspace-page profile-page">
      <header className="workspace-heading"><div><span className="eyebrow">Настройки аккаунта</span><h1>Профиль</h1><p>Личные данные, изображение и безопасность учётной записи.</p></div><span className="status-badge"><CheckCircle2 size={15} /> {profile.emailVerified ? 'Email подтверждён' : 'Email не подтверждён'}</span></header>

      <section className="profile-section avatar-section" aria-labelledby="avatar-title">
        <div className="profile-section-copy"><h2 id="avatar-title">Аватар</h2><p>JPEG, PNG или WebP размером до 5 МБ.</p></div>
        <div className="avatar-editor">
          <div className="profile-avatar" aria-label="Предпросмотр аватара">{avatarSource ? <img src={avatarSource} alt="Аватар пользователя" /> : <span>{profile.username.charAt(0).toUpperCase()}</span>}</div>
          <div className="avatar-controls">
            <input ref={fileInputRef} className="visually-hidden" id="avatar-file" type="file" accept="image/jpeg,image/png,image/webp" onChange={chooseAvatar} />
            <div className="avatar-actions"><button className="secondary-button compact-button" type="button" disabled={avatarBusy} onClick={() => fileInputRef.current?.click()}><ImageUp size={16} /> Выбрать файл</button>{selectedAvatar && <><button className="primary-button compact-button" type="button" disabled={avatarBusy} onClick={() => void saveAvatar()}><Camera size={16} /> {avatarBusy ? 'Загружаем...' : 'Загрузить'}</button><button className="icon-button" type="button" disabled={avatarBusy} onClick={cancelAvatarSelection} title="Отменить выбор" aria-label="Отменить выбор аватара"><X size={17} /></button></>}{profile.avatarUrl && !selectedAvatar && <button className="icon-button danger-icon" type="button" disabled={avatarBusy} onClick={() => void removeAvatar()} title="Удалить аватар" aria-label="Удалить аватар"><Trash2 size={17} /></button>}</div>
            {selectedAvatar && <small>{selectedAvatar.name} · {(selectedAvatar.size / 1024 / 1024).toFixed(2)} МБ</small>}
            {avatarMessage && <p className={`inline-message ${avatarMessage.kind}`} role={avatarMessage.kind === 'error' ? 'alert' : 'status'}>{avatarMessage.text}</p>}
          </div>
        </div>
      </section>

      <section className="profile-section" aria-labelledby="profile-data-title">
        <div className="profile-section-copy"><h2 id="profile-data-title">Данные профиля</h2><p>Email используется для входа и не изменяется на этой странице.</p></div>
        <form className="profile-form" onSubmit={(event) => void saveProfile(event)}>
          <div className="form-grid two-columns">
            <div className="field-group"><label htmlFor="profile-username">Имя</label><input id="profile-username" value={username} onChange={(event) => setUsername(event.target.value)} required maxLength={255} /></div>
            <div className="field-group"><label htmlFor="profile-email">Email</label><input id="profile-email" value={profile.email} readOnly /></div>
          </div>
          <div className="profile-form-footer"><span>Аккаунт создан {dateLabel(profile.createdAt)} · {profile.role === 'ADMIN' ? 'Администратор' : 'Пользователь'}</span><button className="primary-button compact-button" type="submit" disabled={profileBusy || username.trim() === profile.username}><Save size={16} /> {profileBusy ? 'Сохраняем...' : 'Сохранить имя'}</button></div>
          {profileMessage && <p className={`inline-message ${profileMessage.kind}`} role={profileMessage.kind === 'error' ? 'alert' : 'status'}>{profileMessage.text}</p>}
        </form>
      </section>

      <section className="profile-section" aria-labelledby="password-title">
        <div className="profile-section-copy"><h2 id="password-title">Смена пароля</h2><p>После изменения используйте новый пароль при следующем входе.</p></div>
        <form className="profile-form password-change-form" onSubmit={(event) => void savePassword(event)}>
          <PasswordField id="current-password" label="Текущий пароль" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} autoComplete="current-password" required />
          <div className="form-grid two-columns">
            <PasswordField id="new-password" label="Новый пароль" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} autoComplete="new-password" minLength={8} maxLength={72} required hint="От 8 до 72 символов" />
            <PasswordField id="confirm-password" label="Повторите новый пароль" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} autoComplete="new-password" minLength={8} maxLength={72} required />
          </div>
          <div className="profile-form-footer password-footer"><span>Пароль не отображается и не сохраняется в браузере.</span><button className="primary-button compact-button" type="submit" disabled={passwordBusy}><Save size={16} /> {passwordBusy ? 'Изменяем...' : 'Изменить пароль'}</button></div>
          {passwordMessage && <p className={`inline-message ${passwordMessage.kind}`} role={passwordMessage.kind === 'error' ? 'alert' : 'status'}>{passwordMessage.text}</p>}
        </form>
      </section>
    </main>
  )
}
