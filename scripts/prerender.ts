import { mkdir, readFile, rm, writeFile } from "node:fs/promises"
import path from "node:path"
import { pathToFileURL } from "node:url"

const ROUTES = [
  { path: "/", title: "Cairn — AI Agents for Enterprise Support" },
  { path: "/privacy", title: "Privacy Notice — Cairn" },
  { path: "/terms", title: "Terms of Service — Cairn" },
  { path: "/security", title: "Security Overview — Cairn" },
  { path: "/status", title: "System Status — Cairn" },
  { path: "/docs", title: "Documentation — Cairn" },
  { path: "/company", title: "About — Cairn" },
  { path: "/integrations", title: "Integrations — Cairn" },
  { path: "/careers", title: "Careers — Cairn" },
  { path: "/press", title: "Press — Cairn" },
  { path: "/changelog", title: "Changelog — Cairn" },
  { path: "/sign-in", title: "Sign in — Cairn" },
]

async function main() {
  const distDir = path.resolve(process.cwd(), "dist")
  const ssrDir = path.resolve(distDir, "ssr")
  const templatePath = path.join(distDir, "index.html")
  const template = await readFile(templatePath, "utf8")

  const entryPath = path.join(ssrDir, "entry-server.js")
  const { render } = (await import(pathToFileURL(entryPath).href)) as {
    render: (url: string) => string
  }

  for (const route of ROUTES) {
    const rawHtml = render(route.path)
    // Remove duplicate preload tags hoisted before root by React 19 renderToString (already in <head>).
    const appHtml = rawHtml.replace(/^(?:<link\b[^>]*\/?>)+/, "")
    const canonicalHref = `https://cairn.example.com${route.path}`
    const html = template
      .replace("<!--app-html-->", appHtml)
      .replace(/<title>[^<]*<\/title>/, `<title>${route.title}</title>`)
      .replace(
        /<link rel="canonical" href="[^"]*"\s*\/?>/,
        `<link rel="canonical" href="${canonicalHref}" />`,
      )

    const outPath =
      route.path === "/"
        ? templatePath
        : path.join(distDir, route.path.slice(1), "index.html")
    await mkdir(path.dirname(outPath), { recursive: true })
    await writeFile(outPath, html, "utf8")
    console.log(`prerendered ${route.path} -> ${path.relative(process.cwd(), outPath)}`)
  }

  await rm(ssrDir, { recursive: true, force: true })
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
