import { authenticatedFetch, authenticatedFetchWithRetry } from "./http"

export type CredentialType = "PASSWORD" | "CARD" | "FINGERPRINT" | "FACE"
export type DeviceBrand = "TOPDATA" | "CONTROLID" | "HENRY" | "GENERIC"
export type DeviceConnection = "TCP" | "SERIAL" | "USB"
export type DeviceMode = "ONLINE" | "OFFLINE"
export type AccessDenialCode =
  | "OK"
  | "INADIMPLENTE"
  | "INATIVO"
  | "NAO_ENCONTRADO"
  | "FORA_DO_HORARIO"
  | "DUPLICADO"
  | "CREDENCIAL_INATIVA"

export interface MemberCredentialRow {
  id: string
  type: CredentialType
  identifier: string | null
  label: string | null
  fingerIndex: number | null
  deviceId: string | null
  deviceUserId: string | null
  active: boolean
  createdAt: string
  updatedAt: string
}

export interface AccessDevice {
  id: string
  name: string
  brand: DeviceBrand
  model: string | null
  connection: DeviceConnection
  host: string | null
  port: number | null
  ipAddress: string | null
  mode: DeviceMode
  supportedCredentialTypes: CredentialType[]
  active: boolean
  lastSeenAt: string | null
  agentConfigured: boolean
  online: boolean
}

export interface AccessLogRow {
  id: string
  occurredAt: string
  result: "GRANTED" | "DENIED"
  denialCode: AccessDenialCode | null
  credentialType: CredentialType | null
  reason: string | null
  method: string
  member: { id: string; name: string } | null
  device: { id: string; name: string } | null
}

async function json<T>(promise: Promise<Response>): Promise<T> {
  const res = await promise
  return res.json() as Promise<T>
}

export function getAccessDevices() {
  return json<{ devices: AccessDevice[] }>(authenticatedFetchWithRetry("/gym/access/devices"))
}

export function createAccessDevice(data: {
  name: string
  brand?: DeviceBrand
  model?: string | null
  host?: string | null
  port?: number | null
  connection?: DeviceConnection
  mode?: DeviceMode
}) {
  return json<{ message: string; device: AccessDevice; agentToken: string; agentTokenShownOnce: boolean }>(
    authenticatedFetch("/gym/access/devices", { method: "POST", body: JSON.stringify(data) })
  )
}

export function updateAccessDevice(id: string, data: Partial<AccessDevice>) {
  return json<{ message: string; device: AccessDevice }>(
    authenticatedFetch(`/gym/access/devices/${id}`, { method: "PATCH", body: JSON.stringify(data) })
  )
}

export function rotateAccessDeviceToken(id: string) {
  return json<{ message: string; agentToken: string; agentTokenShownOnce: boolean }>(
    authenticatedFetch(`/gym/access/devices/${id}/rotate-token`, { method: "POST" })
  )
}

export function deleteAccessDevice(id: string) {
  return json<{ message: string }>(
    authenticatedFetch(`/gym/access/devices/${id}`, { method: "DELETE" })
  )
}

export function getMemberCredentials(memberId: string) {
  return json<{
    credentials: MemberCredentialRow[]
    enrollPending: { id: string; fingerIndex: number | null; label: string | null; createdAt: string } | null
  }>(authenticatedFetch(`/gym/members/${memberId}/credentials`))
}

export function rotateMemberAccessPassword(memberId: string) {
  return json<{ message: string; accessCode: string }>(
    authenticatedFetch(`/gym/members/${memberId}/credentials/password/rotate`, { method: "POST" })
  )
}

export function setMemberAccessPassword(memberId: string, accessCode: string) {
  return json<{ message: string; accessCode: string }>(
    authenticatedFetch(`/gym/members/${memberId}/credentials/password`, {
      method: "PUT",
      body: JSON.stringify({ accessCode }),
    })
  )
}

export function upsertMemberCard(memberId: string, cardNumber: string, label?: string) {
  return json<{ message: string; credential: MemberCredentialRow }>(
    authenticatedFetch(`/gym/members/${memberId}/credentials/card`, {
      method: "POST",
      body: JSON.stringify({ cardNumber, label }),
    })
  )
}

export function requestFingerprintEnroll(memberId: string, body?: { fingerIndex?: number; label?: string; deviceId?: string }) {
  return json<{ message: string; enrollment: { id: string } }>(
    authenticatedFetch(`/gym/members/${memberId}/credentials/fingerprint/enroll`, {
      method: "POST",
      body: JSON.stringify(body ?? {}),
    })
  )
}

export function setCredentialActive(credentialId: string, active: boolean) {
  return json<{ message: string; credential: MemberCredentialRow }>(
    authenticatedFetch(`/gym/access/credentials/${credentialId}`, {
      method: "PATCH",
      body: JSON.stringify({ active }),
    })
  )
}

export function getAccessLogs(params: { date?: string; result?: "ALL" | "GRANTED" | "DENIED"; page?: number }) {
  const sp = new URLSearchParams()
  if (params.date) sp.set("date", params.date)
  if (params.result && params.result !== "ALL") sp.set("result", params.result)
  if (params.page) sp.set("page", String(params.page))
  const qs = sp.toString()
  return json<{ logs: AccessLogRow[]; pagination: { page: number; total: number; totalPages: number } }>(
    authenticatedFetch(`/gym/access/logs${qs ? `?${qs}` : ""}`)
  )
}