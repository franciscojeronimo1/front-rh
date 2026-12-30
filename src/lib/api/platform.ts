import { API_BASE_URL, ApiError } from "./http"

/** Sessão do painel do dono: separada da sessão de clientes e apagada ao fechar a aba. */
const SESSION_KEY = "platform-session"

export type PlatformBusinessType = "GYM" | "STANDARD"
export type PlatformBilling = "MANUAL" | "STRIPE"
export type AccessStatus = "ACTIVE" | "PENDING" | "EXPIRED" | "NOT_SENT"

export interface PlatformAdmin {
  name: string
  email: string
}

interface PlatformSession {
  token: string
  expiresAt: string
  admin: PlatformAdmin
}

export interface PlatformClient {
  id: string
  name: string
  businessType: PlatformBusinessType
  billing: PlatformBilling
  plan: "FREE" | "PREMIUM"
  subscriptionStatus: string | null
  createdAt: string
  disabledAt: string | null
  lastAccessAt: string | null
  hasLiveStripe: boolean
  usersCount: number
  owner: { name: string; email: string } | null
  accessStatus: AccessStatus
  inviteExpiresAt: string | null
}

export type ClientFilter = "active" | "disabled"

export interface PlatformClientPage {
  clients: PlatformClient[]
  pagination: { page: number; totalPages: number; total: number; pageSize: number }
  summary: { active: number; disabled: number; pending: number }
}

export interface DeletionPreview {
  items: { label: string; count: number }[]
  blockedReason: string | null
}

export interface NewPlatformClient {
  organizationName: string
  ownerName: string
  ownerEmail: string
  businessType: PlatformBusinessType
  billing: PlatformBilling
}

export interface PlatformClientResult {
  client: PlatformClient
  emailSent: boolean
}

export interface PlatformLog {
  id: string
  adminEmail: string
  action: string
  organizationName: string | null
  detail: string | null
  createdAt: string
}

export interface PlatformSetup {
  name: string
  email: string
  secret: string
  otpauthUri: string
  qrCode: string
}

export function getPlatformSession(): PlatformSession | null {
  try {
    const session = JSON.parse(sessionStorage.getItem(SESSION_KEY) ?? "null") as PlatformSession | null
    if (!session || new Date(session.expiresAt).getTime() <= Date.now()) {
      clearPlatformSession()
      return null
    }
    return session
  } catch {
    return null
  }
}

export function clearPlatformSession() {
  sessionStorage.removeItem(SESSION_KEY)
}

function saveSession(session: PlatformSession) {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session))
  return session.admin
}

async function request<T>(path: string, options: { body?: unknown; post?: boolean; auth?: boolean } = {}): Promise<T> {
  const token = options.auth ? getPlatformSession()?.token : undefined
  if (options.auth && !token) throw new ApiError("Sua sessão expirou. Entre novamente.", 401)

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: options.post || options.body ? "POST" : "GET",
      headers: {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
      cache: "no-store",
    })
  } catch {
    throw new ApiError("Não foi possível conectar ao servidor. Verifique sua internet.", 0)
  }

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    if (options.auth && response.status === 401) clearPlatformSession()
    const message =
      data.details?.[0]?.mensagem ||
      data.message ||
      (response.status === 429 ? "Muitas tentativas. Aguarde alguns minutos." : "Não foi possível concluir. Tente novamente.")
    throw new ApiError(message, response.status)
  }
  return data as T
}

export const platformApi = {
  login: async (email: string, password: string, code: string) =>
    saveSession(await request<PlatformSession>("/platform/auth/login", { body: { email, password, code } })),
  startSetup: (token: string) => request<PlatformSetup>("/platform/auth/setup/start", { body: { token } }),
  finishSetup: async (token: string, password: string, code: string) =>
    saveSession(await request<PlatformSession>("/platform/auth/setup/finish", { body: { token, password, code } })),
  logout: async () => {
    try {
      await request("/platform/auth/logout", { post: true, auth: true })
    } finally {
      clearPlatformSession()
    }
  },
  clients: (page: number, status: ClientFilter, search: string) => {
    const query = new URLSearchParams({ page: String(page), status })
    if (search) query.set("search", search)
    return request<PlatformClientPage>(`/platform/clients?${query}`, { auth: true })
  },
  setDisabled: (id: string, disabled: boolean) =>
    request(`/platform/clients/${encodeURIComponent(id)}/${disabled ? "disable" : "enable"}`, { post: true, auth: true }),
  deletionPreview: (id: string) =>
    request<DeletionPreview>(`/platform/clients/${encodeURIComponent(id)}/deletion`, { auth: true }),
  deleteClient: (id: string, confirmName: string, code: string) =>
    request(`/platform/clients/${encodeURIComponent(id)}/delete`, { body: { confirmName, code }, auth: true }),
  createClient: (body: NewPlatformClient) => request<PlatformClientResult>("/platform/clients", { body, auth: true }),
  resendInvite: (id: string) =>
    request<PlatformClientResult>(`/platform/clients/${encodeURIComponent(id)}/invite`, { post: true, auth: true }),
  audit: async () => (await request<{ logs: PlatformLog[] }>("/platform/audit", { auth: true })).logs,
}

export const inviteApi = {
  check: (token: string) =>
    request<{ name: string; email: string; organizationName: string }>("/auth/invite/check", { body: { token } }),
  accept: (token: string, password: string) => request("/auth/invite/accept", { body: { token, password } }),
}

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Não foi possível concluir. Tente novamente."
}
