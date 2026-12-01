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
        "components/cairn-agents-landing/cairn-agents-landing.tsx",
      ),
    },
  },
})
