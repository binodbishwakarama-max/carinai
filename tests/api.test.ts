import { afterEach, describe, expect, test } from "bun:test"
import { createApiApp } from "../server/app"

let cleanup: (() => void) | null = null

afterEach(() => {
  cleanup?.()
  cleanup = null
})

function makeTestApp(rateLimitMax = 5) {
  const app = createApiApp({
    dbPath: ":memory:",
    rateLimitMax,
    rateLimitWindowMs: 60_000,
  })
  cleanup = () => app.close()
  return app
}

describe("Bun API server endpoints", () => {
  test("GET /api/health confirms operational SQLite status", async () => {
    const app = makeTestApp()
    const res = await app.fetch(new Request("http://localhost/api/health"))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { ok: boolean; status: string }
    expect(body.ok).toBe(true)
    expect(body.status).toBe("operational")
  })

  test("POST /api/talk validates fields, blocks honeypot, and persists valid requests", async () => {
    const app = makeTestApp(10)

    const bad = await app.fetch(
      new Request("http://localhost/api/talk", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-forwarded-for": "10.0.0.1" },
        body: JSON.stringify({ name: "Ada", company: "Acme", email: "invalid-email" }),
      }),
    )
    expect(bad.status).toBe(400)

    const bot = await app.fetch(
      new Request("http://localhost/api/talk", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-forwarded-for": "10.0.0.1" },
        body: JSON.stringify({
          name: "Ada",
          company: "Acme",
          email: "ada@acme.com",
          website: "https://spam.example",
        }),
      }),
    )
    expect(bot.status).toBe(400)

    const ok = await app.fetch(
      new Request("http://localhost/api/talk", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-forwarded-for": "10.0.0.2" },
        body: JSON.stringify({
          name: "Ada Lovelace",
          company: "Analytical Engines",
          email: "ada@analytical.org",
          volume: "100k–1M",
          message: "Need after-hours voice coverage",
          website: "",
        }),
      }),
    )
    expect(ok.status).toBe(201)
    const row = app.db.query("SELECT name, email, company FROM talk_requests").get() as {
      name: string
      email: string
      company: string
    }
    expect(row).toEqual({
      name: "Ada Lovelace",
      email: "ada@analytical.org",
      company: "Analytical Engines",
    })
  })

  test("POST /api/subscribe validates, upserts, and enforces rate limits", async () => {
    const app = makeTestApp(2)
    const headers = { "Content-Type": "application/json", "x-forwarded-for": "192.168.1.9" }

    const bad = await app.fetch(
      new Request("http://localhost/api/subscribe", {
        method: "POST",
        headers,
        body: JSON.stringify({ email: "not-an-email" }),
      }),
    )
    expect(bad.status).toBe(400)

    const first = await app.fetch(
      new Request("http://localhost/api/subscribe", {
        method: "POST",
        headers,
        body: JSON.stringify({ email: "lead@company.com" }),
      }),
    )
    expect(first.status).toBe(201)

    const limited = await app.fetch(
      new Request("http://localhost/api/subscribe", {
        method: "POST",
        headers,
        body: JSON.stringify({ email: "another@company.com" }),
      }),
    )
    expect(limited.status).toBe(429)
    expect(limited.headers.get("Retry-After")).toBeTruthy()
  })

  test("POST /api/events records telemetry events", async () => {
    const app = makeTestApp()
    const res = await app.fetch(
      new Request("http://localhost/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "hero_scenario_select", path: "/", detail: { label: "Outage" } }),
      }),
    )
    expect(res.status).toBe(202)
    const row = app.db.query("SELECT name, detail_json FROM analytics_events").get() as {
      name: string
      detail_json: string
    }
    expect(row.name).toBe("hero_scenario_select")
    expect(row.detail_json).toContain("Outage")
  })
})
