import { StrictMode } from "react"
import { createRoot, hydrateRoot } from "react-dom/client"
import { App } from "./App"
import { normalizeRoute } from "./components/SubPages"

const rootEl = document.getElementById("root")!
const initialPath = normalizeRoute(window.location.pathname)
const hasPreRenderedHtml =
  rootEl.childElementCount > 0 && !rootEl.innerHTML.includes("<!--app-html-->")

if (hasPreRenderedHtml) {
  hydrateRoot(
    rootEl,
    <StrictMode>
      <App initialPath={initialPath} />
    </StrictMode>,
  )
} else {
  createRoot(rootEl).render(
    <StrictMode>
      <App initialPath={initialPath} />
    </StrictMode>,
  )
}
