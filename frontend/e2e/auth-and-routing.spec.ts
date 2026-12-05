import { expect, test, type Page, type Route } from '@playwright/test'

const regularUser = {
  userId: 42,
  userName: 'Алиса',
  email: 'alice@example.com',
  role: 'USER',
}

const adminUser = {
  userId: 1,
  userName: 'Администратор',
  email: 'admin@example.com',
  role: 'ADMIN',
}

function fulfillJson(route: Route, body: unknown, status = 200) {
  return route.fulfill({
    status,
    contentType: 'application/json',
    body: JSON.stringify(body),
  })
}

test.beforeEach(async ({ page }) => {
  await page.route('**/api/users/me/avatar**', (route) =>
    fulfillJson(route, { detail: 'Avatar not found' }, 404),
  )
})

async function mockDashboard(page: Page) {
  await Promise.all([
    page.route('**/api/characters/me', (route) => fulfillJson(route, [])),
    page.route('**/api/campaigns/me', (route) => fulfillJson(route, [])),
    page.route('**/api/campaign-applications/me', (route) => fulfillJson(route, [])),
    page.route('**/api/campaign-members/me', (route) => fulfillJson(route, [])),
  ])
}

test('redirects an anonymous visitor from the dashboard to login', async ({ page }) => {
  await page.route('**/api/auth/me', (route) =>
    fulfillJson(route, { detail: 'Unauthorized' }, 401),
  )

  await page.goto('/dashboard')

  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('heading', { name: 'Вход в PartyForge' })).toBeVisible()
})

test('logs in with a CSRF token and opens the account dashboard', async ({ page }) => {
  await page.route('**/api/auth/me', (route) =>
    fulfillJson(route, { detail: 'Unauthorized' }, 401),
  )
  await page.route('**/api/auth/csrf', (route) => fulfillJson(route, {
    headerName: 'X-CSRF-TOKEN',
    parameterName: '_csrf',
    token: 'e2e-csrf-token',
  }))
  await page.route('**/api/auth/login', async (route) => {
    expect(route.request().headers()['x-csrf-token']).toBe('e2e-csrf-token')
    expect(route.request().postDataJSON()).toEqual({
      email: 'alice@example.com',
      password: 'secret123',
    })
    await fulfillJson(route, regularUser)
  })
  await mockDashboard(page)

  await page.goto('/login')
  await page.getByLabel('Email').fill('alice@example.com')
  await page.getByLabel('Пароль', { exact: true }).fill('secret123')
  await page.getByRole('button', { name: 'Войти' }).click()

  await expect(page).toHaveURL('http://127.0.0.1:4173/dashboard')
  await expect(page.getByRole('heading', { name: 'Здравствуйте, Алиса' })).toBeVisible()
  await expect(page.getByText('Персонажей пока нет')).toBeVisible()
})

