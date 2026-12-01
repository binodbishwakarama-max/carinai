import { existsSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"

const rootDir = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  plugins: [
    react(),
    {
      name: "ssg-preview-routes",
      configurePreviewServer(server) {
        server.middlewares.use((req, _res, next) => {
          const rawUrl = (req.url || "/").split("?")[0]
          if (rawUrl !== "/" && !path.extname(rawUrl)) {
            const clean = rawUrl.replace(/^\/+|\/+$/g, "")
            const candidate = path.resolve(rootDir, "dist", clean, "index.html")
            if (existsSync(candidate)) {
              req.url = "/" + clean + "/index.html"
            }
          }
          next()
        })
      },
    },
  ],
  resolve: {
    alias: {
      "@/components/ui/cairn-agents-landing": path.resolve(
        rootDir,
        "src/components/CairnAgentsLanding.tsx",
      ),
    },
  },
  server: {
    port: 5180,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/gsap")) return "vendor-gsap"
          if (id.includes("node_modules/react")) return "vendor-react"
          return undefined
        },
      },
    },
  },
})
