import { useAuthStore } from '@/stores/authStore'

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'

export class ApiError extends Error {
  status: number
  payload: unknown

  constructor(message: string, status: number, payload: unknown = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.payload = payload
  }
}

export function buildQueryString<T extends object>(params: T = {} as T): string {
  const search = new URLSearchParams()
  Object.entries(params as Record<string, unknown>).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return
    search.set(key, String(value))
  })
  const qs = search.toString()
  return qs ? `?${qs}` : ''
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

interface ApiFetchOptions extends RequestInit {
  /** Nao envia o header Authorization (usado por /auth/login). */
  skipAuth?: boolean
  /** Uso interno: evita loop infinito de retry apos renovar o token. */
  isRetry?: boolean
}

let refreshEmAndamento: Promise<string | null> | null = null

/**
 * Chama POST /auth/refresh diretamente via fetch (sem passar por api/auth.ts)
 * de proposito, para nao criar uma dependencia circular entre client.ts e
 * auth.ts. Isso tambem so roda no caminho de API REAL -- em modo mock,
 * nenhuma chamada passa por apiFetch, entao esse refresh nunca e acionado.
 */
async function tentarRenovarToken(): Promise<string | null> {
  const { refreshToken, setAccessToken, logout } = useAuthStore.getState()
  if (!refreshToken) {
    logout()
    return null
  }

  if (!refreshEmAndamento) {
    refreshEmAndamento = (async () => {
      try {
        const res = await fetch(`${BASE_URL}/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh_token: refreshToken }),
        })
        if (!res.ok) throw new Error('refresh falhou')
        const data = (await res.json()) as { access_token: string }
        setAccessToken(data.access_token)
        return data.access_token
      } catch {
        logout()
        return null
      } finally {
        refreshEmAndamento = null
      }
    })()
  }

  return refreshEmAndamento
}

/**
 * Cliente HTTP fino sobre fetch. Injeta Authorization: Bearer <token>,
 * serializa/desserializa JSON e implementa o interceptor de 401: ao receber
 * 401 (exceto em requests que ja sao retry ou que pedem skipAuth), tenta
 * renovar o access_token via /auth/refresh UMA vez; se funcionar, repete a
 * requisicao original; se falhar, desloga o usuario.
 */
export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const { skipAuth, isRetry, headers, body, ...rest } = options
  const token = useAuthStore.getState().accessToken

  const finalHeaders: HeadersInit = {
    ...(body && !(body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
    ...(token && !skipAuth ? { Authorization: `Bearer ${token}` } : {}),
    ...headers,
  }

  const res = await fetch(`${BASE_URL}${path}`, { ...rest, body, headers: finalHeaders })

  if (res.status === 401 && !skipAuth && !isRetry) {
    const novoToken = await tentarRenovarToken()
    if (novoToken) {
      return apiFetch<T>(path, { ...options, isRetry: true })
    }
    throw new ApiError('Sessao expirada. Faca login novamente.', 401)
  }

  if (!res.ok) {
    let payload: unknown = null
    try {
      payload = await res.json()
    } catch {
      // corpo vazio ou nao-JSON, ignora
    }
    const detalhado = payload as { detail?: string; message?: string } | null
    const mensagem = detalhado?.detail ?? detalhado?.message ?? res.statusText ?? 'Erro inesperado'
    throw new ApiError(mensagem, res.status, payload)
  }

  if (res.status === 204) return undefined as T

  const contentType = res.headers.get('content-type') ?? ''
  if (contentType.includes('application/json')) {
    return (await res.json()) as T
  }
  return undefined as T
}

/** Variante que devolve o Blob cru (usada pelo export de CSV). */
export async function apiFetchBlob(path: string, options: ApiFetchOptions = {}): Promise<Blob> {
  const { skipAuth, headers, ...rest } = options
  const token = useAuthStore.getState().accessToken

  const res = await fetch(`${BASE_URL}${path}`, {
    ...rest,
    headers: {
      ...(token && !skipAuth ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  })

  if (!res.ok) {
    throw new ApiError('Falha ao exportar CSV', res.status)
  }

  return res.blob()
}