test('does not allow a regular user to open the admin area', async ({ page }) => {
  await page.route('**/api/auth/me', (route) => fulfillJson(route, regularUser))
  await mockDashboard(page)

  await page.goto('/admin')

  await expect(page).toHaveURL('http://127.0.0.1:4173/dashboard')
  await expect(page.getByRole('heading', { name: 'Здравствуйте, Алиса' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Сводка системы' })).not.toBeVisible()
})

test('opens the admin dashboard for an administrator', async ({ page }) => {
  await page.route('**/api/auth/me', (route) => fulfillJson(route, adminUser))
  await page.route('**/api/admin/dashboard', (route) => fulfillJson(route, {
    totalUsers: 12,
    activeUsers: 10,
    blockedUsers: 2,
    totalCampaigns: 8,
    visibleCampaigns: 7,
    hiddenCampaigns: 1,
  }))
  await page.route('**/api/admin/moderation-actions**', (route) => fulfillJson(route, {
    content: [],
    page: 0,
    size: 5,
    totalElements: 0,
    totalPages: 0,
  }))

  await page.goto('/admin')

  await expect(page).toHaveURL(/\/admin$/)
  await expect(page.getByRole('heading', { name: 'Сводка системы' })).toBeVisible()
  await expect(page.getByText('Всего пользователей')).toBeVisible()
  await expect(page.getByText('12')).toBeVisible()
  await expect(page.getByText('Действий модерации пока нет.')).toBeVisible()
})

test('allows an anonymous visitor to browse public characters', async ({ page }) => {
  await page.route('**/api/auth/me', (route) =>
    fulfillJson(route, { detail: 'Unauthorized' }, 401),
  )
  await page.route('**/api/characters/public', (route) => fulfillJson(route, []))

  await page.goto('/characters/public')

  await expect(page).toHaveURL(/\/characters\/public$/)
  await expect(page.getByRole('heading', { name: 'Публичные персонажи' })).toBeVisible()
  await expect(page.getByText('Ничего не найдено')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Мои персонажи' })).not.toBeVisible()
})

test('keeps public navigation accessible on a mobile screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.route('**/api/auth/me', (route) =>
    fulfillJson(route, { detail: 'Unauthorized' }, 401),
  )
  await page.route('**/api/campaigns/public**', (route) => fulfillJson(route, []))

  await page.goto('/')

  await page.getByRole('button', { name: 'Открыть меню' }).click()
  const mobileNavigation = page.getByRole('navigation', { name: 'Основная навигация' })
  await expect(mobileNavigation).toBeVisible()
  await mobileNavigation.getByRole('link', { name: 'Кампании' }).click()

  await expect(page).toHaveURL(/\/campaigns$/)
  await expect(page.getByRole('heading', { name: 'Кампании' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})

test('resets unsaved campaign filters immediately', async ({ page }) => {
  await page.route('**/api/auth/me', (route) =>
    fulfillJson(route, { detail: 'Unauthorized' }, 401),
  )
  await page.route('**/api/campaigns/public**', (route) => fulfillJson(route, []))

  await page.goto('/campaigns')
  await page.getByLabel('Название').fill('Несохранённый фильтр')
  await page.getByRole('button', { name: 'Сбросить фильтры' }).click()

  await expect(page).toHaveURL(/\/campaigns$/)
  await expect(page.getByLabel('Название')).toHaveValue('')
})

test('resets unsaved character filters immediately', async ({ page }) => {
  await page.route('**/api/auth/me', (route) =>
    fulfillJson(route, { detail: 'Unauthorized' }, 401),
  )
  await page.route('**/api/characters/public**', (route) => fulfillJson(route, []))

  await page.goto('/characters/public')
  await page.getByLabel('Имя').fill('Несохранённый фильтр')
  await page.getByRole('button', { name: 'Сбросить фильтры' }).click()

  await expect(page).toHaveURL(/\/characters\/public$/)
  await expect(page.getByLabel('Имя')).toHaveValue('')
})

test('shows a clear message when the registration email is already used', async ({ page }) => {
  await page.route('**/api/auth/me', (route) =>
    fulfillJson(route, { detail: 'Unauthorized' }, 401),
  )
  await page.route('**/api/auth/register', (route) => route.fulfill({
    status: 409,
    contentType: 'application/problem+json',
    body: JSON.stringify({
      title: 'Conflict',
      status: 409,
      detail: 'Email already registered. Please use a different email.',
    }),
  }))

  await page.goto('/register')
  await page.getByLabel('Имя пользователя').fill('Алиса')
  await page.getByLabel('Email').fill('alice@example.com')
  await page.getByLabel('Пароль', { exact: true }).fill('secret123')
  await page.getByLabel('Повторите пароль').fill('secret123')
  await page.getByRole('button', { name: 'Создать аккаунт' }).click()

  await expect(page.getByRole('alert')).toHaveText('Аккаунт с таким email уже существует.')
})

test('offers campaign creation from the campaign catalog to an authenticated user', async ({ page }) => {
  await page.route('**/api/auth/me', (route) => fulfillJson(route, regularUser))
  await page.route('**/api/campaigns/public**', (route) => fulfillJson(route, []))

  await page.goto('/campaigns')

  await expect(page.getByRole('link', { name: 'Создать кампанию' })).toHaveAttribute('href', '/campaign-management/new')
  await expect(page.getByRole('link', { name: 'Мои кампании' })).toHaveAttribute('href', '/campaign-management')
})

test('shows only one character creation action on an empty character page', async ({ page }) => {
  await page.route('**/api/auth/me', (route) => fulfillJson(route, regularUser))
  await page.route('**/api/characters/me', (route) => fulfillJson(route, []))

  await page.goto('/characters')

  await expect(page.getByRole('link', { name: 'Создать персонажа' })).toHaveCount(1)
  await expect(page.getByText('Пока нет персонажей')).toBeVisible()
})

test('opens public characters from the main navigation for an authenticated user', async ({ page }) => {
  await page.route('**/api/auth/me', (route) => fulfillJson(route, regularUser))
  await page.route('**/api/characters/public**', (route) => fulfillJson(route, []))
  await mockDashboard(page)

  await page.goto('/dashboard')
  await page.getByRole('link', { name: 'Персонажи' }).click()

  await expect(page).toHaveURL(/\/characters\/public$/)
  await expect(page.getByRole('heading', { name: 'Публичные персонажи' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Публичные' })).toHaveClass(/active/)
})

test('shows incoming campaign applications without a separate master button', async ({ page }) => {
  await page.route('**/api/auth/me', (route) => fulfillJson(route, regularUser))
  await page.route('**/api/campaign-applications/me', (route) => fulfillJson(route, []))
  await page.route('**/api/campaign-members/me', (route) => fulfillJson(route, []))
  await page.route('**/api/campaigns/me', (route) => fulfillJson(route, [{
    id: 21,
    gameMasterId: regularUser.userId,
    name: 'Тени над портом',
    description: 'Городское приключение',
    status: 'RECRUITING',
    format: 'ONLINE',
    maxPlayerCount: 5,
    minLevel: 3,
    maxLevel: 6,
    schedule: { dayOfWeek: 'SATURDAY', startTime: '18:00:00', timeZone: 'Europe/Moscow' },
    requirements: '',
    createdAt: '2026-11-01T10:00:00Z',
    updatedAt: '2026-12-01T10:00:00Z',
  }]))
  await page.route('**/api/campaigns/21/applications', (route) => fulfillJson(route, [{
    id: 32,
    campaignId: 21,
    applicantId: 2,
    characterId: 12,
    status: 'PENDING',
    message: 'Хочу присоединиться',
    createdAt: '2026-12-02T11:00:00Z',
    updatedAt: '2026-12-02T11:00:00Z',
  }]))

  await page.goto('/applications')

  await expect(page.getByRole('heading', { name: 'Заявки в мои кампании' })).toBeVisible()
  await expect(page.getByText('Тени над портом')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Рассмотреть' })).toHaveAttribute('href', '/campaign-management/21')
  await expect(page.getByRole('link', { name: 'Я мастер' })).toHaveCount(0)
})

test('keeps profile actions together and exposes avatar crop controls', async ({ page }) => {
  await page.route('**/api/auth/me', (route) => fulfillJson(route, regularUser))
  await page.route('**/api/users/me', (route) => fulfillJson(route, {
    userId: regularUser.userId,
    username: regularUser.userName,
    email: regularUser.email,
    role: regularUser.role,
    avatarUrl: null,
    createdAt: '2026-10-01T10:00:00Z',
    updatedAt: '2026-10-01T10:00:00Z',
    emailVerified: true,
  }))

  await page.goto('/profile')

  const saveProfile = page.getByRole('button', { name: 'Сохранить профиль' })
  await expect(saveProfile).toBeDisabled()
  await page.getByLabel('Имя').fill('Новое имя')
  await expect(saveProfile).toBeEnabled()

  await page.locator('#avatar-file').setInputFiles({
    name: 'avatar.png',
    mimeType: 'image/png',
    buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64'),
  })

  await expect(page.getByText('Масштаб')).toBeVisible()
  await expect(page.getByText('По горизонтали')).toBeVisible()
  await expect(page.getByText('По вертикали')).toBeVisible()
})

test('keeps the unified header visible while the profile scrolls', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 })
  await page.route('**/api/auth/me', (route) => fulfillJson(route, regularUser))
  await page.route('**/api/users/me', (route) => fulfillJson(route, {
    userId: regularUser.userId,
    username: regularUser.userName,
    email: regularUser.email,
    role: regularUser.role,
    avatarUrl: null,
    createdAt: '2026-10-01T10:00:00Z',
    updatedAt: '2026-10-01T10:00:00Z',
    emailVerified: true,
  }))

  await page.goto('/profile')
  await page.getByLabel('Имя').waitFor()
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))

  await expect(page.locator('.site-header')).toBeInViewport()
  expect(await page.locator('.site-header').evaluate((element) => element.getBoundingClientRect().top)).toBe(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})
