import { API_BASE_URL } from "./http"

export interface LoginResponse {
  message: string
  user: {
    id: string
    name: string
    email: string
    role: "ADMIN" | "STAFF"
    organizationId?: string | null
    businessType?: "STANDARD" | "GYM"
  }
  token: string
}

export interface LoginRequest {
  email: string
  password: string
}

export async function login(data: LoginRequest): Promise<LoginResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({
      message: "Erro ao fazer login. Tente novamente.",
    }))
    throw new Error(error.message || "Erro ao fazer login")
  }

  return response.json()
}

/** Chama GET /health para aquecer o banco (cold start). Rota pública. Não bloqueia o app em caso de falha. */
export async function checkHealth(): Promise<void> {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 25000)
  try {
    await fetch(`${API_BASE_URL}/health`, { signal: controller.signal })
  } catch {
    // Ignora; as telas que precisam de dados usam retry
  } finally {
    clearTimeout(timeoutId)
  }
}

/** Pede o e-mail de recuperação. A resposta é sempre genérica (não revela se o e-mail existe). */
export async function requestPasswordReset(email: string): Promise<{ message: string }> {
  const response = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data.message || "Não foi possível processar o pedido. Tente novamente.")
  }
  return data
}

/** Troca a senha usando o token recebido por e-mail. */
export async function resetPassword(token: string, password: string): Promise<{ message: string }> {
  const response = await fetch(`${API_BASE_URL}/auth/reset-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, password }),
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data.message || "Não foi possível redefinir a senha.")
  }
  return data
}
