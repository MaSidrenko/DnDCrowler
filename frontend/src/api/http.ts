export interface ProblemDetails {
  detail?: string
  message?: string
  title?: string
  error?: string
}

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== 'object') return fallback
  const problem = payload as ProblemDetails
  return problem.detail ?? problem.message ?? problem.error ?? problem.title ?? fallback
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  headers.set('Accept', 'application/json')
  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(path, { ...init, headers, credentials: 'include' })

  if (!response.ok) {
    const fallback = `Запрос завершился с ошибкой ${response.status}`
    const contentType = response.headers.get('content-type')?.toLowerCase()
    const isJson = contentType?.includes('application/json') || contentType?.includes('+json')
    const payload = isJson ? await response.json().catch(() => null) : null
    throw new ApiError(response.status, extractErrorMessage(payload, fallback))
  }

  if (response.status === 204) return undefined as T
  return response.json() as Promise<T>
}

interface CsrfToken {
  headerName: string
  parameterName: string
  token: string
}

async function getCsrfToken(): Promise<CsrfToken> {
  return apiRequest<CsrfToken>('/api/auth/csrf')
}

export async function csrfRequest<T>(path: string, init: RequestInit): Promise<T> {
  const csrf = await getCsrfToken()
  const headers = new Headers(init.headers)
  headers.set(csrf.headerName, csrf.token)
  return apiRequest<T>(path, { ...init, headers })
}
