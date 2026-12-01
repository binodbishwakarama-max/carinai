import { existsSync } from "node:fs"
import path from "node:path"
import { createApiApp } from "./app"

const port = Number(process.env.PORT || 8787)
const distCandidate = path.resolve(process.cwd(), "dist")
const distDir = process.env.SERVE_STATIC === "true" && existsSync(distCandidate) ? distCandidate : undefined
const dbPath = process.env.DB_PATH || undefined

const app = createApiApp({ distDir, dbPath })

const server = Bun.serve({
  port,
  fetch: app.fetch,
})

console.log(`Cairn API server listening on http://127.0.0.1:${server.port}${distDir ? " (serving dist/)" : ""}`)
