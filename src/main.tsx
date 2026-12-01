import { StrictMode, useEffect, useState } from "react"
import { createRoot } from "react-dom/client"
import Demo from "../components/cairn-agents-landing/demo"
import DemoEmber from "../components/cairn-agents-landing/demo-ember"

type Variant = "fog" | "ember"

function getVariantFromHash(hash: string): Variant | null {
  if (hash === "#cairn-agents-landing/ember" || hash === "#ember") return "ember"
  if (hash === "#cairn-agents-landing" || hash === "" || hash === "#") return "fog"
  return null
}

function App() {
  const [variant, setVariant] = useState<Variant>(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get("variant") === "ember") return "ember"
    return getVariantFromHash(window.location.hash) ?? "fog"
  })

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    document.documentElement.classList.toggle("dark", params.has("dark"))
  }, [])

  useEffect(() => {
    const onHashChange = () => {
      const next = getVariantFromHash(window.location.hash)
      if (next) setVariant(next)
    }
    window.addEventListener("hashchange", onHashChange)
    return () => window.removeEventListener("hashchange", onHashChange)
  }, [])

  return variant === "ember" ? <DemoEmber /> : <Demo />
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
