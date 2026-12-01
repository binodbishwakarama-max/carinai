import path from "node:path"
import { fileURLToPath } from "node:url"
import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"

const rootDir = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  plugins: [react()],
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
    proxy: {
      "/api": {
        target: "http://127.0.0.1:8787",
        changeOrigin: true,
      },
    },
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
