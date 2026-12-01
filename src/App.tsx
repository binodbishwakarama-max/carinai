import { useEffect, useState } from "react"
import Demo from "../components/cairn-agents-landing/demo"
import DemoEmber from "../components/cairn-agents-landing/demo-ember"

type Variant = "fog" | "ember"

function getVariantFromHash(hash: string): Variant | null {
  if (hash === "#cairn-agents-landing/ember" || hash === "#ember") return "ember"
  if (hash === "#cairn-agents-landing" || hash === "" || hash === "#") return "fog"
  return null
}

export function App({ initialPath = "/" }: { initialPath?: string }) {
  // Always match SSR output on the very first pass, then apply hash/query overrides post-mount.
  const [variant, setVariant] = useState<Variant>("fog")

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    document.documentElement.classList.toggle("dark", params.has("dark"))
    if (params.get("variant") === "ember") {
      setVariant("ember")
    } else {
      const next = getVariantFromHash(window.location.hash)
      if (next) setVariant(next)
    }

    const onHashChange = () => {
      const next = getVariantFromHash(window.location.hash)
      if (next) setVariant(next)
    }
    window.addEventListener("hashchange", onHashChange)
    return () => window.removeEventListener("hashchange", onHashChange)
  }, [])

  return variant === "ember" ? <DemoEmber initialPath={initialPath} /> : <Demo initialPath={initialPath} />
}
