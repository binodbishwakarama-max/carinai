import { mkdir, readFile, rm, writeFile } from "node:fs/promises"
import path from "node:path"
import { pathToFileURL } from "node:url"

const ROUTES = [
  { path: "/", title: "Cairn — AI Agents for Enterprise Support" },
  { path: "/sign-in", title: "Sign in — Cairn" },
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
]

function resolveSiteOrigin() {
  const explicit = process.env.SITE_URL
  if (explicit) return explicit.replace(/\/+$/, "")
  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL
  if (vercelProd) return `https://${vercelProd.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`
  const vercelUrl = process.env.VERCEL_URL
  if (vercelUrl) return `https://${vercelUrl.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`
  return "https://cairn.example.com"
}

async function main() {
  const distDir = path.resolve(process.cwd(), "dist")
  const ssrDir = path.resolve(distDir, "ssr")
  const templatePath = path.join(distDir, "index.html")
  const template = await readFile(templatePath, "utf8")
  const origin = resolveSiteOrigin()

  const entryPath = path.join(ssrDir, "entry-server.js")
  const { render } = await import(pathToFileURL(entryPath).href)

  for (const route of ROUTES) {
    const rawHtml = render(route.path)
    // Remove duplicate preload tags hoisted before root by React 19 renderToString (already in <head>).
    const appHtml = rawHtml.replace(/^(?:<link\b[^>]*\/?>)+/, "")
    const canonicalHref = `${origin}${route.path}`
    const html = template
      .replace("<!--app-html-->", appHtml)
      .replace(/<title>[^<]*<\/title>/, `<title>${route.title}</title>`)
      .replace(/<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${canonicalHref}" />`)
      .replace(/content="\/images\/hero-fog-1600\.jpg"/g, `content="${origin}/images/hero-fog-1600.jpg"`)

    const outPath = route.path === "/" ? templatePath : path.join(distDir, route.path.slice(1), "index.html")
    await mkdir(path.dirname(outPath), { recursive: true })
    await writeFile(outPath, html, "utf8")
    console.log(`prerendered ${route.path} -> ${path.relative(process.cwd(), outPath)}`)
  }

  const sitemapUrls = ROUTES.filter((r) => r.path !== "/sign-in")
    .map((r) => `  <url><loc>${origin}${r.path}</loc></url>`)
    .join("\n")
  await writeFile(
    path.join(distDir, "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapUrls}\n</urlset>\n`,
    "utf8",
  )
  await writeFile(
    path.join(distDir, "robots.txt"),
    `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`,
    "utf8",
  )

  await rm(ssrDir, { recursive: true, force: true })
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
