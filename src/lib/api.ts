import type { CnlSubscribeRequest, CnlTalkRequest, CnlUser } from "../types/landing"

async function postJson<T = { ok?: boolean }>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`)
  }
  return data
}

export function submitTalk(data: CnlTalkRequest) {
  return postJson("/api/talk", data)
}

export function submitSubscribe(email: string, meta?: CnlSubscribeRequest) {
  return postJson("/api/subscribe", {
    email,
    website: meta?.website || "",
  })
}

export async function fetchHealth(): Promise<{ status: "operational" | "degraded" }> {
  try {
    const res = await fetch("/api/health", { headers: { Accept: "application/json" } })
    if (!res.ok) return { status: "degraded" }
    const body = (await res.json()) as { ok?: boolean; status?: string }
    return { status: body.ok ? "operational" : "degraded" }
  } catch {
    return { status: "degraded" }
  }
}

export async function fetchSession(): Promise<CnlUser | null> {
  try {
    const res = await fetch("/api/auth/me", {
      credentials: "same-origin",
      headers: { Accept: "application/json" },
    })
    if (!res.ok) return null
    const body = (await res.json()) as { authenticated?: boolean; user?: CnlUser | null }
    return body.authenticated && body.user ? body.user : null
  } catch {
    return null
  }
}

export async function loginWithPassword(payload: {
  email: string
  password: string
  website?: string
}): Promise<CnlUser> {
  const res = await postJson<{ ok: boolean; user: CnlUser }>("/api/auth/login", payload)
  return res.user
}

export async function registerWorkspace(payload: {
  name: string
  company: string
  email: string
  password: string
  website?: string
}): Promise<CnlUser> {
  const res = await postJson<{ ok: boolean; user: CnlUser }>("/api/auth/register", payload)
  return res.user
}

export async function checkSsoDirectory(payload: { email: string; website?: string }) {
  return postJson<{ ok: boolean; redirectUrl?: string; message?: string }>("/api/auth/sso", payload)
}

export async function logoutSession() {
  return postJson<{ ok: boolean }>("/api/auth/logout", {})
}

export async function fetchWorkspaceSummary(): Promise<{
  talkCount: number
  subscriberCount: number
  eventCount: number
} | null> {
  try {
    const res = await fetch("/api/auth/summary", {
      credentials: "same-origin",
      headers: { Accept: "application/json" },
    })
    if (!res.ok) return null
    return (await res.json()) as { talkCount: number; subscriberCount: number; eventCount: number }
  } catch {
    return null
  }
}
