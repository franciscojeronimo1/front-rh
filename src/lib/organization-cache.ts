import type { Organization } from "@/lib/api/organization"

let cached: Organization | null = null
let inflight: Promise<Organization> | null = null

export function getCachedOrganization(): Organization | null {
  return cached
}

export function setCachedOrganization(org: Organization): void {
  cached = org
}

export function getOrganizationInflight(): Promise<Organization> | null {
  return inflight
}

export function setOrganizationInflight(promise: Promise<Organization> | null): void {
  inflight = promise
}

export function resetOrganizationCache(): void {
  cached = null
  inflight = null
}