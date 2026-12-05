import { CheckCircle2, ImageUp, Save, Trash2, X } from 'lucide-react'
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
import { AvatarCropEditor, type AvatarCropEditorHandle } from '../components/AvatarCropEditor'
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
  const cropEditorRef = useRef<AvatarCropEditorHandle>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [username, setUsername] = useState('')
  const [selectedAvatar, setSelectedAvatar] = useState<File | null>(null)
  const [avatarVersion, setAvatarVersion] = useState(0)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(true)
  const [profileBusy, setProfileBusy] = useState(false)
  const [passwordBusy, setPasswordBusy] = useState(false)
  const [pageError, setPageError] = useState<string | null>(null)
  const [profileMessage, setProfileMessage] = useState<Feedback>(null)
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

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setProfileMessage(null)
    setProfileBusy(true)
    try {
      const usernameChanged = username.trim() !== profile?.username
      let updated = profile

      if (usernameChanged) {
        updated = await updateMyProfile(username.trim())
      }
      if (selectedAvatar) {
        const preparedAvatar = await cropEditorRef.current?.createFile()
        if (!preparedAvatar) throw new Error('Не удалось подготовить аватар.')
        updated = await updateMyAvatar(preparedAvatar)
        setSelectedAvatar(null)
        setAvatarVersion(Date.now())
        refreshAvatar()
        if (fileInputRef.current) fileInputRef.current.value = ''
      }
      if (!updated) throw new Error('Профиль не загружен.')

      setProfile(updated)
      setUsername(updated.username)
      if (usernameChanged) await refreshSession()
      setProfileMessage({ text: 'Профиль сохранён.', kind: 'success' })
    } catch (requestError) {
      setProfileMessage({ text: getErrorMessage(requestError, 'Не удалось обновить профиль.'), kind: 'error' })
    } finally {
      setProfileBusy(false)
    }
  }

  function chooseAvatar(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    setProfileMessage(null)
    if (!file) return
    if (!ALLOWED_AVATAR_TYPES.has(file.type)) {
      setProfileMessage({ text: 'Выберите изображение JPEG, PNG или WebP.', kind: 'error' })
      event.target.value = ''
      return
    }
    if (file.size > MAX_AVATAR_SIZE) {
      setProfileMessage({ text: 'Размер изображения не должен превышать 5 МБ.', kind: 'error' })
      event.target.value = ''
      return
    }
    setSelectedAvatar(file)
  }

  function cancelAvatarSelection() {
    setSelectedAvatar(null)
    setProfileMessage(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  async function removeAvatar() {
    if (!profile?.avatarUrl || !window.confirm('Удалить текущий аватар?')) return
    setProfileMessage(null)
    setProfileBusy(true)
    try {
      await deleteMyAvatar()
      setProfile({ ...profile, avatarUrl: null })
      setSelectedAvatar(null)
      refreshAvatar()
      setProfileMessage({ text: 'Аватар удалён.', kind: 'success' })
    } catch (requestError) {
      setProfileMessage({ text: getErrorMessage(requestError, 'Не удалось удалить аватар.'), kind: 'error' })
    } finally {
      setProfileBusy(false)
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

  const avatarSource = profile.avatarUrl ? `${profile.avatarUrl}?v=${avatarVersion}` : null
  const profileChanged = username.trim() !== profile.username || selectedAvatar !== null

  return (
    <main className="workspace-page profile-page">
      <header className="workspace-heading"><div><span className="eyebrow">Настройки аккаунта</span><h1>Профиль</h1><p>Личные данные, изображение и безопасность учётной записи.</p></div><span className="status-badge"><CheckCircle2 size={15} /> {profile.emailVerified ? 'Email подтверждён' : 'Email не подтверждён'}</span></header>

      <form className="profile-settings-form" onSubmit={(event) => void saveProfile(event)}>
        <section className="profile-section avatar-section" aria-labelledby="avatar-title">
          <div className="profile-section-copy"><h2 id="avatar-title">Аватар</h2><p>Выберите изображение и настройте кадр. После сохранения будет загружен квадрат 512 × 512 пикселей.</p></div>
          <div className="avatar-editor">
            {!selectedAvatar && (
              <div className="profile-avatar" aria-label="Текущий аватар">{avatarSource ? <img src={avatarSource} alt="Аватар пользователя" /> : <span>{profile.username.charAt(0).toUpperCase()}</span>}</div>
            )}
            <div className="avatar-controls">
              <input ref={fileInputRef} className="visually-hidden" id="avatar-file" type="file" accept="image/jpeg,image/png,image/webp" onChange={chooseAvatar} />
              {selectedAvatar && <AvatarCropEditor ref={cropEditorRef} file={selectedAvatar} />}
              <div className="avatar-actions">
                <button className="secondary-button compact-button" type="button" disabled={profileBusy} onClick={() => fileInputRef.current?.click()}><ImageUp size={16} /> {selectedAvatar ? 'Выбрать другое' : 'Выбрать файл'}</button>
                {selectedAvatar && <button className="icon-button" type="button" disabled={profileBusy} onClick={cancelAvatarSelection} title="Отменить выбор" aria-label="Отменить выбор аватара"><X size={17} /></button>}
                {profile.avatarUrl && !selectedAvatar && <button className="icon-button danger-icon" type="button" disabled={profileBusy} onClick={() => void removeAvatar()} title="Удалить аватар" aria-label="Удалить аватар"><Trash2 size={17} /></button>}
              </div>
            </div>
          </div>
        </section>

        <section className="profile-section" aria-labelledby="profile-data-title">
          <div className="profile-section-copy"><h2 id="profile-data-title">Данные профиля</h2><p>Email используется для входа и не изменяется на этой странице.</p></div>
          <div className="profile-form">
            <div className="form-grid two-columns">
              <div className="field-group"><label htmlFor="profile-username">Имя</label><input id="profile-username" value={username} onChange={(event) => setUsername(event.target.value)} required maxLength={255} /></div>
              <div className="field-group"><label htmlFor="profile-email">Email</label><input id="profile-email" value={profile.email} readOnly /></div>
            </div>
            <span className="profile-meta">Аккаунт создан {dateLabel(profile.createdAt)} · {profile.role === 'ADMIN' ? 'Администратор' : 'Пользователь'}</span>
          </div>
        </section>

        <div className="profile-save-bar">
          <div>{profileMessage && <p className={`inline-message ${profileMessage.kind}`} role={profileMessage.kind === 'error' ? 'alert' : 'status'}>{profileMessage.text}</p>}</div>
          <button className="primary-button" type="submit" disabled={profileBusy || !profileChanged}><Save size={17} /> {profileBusy ? 'Сохраняем...' : 'Сохранить профиль'}</button>
        </div>
      </form>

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
