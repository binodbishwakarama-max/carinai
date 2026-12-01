import { spawn } from "node:child_process"

const procs = [
  spawn("bun", ["--watch", "server/index.ts"], { stdio: "inherit", env: { ...process.env, PORT: "8787" } }),
  spawn("bun", ["node_modules/vite/bin/vite.js", ...process.argv.slice(2)], { stdio: "inherit" }),
]

let closing = false
function shutdown(code = 0) {
  if (closing) return
  closing = true
  for (const p of procs) {
    if (!p.killed) p.kill("SIGTERM")
  }
  process.exit(code)
}

for (const p of procs) {
  p.on("exit", (code) => {
    if (!closing) shutdown(code ?? 0)
  })
}

process.on("SIGINT", () => shutdown(0))
process.on("SIGTERM", () => shutdown(0))
