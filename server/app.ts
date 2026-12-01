import { Database } from "bun:sqlite"
import { existsSync, mkdirSync, statSync } from "node:fs"
import path from "node:path"
import { isEmail } from "../src/lib/simulation"

export interface ApiAppOptions {
  dbPath?: string
  distDir?: string
  webhookUrl?: string
  rateLimitMax?: number
  rateLimitWindowMs?: number
}

interface RateBucket {
  count: number
  resetAt: number
}

function json(data: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...headers,
    },
  })
}

function getClientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for")
  if (fwd) return fwd.split(",")[0].trim()
  return req.headers.get("x-real-ip") || "local"
}

export function createApiApp(options: ApiAppOptions = {}) {
  const dbPath = options.dbPath ?? path.resolve(process.cwd(), "data/leads.db")
  if (dbPath !== ":memory:") {
    mkdirSync(path.dirname(dbPath), { recursive: true })
  }

  const db = new Database(dbPath)
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS talk_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      company TEXT NOT NULL,
      volume TEXT NOT NULL,
      message TEXT NOT NULL,
      ip TEXT,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS subscribers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      ip TEXT,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS analytics_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      path TEXT,
      detail_json TEXT,
      created_at TEXT NOT NULL
    );
  `)

  const insertTalk = db.prepare(
    `INSERT INTO talk_requests (name, email, company, volume, message, ip, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  )
  const upsertSubscriber = db.prepare(
    `INSERT INTO subscribers (email, ip, created_at)
     VALUES (?, ?, ?)
     ON CONFLICT(email) DO UPDATE SET ip = excluded.ip, created_at = excluded.created_at`,
  )
  const insertEvent = db.prepare(
    `INSERT INTO analytics_events (name, path, detail_json, created_at)
     VALUES (?, ?, ?, ?)`,
  )

  const rateLimitMax = options.rateLimitMax ?? 10
  const rateLimitWindowMs = options.rateLimitWindowMs ?? 60_000
  const buckets = new Map<string, RateBucket>()

  function checkRateLimit(ip: string): { allowed: boolean; retryAfterSec: number } {
    const now = Date.now()
    const entry = buckets.get(ip)
    if (!entry || now >= entry.resetAt) {
      buckets.set(ip, { count: 1, resetAt: now + rateLimitWindowMs })
      return { allowed: true, retryAfterSec: 0 }
    }
    if (entry.count >= rateLimitMax) {
      return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)) }
    }
    entry.count += 1
    return { allowed: true, retryAfterSec: 0 }
  }

  async function forwardWebhook(kind: string, payload: unknown) {
    const url = options.webhookUrl || process.env.WEBHOOK_URL
    if (!url) return
    try {
      await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, payload, timestamp: new Date().toISOString() }),
      })
    } catch (err) {
      console.error("[webhook] failed:", err)
    }
  }

  function resolveStaticFile(pathname: string): string | null {
    if (!options.distDir) return null
    const clean = decodeURIComponent(pathname).split("?")[0]
    const safePath = path.normalize(clean).replace(/^(\.\.[/\\])+/, "")
    const candidate = path.join(options.distDir, safePath)

    if (existsSync(candidate) && statSync(candidate).isFile()) {
      return candidate
    }
    const nestedIndex = path.join(options.distDir, safePath, "index.html")
    if (existsSync(nestedIndex) && statSync(nestedIndex).isFile()) {
      return nestedIndex
    }
    const rootIndex = path.join(options.distDir, "index.html")
    if (existsSync(rootIndex) && statSync(rootIndex).isFile()) {
      return rootIndex
    }
    return null
  }

  async function fetchHandler(req: Request): Promise<Response> {
    const url = new URL(req.url)
    const { pathname } = url

    if (pathname === "/api/health" && req.method === "GET") {
      try {
        db.query("SELECT 1 as ok").get()
        return json({ ok: true, status: "operational", timestamp: new Date().toISOString() })
      } catch {
        return json({ ok: false, status: "degraded" }, 503)
      }
    }

    if (pathname === "/api/talk" && req.method === "POST") {
      const ip = getClientIp(req)
      const rl = checkRateLimit(ip)
      if (!rl.allowed) {
        return json(
          { error: "Too many submissions. Please wait a moment and try again." },
          429,
          { "Retry-After": String(rl.retryAfterSec) },
        )
      }

      let body: Record<string, unknown>
      try {
        body = (await req.json()) as Record<string, unknown>
      } catch {
        return json({ error: "Invalid JSON body." }, 400)
      }

      if (typeof body.website === "string" && body.website.trim().length > 0) {
        return json({ error: "Invalid submission." }, 400)
      }

      const name = typeof body.name === "string" ? body.name.trim() : ""
      const email = typeof body.email === "string" ? body.email.trim() : ""
      const company = typeof body.company === "string" ? body.company.trim() : ""
      const volume = typeof body.volume === "string" ? body.volume.trim().slice(0, 60) : ""
      const message = typeof body.message === "string" ? body.message.trim().slice(0, 2000) : ""

      if (!name || name.length > 120) return json({ error: "Please enter your name." }, 400)
      if (!company || company.length > 120) return json({ error: "Please enter your company." }, 400)
      if (!isEmail(email) || email.length > 160) return json({ error: "Enter a valid work email." }, 400)

      const now = new Date().toISOString()
      const res = insertTalk.run(name, email, company, volume, message, ip, now)
      await forwardWebhook("talk_request", { id: res.lastInsertRowid, name, email, company, volume, message })
      return json({ ok: true, id: Number(res.lastInsertRowid) }, 201)
    }

    if (pathname === "/api/subscribe" && req.method === "POST") {
      const ip = getClientIp(req)
      const rl = checkRateLimit(ip)
      if (!rl.allowed) {
        return json(
          { error: "Too many submissions. Please wait a moment and try again." },
          429,
          { "Retry-After": String(rl.retryAfterSec) },
        )
      }

      let body: Record<string, unknown>
      try {
        body = (await req.json()) as Record<string, unknown>
      } catch {
        return json({ error: "Invalid JSON body." }, 400)
      }

      if (typeof body.website === "string" && body.website.trim().length > 0) {
        return json({ error: "Invalid submission." }, 400)
      }

      const email = typeof body.email === "string" ? body.email.trim() : ""
      if (!isEmail(email) || email.length > 160) {
        return json({ error: "That doesn't look like a work email." }, 400)
      }

      const now = new Date().toISOString()
      const res = upsertSubscriber.run(email, ip, now)
      await forwardWebhook("subscribe", { email })
      return json({ ok: true, id: Number(res.lastInsertRowid) }, 201)
    }

    if (pathname === "/api/events" && req.method === "POST") {
      try {
        const body = (await req.json()) as {
          name?: unknown
          path?: unknown
          detail?: unknown
        }
        const name = typeof body.name === "string" ? body.name.slice(0, 64) : ""
        if (!name) return json({ error: "Missing event name." }, 400)
        const eventPath = typeof body.path === "string" ? body.path.slice(0, 200) : "/"
        const detailJson = body.detail ? JSON.stringify(body.detail).slice(0, 1000) : null
        insertEvent.run(name, eventPath, detailJson, new Date().toISOString())
        return json({ ok: true }, 202)
      } catch {
        return json({ error: "Invalid event payload." }, 400)
      }
    }

    if (pathname.startsWith("/api/")) {
      return json({ error: "Not found" }, 404)
    }

    if (options.distDir && (req.method === "GET" || req.method === "HEAD")) {
      const filePath = resolveStaticFile(pathname)
      if (filePath) {
        const isStaticAsset =
          pathname.startsWith("/assets/") || pathname.startsWith("/fonts/") || pathname.startsWith("/images/")
        const headers: Record<string, string> = {
          "Cache-Control": isStaticAsset ? "public, max-age=31536000, immutable" : "public, max-age=60",
        }
        return new Response(Bun.file(filePath), { headers })
      }
    }

    return new Response("Not found", { status: 404 })
  }

  return {
    db,
    fetch: fetchHandler,
    close: () => db.close(),
  }
}
