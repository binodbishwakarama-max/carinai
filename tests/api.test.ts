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

  test("auth register, session cookie, summary, login, sso, and logout flow works end-to-end", async () => {
    const app = makeTestApp(10)

    const anonMe = await app.fetch(new Request("http://localhost/api/auth/me"))
    expect(anonMe.status).toBe(200)
    expect((await anonMe.json()) as { authenticated: boolean; user: unknown }).toEqual({
      authenticated: false,
      user: null,
    })

    const unauthSummary = await app.fetch(new Request("http://localhost/api/auth/summary"))
    expect(unauthSummary.status).toBe(401)

    const weakPw = await app.fetch(
      new Request("http://localhost/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Ada Lovelace",
          company: "Analytical",
          email: "ada@analytical.org",
          password: "short",
        }),
      }),
    )
    expect(weakPw.status).toBe(400)

    const reg = await app.fetch(
      new Request("http://localhost/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Ada Lovelace",
          company: "Analytical",
          email: "ada@analytical.org",
          password: "correct-horse-battery",
        }),
      }),
    )
    expect(reg.status).toBe(201)
    const setCookie = reg.headers.get("set-cookie") || ""
    expect(setCookie).toContain("cnl_session=")
    expect(setCookie).toContain("HttpOnly")
    const cookieHeader = setCookie.split(";")[0]

    const authedMe = await app.fetch(
      new Request("http://localhost/api/auth/me", { headers: { Cookie: cookieHeader } }),
    )
    const authedBody = (await authedMe.json()) as { authenticated: boolean; user: { email: string } }
    expect(authedBody.authenticated).toBe(true)
    expect(authedBody.user.email).toBe("ada@analytical.org")

    const summary = await app.fetch(
      new Request("http://localhost/api/auth/summary", { headers: { Cookie: cookieHeader } }),
    )
    expect(summary.status).toBe(200)
    expect((await summary.json()) as { talkCount: number }).toHaveProperty("talkCount", 0)

    const dup = await app.fetch(
      new Request("http://localhost/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Ada",
          company: "Analytical",
          email: "ada@analytical.org",
          password: "correct-horse-battery",
        }),
      }),
    )
    expect(dup.status).toBe(409)

    const badLogin = await app.fetch(
      new Request("http://localhost/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "ada@analytical.org", password: "wrong-password" }),
      }),
    )
    expect(badLogin.status).toBe(401)

    const goodLogin = await app.fetch(
      new Request("http://localhost/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "ada@analytical.org", password: "correct-horse-battery" }),
      }),
    )
    expect(goodLogin.status).toBe(200)
    expect(goodLogin.headers.get("set-cookie")).toContain("cnl_session=")

    const sso = await app.fetch(
      new Request("http://localhost/api/auth/sso", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "ada@analytical.org" }),
      }),
    )
    expect(sso.status).toBe(404)

    const logout = await app.fetch(
      new Request("http://localhost/api/auth/logout", {
        method: "POST",
        headers: { Cookie: cookieHeader },
      }),
    )
    expect(logout.status).toBe(200)

    const postLogoutMe = await app.fetch(
      new Request("http://localhost/api/auth/me", { headers: { Cookie: cookieHeader } }),
    )
    expect(((await postLogoutMe.json()) as { authenticated: boolean }).authenticated).toBe(false)
  })
})
