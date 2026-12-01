import type { CnlSubscribeRequest, CnlTalkRequest, CnlUser } from "../types/landing"
import { getTrackedEventCount } from "./analytics"
import { isEmail } from "./simulation"

const KEYS = {
  talks: "cairn.talkRequests",
  subscribers: "cairn.subscribers",
  users: "cairn.users",
  session: "cairn.session",
}

type StoredUser = CnlUser & {
  salt: string
  passwordHash: string
  createdAt: string
}

const memoryFallback = new Map<string, string>()

function getEnv(name: string): string | undefined {
  return (import.meta as { env?: Record<string, string | undefined> }).env?.[name]
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = typeof window !== "undefined" ? window.localStorage.getItem(key) : memoryFallback.get(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function writeJson(key: string, value: unknown) {
  const encoded = JSON.stringify(value)
  try {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(key, encoded)
    } else {
      memoryFallback.set(key, encoded)
    }
  } catch {
    memoryFallback.set(key, encoded)
  }
}

function removeKey(key: string) {
  try {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(key)
    }
  } catch {
    // Ignore storage removal errors.
  }
  memoryFallback.delete(key)
}

async function hashSecret(secret: string, salt: string): Promise<string> {
  const input = `${salt}:${secret}`
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const bytes = new TextEncoder().encode(input)
    const digest = await crypto.subtle.digest("SHA-256", bytes)
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("")
  }
  let h = 2166136261
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0).toString(16)
}

function randomSalt(): string {
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    const buf = new Uint8Array(12)
    crypto.getRandomValues(buf)
    return Array.from(buf)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("")
  }
  return Math.random().toString(36).slice(2, 14)
}

async function postExternal(url: string, body: unknown) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string }
    throw new Error(data.error || `Request failed (${res.status})`)
  }
}

export async function submitTalk(data: CnlTalkRequest) {
  if (data.website && data.website.trim()) {
    throw new Error("Invalid submission.")
  }
  const name = data.name.trim()
  const company = data.company.trim()
  const email = data.email.trim()
  if (!name) throw new Error("Please enter your name.")
  if (!company) throw new Error("Please enter your company.")
  if (!isEmail(email)) throw new Error("Enter a valid work email.")

  const endpoint = getEnv("VITE_TALK_ENDPOINT")
  if (endpoint) {
    await postExternal(endpoint, {
      name,
      company,
      email,
      volume: data.volume,
      message: data.message.trim(),
    })
    return { ok: true, mode: "remote" as const }
  }

  const list = readJson<(CnlTalkRequest & { id: number; createdAt: string })[]>(KEYS.talks, [])
  list.push({
    id: list.length + 1,
    name,
    company,
    email,
    volume: data.volume,
    message: data.message.trim(),
    createdAt: new Date().toISOString(),
  })
  writeJson(KEYS.talks, list)
  return { ok: true, mode: "local" as const }
}

export async function submitSubscribe(email: string, meta?: CnlSubscribeRequest) {
  if (meta?.website && meta.website.trim()) {
    throw new Error("Invalid submission.")
  }
  const clean = email.trim()
  if (!isEmail(clean)) {
    throw new Error("That doesn't look like a work email.")
  }

  const endpoint = getEnv("VITE_SUBSCRIBE_ENDPOINT")
  if (endpoint) {
    await postExternal(endpoint, { email: clean })
    return { ok: true, mode: "remote" as const }
  }

  const list = readJson<{ email: string; createdAt: string }[]>(KEYS.subscribers, [])
  if (!list.some((x) => x.email.toLowerCase() === clean.toLowerCase())) {
    list.push({ email: clean, createdAt: new Date().toISOString() })
    writeJson(KEYS.subscribers, list)
  }
  return { ok: true, mode: "local" as const }
}

export async function fetchHealth(): Promise<{ status: "operational" | "degraded" }> {
  const healthUrl = getEnv("VITE_HEALTH_URL")
  if (healthUrl) {
    try {
      const res = await fetch(healthUrl, { headers: { Accept: "application/json" } })
      return { status: res.ok ? "operational" : "degraded" }
    } catch {
      return { status: "degraded" }
    }
  }
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return { status: "degraded" }
  }
  return { status: "operational" }
}

