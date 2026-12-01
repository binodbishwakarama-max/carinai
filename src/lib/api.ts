import type { CnlSubscribeRequest, CnlTalkRequest } from "../types/landing"

async function postJson(url: string, body: unknown) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
  const data = (await res.json().catch(() => ({}))) as { error?: string; ok?: boolean }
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