export async function fetchSession(): Promise<CnlUser | null> {
  const session = readJson<{ userId: number; expiresAt: number } | null>(KEYS.session, null)
  if (!session || Date.now() >= session.expiresAt) {
    if (session) removeKey(KEYS.session)
    return null
  }
  const users = readJson<StoredUser[]>(KEYS.users, [])
  const found = users.find((u) => u.id === session.userId)
  if (!found) {
    removeKey(KEYS.session)
    return null
  }
  return { id: found.id, name: found.name, email: found.email, company: found.company }
}

export async function registerWorkspace(payload: {
  name: string
  company: string
  email: string
  password: string
  website?: string
}): Promise<CnlUser> {
  if (payload.website && payload.website.trim()) {
    throw new Error("Invalid submission.")
  }
  const name = payload.name.trim()
  const company = payload.company.trim()
  const email = payload.email.trim().toLowerCase()
  const password = payload.password

  if (!name) throw new Error("Please enter your name.")
  if (!company) throw new Error("Please enter your workspace or company.")
  if (!isEmail(email)) throw new Error("Enter a valid work email.")
  if (password.length < 8) throw new Error("Password must be at least 8 characters.")

  const users = readJson<StoredUser[]>(KEYS.users, [])
  if (users.some((u) => u.email.toLowerCase() === email)) {
    throw new Error("An account with that email already exists. Try signing in instead.")
  }

  const salt = randomSalt()
  const passwordHash = await hashSecret(password, salt)
  const id = users.reduce((max, u) => Math.max(max, u.id), 0) + 1
  const record: StoredUser = {
    id,
    name,
    company,
    email,
    salt,
    passwordHash,
    createdAt: new Date().toISOString(),
  }
  users.push(record)
  writeJson(KEYS.users, users)
  writeJson(KEYS.session, { userId: id, expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000 })

  return { id, name, company, email }
}

export async function loginWithPassword(payload: {
  email: string
  password: string
  website?: string
}): Promise<CnlUser> {
  if (payload.website && payload.website.trim()) {
    throw new Error("Invalid submission.")
  }
  const email = payload.email.trim().toLowerCase()
  const password = payload.password
  if (!isEmail(email) || !password) {
    throw new Error("Enter your work email and password.")
  }

  const users = readJson<StoredUser[]>(KEYS.users, [])
  const user = users.find((u) => u.email.toLowerCase() === email)
  if (!user) {
    throw new Error("Invalid email or password.")
  }

  const attemptHash = await hashSecret(password, user.salt)
  if (attemptHash !== user.passwordHash) {
    throw new Error("Invalid email or password.")
  }

  writeJson(KEYS.session, { userId: user.id, expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000 })
  return { id: user.id, name: user.name, email: user.email, company: user.company }
}

export async function checkSsoDirectory(payload: { email: string; website?: string }): Promise<never> {
  if (payload.website && payload.website.trim()) {
    throw new Error("Invalid submission.")
  }
  const email = payload.email.trim().toLowerCase()
  if (!isEmail(email)) {
    throw new Error("Enter your work email to check SSO configuration.")
  }
  const domain = email.split("@")[1] || ""
  throw new Error(
    `No SAML/OIDC directory is connected for ${domain} in this frontend build. Sign in with your workspace password or create a local account.`,
  )
}

export async function logoutSession() {
  removeKey(KEYS.session)
  return { ok: true }
}

export async function fetchWorkspaceSummary(): Promise<{
  talkCount: number
  subscriberCount: number
  eventCount: number
  recentTalks: (CnlTalkRequest & { id: number; createdAt: string })[]
  recentSubscribers: { email: string; createdAt: string }[]
} | null> {
  const user = await fetchSession()
  if (!user) return null
  const talks = readJson<(CnlTalkRequest & { id: number; createdAt: string })[]>(KEYS.talks, [])
  const subscribers = readJson<{ email: string; createdAt: string }[]>(KEYS.subscribers, [])
  return {
    talkCount: talks.length,
    subscriberCount: subscribers.length,
    eventCount: getTrackedEventCount(),
    recentTalks: talks.slice(-3).reverse(),
    recentSubscribers: subscribers.slice(-3).reverse(),
  }
}

export function clearPreviewData() {
  removeKey(KEYS.talks)
  removeKey(KEYS.subscribers)
  removeKey("cairn.eventsCount")
}
