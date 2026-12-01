import * as React from "react"
import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import {
  DEFAULT_CALL,
  DEFAULT_CANVAS,
  DEFAULT_CTA,
  DEFAULT_FOOTER,
  DEFAULT_IMAGES,
  DEFAULT_LOGOS,
  DEFAULT_NAV,
  DEFAULT_QUOTES,
  DEFAULT_SCENARIOS,
  DEFAULT_STATS,
  DEFAULT_VOLUMES,
} from "../data/defaults"
import { trackEvent } from "../lib/analytics"
import { fetchHealth, fetchSession } from "../lib/api"
import { useIso, useReduced } from "../lib/hooks"
import { resolvePalette } from "../lib/simulation"
import "../styles/cairn.css"
import type { CairnAgentsLandingProps, CnlLogo, CnlStatusState, CnlUser } from "../types/landing"
import { Call } from "./Call"
import { Canvas } from "./Canvas"
import { Cta } from "./Cta"
import { ErrorBoundary } from "./ErrorBoundary"
import { Footer } from "./Footer"
import { Hero } from "./Hero"
import { Logos } from "./Logos"
import { Nav } from "./Nav"
import { Quotes } from "./Quotes"
import { SignInPage } from "./SignInPage"
import { Stats } from "./Stats"
import { isSubPageRoute, normalizeRoute, SubPageView } from "./SubPages"
import { TalkDialog } from "./TalkDialog"

if (typeof window !== "undefined") gsap.registerPlugin(ScrollTrigger)

const ROUTE_LABELS: Record<string, string> = {
  "/sign-in": "Sign in",
  "/privacy": "Privacy Notice",
  "/terms": "Terms of Service",
  "/security": "Security Overview",
  "/status": "System Status",
  "/docs": "Documentation",
  "/company": "About",
  "/integrations": "Integrations",
  "/careers": "Careers",
  "/press": "Press",
  "/changelog": "Changelog",
}

export type { CairnAgentsLandingProps }

export default function CairnAgentsLanding({
  brand = "Cairn",
  logo,
  nav = DEFAULT_NAV,
  login = { label: "Sign in", href: "/sign-in" },
  action = { label: "Talk to us" },
  announcement = { label: "We've rebranded: Hollowline is now Cairn", href: "/company" },
  title = "AI Agents for\nEnterprise Support",
  subtitle = "Handle millions of calls with the memory, empathy, and zero wait time your customers expect.",
  primaryAction = { label: "Talk to us" },
  scenarios = DEFAULT_SCENARIOS,
  liveCalls = 1284,
  logosLabel = "Sample deployment partners across high-volume support teams",
  logos = DEFAULT_LOGOS as CnlLogo[],
  canvas = DEFAULT_CANVAS,
  call = DEFAULT_CALL,
  stats = DEFAULT_STATS,
  quotes = DEFAULT_QUOTES,
  cta = DEFAULT_CTA,
  footer = DEFAULT_FOOTER,
  images,
  palette = "fog",
  scheme = "auto",
  height = "100svh",
  volumes = DEFAULT_VOLUMES,
  onTalk,
  onSubscribe,
  onNavigate,
  onEvent,
  className,
  style,
  initialPath = "/",
}: CairnAgentsLandingProps & { initialPath?: string }) {
  const pal = resolvePalette(palette)
  const img = { ...DEFAULT_IMAGES, ...(images || {}) }
  const reduced = useReduced()
  const rootRef = React.useRef<HTMLDivElement | null>(null)
  const [talk, setTalk] = React.useState(false)
  const [user, setUser] = React.useState<CnlUser | null>(null)
  const [isDark, setIsDark] = React.useState(false)
  const [route, setRoute] = React.useState<string>(() =>
    typeof window !== "undefined" ? normalizeRoute(window.location.pathname) : normalizeRoute(initialPath),
  )
  const [liveStatus, setLiveStatus] = React.useState<{ state: CnlStatusState; label: string }>(() => ({
    state: footer?.status?.state || "loading",
    label: footer?.status?.label || "System status",
  }))

  React.useEffect(() => {
    if (typeof window === "undefined") return
    const onPop = () => setRoute(normalizeRoute(window.location.pathname))
    window.addEventListener("popstate", onPop)
    return () => window.removeEventListener("popstate", onPop)
  }, [])

  React.useEffect(() => {
    let active = true
    fetchSession().then((nextUser) => {
      if (active) setUser(nextUser)
    })
    return () => {
      active = false
    }
  }, [])

  React.useEffect(() => {
    if (typeof document === "undefined") return
    setIsDark(document.documentElement.classList.contains("dark"))
    const pageLabel = ROUTE_LABELS[route]
    document.title = pageLabel ? `${pageLabel} — ${brand}` : `${brand} — AI Agents for Enterprise Support`
  }, [route, brand])

  const toggleDark = React.useCallback(() => {
    setIsDark((prev) => {
      const next = !prev
      if (typeof document !== "undefined") {
        document.documentElement.classList.toggle("dark", next)
      }
      try {
        window.localStorage.setItem("cairn.theme", next ? "dark" : "light")
      } catch {
        // Ignore storage errors.
      }
      return next
    })
  }, [])

  React.useEffect(() => {
    if (!footer?.status || footer.status.state !== "loading") return
    let active = true
    fetchHealth().then(({ status }) => {
      if (!active) return
      setLiveStatus({
        state: status,
        label: status === "operational" ? "All systems normal" : "API unreachable",
      })
    })
    return () => {
      active = false
    }
  }, [footer?.status?.state])

  const emit = React.useCallback(
    (name: Parameters<typeof trackEvent>[0], detail?: Record<string, string | number | boolean>) => {
      trackEvent(name, detail, onEvent)
    },
    [onEvent],
  )

  const navigateRoute = React.useCallback(
    (nextPath: string) => {
      const normalized = normalizeRoute(nextPath)
      if (typeof window !== "undefined" && normalizeRoute(window.location.pathname) !== normalized) {
        window.history.pushState(null, "", normalized + window.location.search)
      }
      setRoute(normalized)
      onNavigate?.(normalized)
      emit("route_navigate", { path: normalized })
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" })
      }
    },
    [emit, onNavigate, reduced],
  )

  const go = React.useCallback(
    (href: string | undefined, e?: React.MouseEvent) => {
      if (!href) return
      if (href.startsWith("/") && !href.startsWith("/#")) {
        if (e) e.preventDefault()
        if (href === "/") {
          navigateRoute("/")
          return
        }
        if (isSubPageRoute(href)) {
          navigateRoute(href)
          return
        }
        navigateRoute("/")
        return
      }
      if (href.charAt(0) === "#" || href.startsWith("/#")) {
        const target = href.startsWith("/#") ? href.slice(2) : href.slice(1)
        if (e) e.preventDefault()
        if (route !== "/" && isSubPageRoute(route)) {
          navigateRoute("/")
          requestAnimationFrame(() => {
            const el = rootRef.current?.querySelector<HTMLElement>('[data-sec="' + target + '"]')
            el?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" })
          })
          return
        }
        const el = rootRef.current?.querySelector<HTMLElement>('[data-sec="' + target + '"]')
        el?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" })
      }
    },
    [navigateRoute, reduced, route],
  )

  const showingSubPage = isSubPageRoute(route)

  useIso(() => {
    if (showingSubPage) return
    const r = rootRef.current
    if (!r) return
    const absTop = (el: HTMLElement) => {
      let y = 0
      let n: HTMLElement | null = el
      while (n) {
        y += n.offsetTop
        n = n.offsetParent as HTMLElement | null
      }
      return y
    }
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia()
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const q = gsap.utils.selector(r)
        const intro = gsap.timeline({ defaults: { ease: "expo.out" } })
        intro
          .from(q(".cnl-nav"), { y: -24, autoAlpha: 0, duration: 1, clearProps: "transform,opacity,visibility" })
          .from(q("[data-line]"), { yPercent: 115, rotate: 2.5, duration: 1.3, stagger: 0.1 }, 0.1)
          .from(q(".cnl-hero-copy [data-intro]"), { y: 18, autoAlpha: 0, duration: 1.1, stagger: 0.08 }, 0.3)
          .from(q("[data-hero-stage]"), { y: 110, autoAlpha: 0, scale: 0.94, duration: 1.6 }, 0.35)

        const hv = r.querySelector(".cnl-hero-vista") as HTMLElement | null
        if (hv) {
          const st = { start: 0, end: () => Math.max(220, absTop(hv) - window.innerHeight * 0.08), scrub: 0.6 }
          gsap.to(hv, { "--cnl-in": "0px", "--cnl-r": "0px", ease: "none", scrollTrigger: st })
          gsap.fromTo(hv.querySelector("[data-vista-media]"), { scale: 1.16 }, { scale: 1, ease: "none", scrollTrigger: st })
          gsap.to(hv.querySelector("[data-chat]"), {
            y: -50,
            ease: "none",
            scrollTrigger: { trigger: hv, start: "top 40%", end: "bottom top", scrub: true },
          })
          const drift = hv.querySelector("[data-vista-drift]")
          const xTo = gsap.quickTo(drift, "x", { duration: 1.2, ease: "power3.out" })
          const yTo = gsap.quickTo(drift, "y", { duration: 1.2, ease: "power3.out" })
          const bubbles = Array.from(hv.querySelectorAll("[data-depth]")) as HTMLElement[]
          const move = (e: PointerEvent) => {
            if (e.pointerType !== "mouse") return
            const b = hv.getBoundingClientRect()
            const nx = (e.clientX - b.left) / b.width - 0.5
            const ny = (e.clientY - b.top) / b.height - 0.5
            xTo(nx * -26)
            yTo(ny * -16)
            bubbles.forEach((el) => {
              const d = Number(el.dataset.depth || 1)
              gsap.to(el, { xPercent: nx * d * 3, yPercent: ny * d * 4, duration: 1, ease: "power3.out", overwrite: "auto" })
            })
          }
          hv.addEventListener("pointermove", move)
          return () => hv.removeEventListener("pointermove", move)
        }
      })
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        ;(Array.from(r.querySelectorAll(".cnl-vista")) as HTMLElement[])
          .filter((v) => !v.classList.contains("cnl-hero-vista"))
          .forEach((v) => {
            const pc = v.closest(".cnl-canvas-pin") as HTMLElement | null
            const big = v.classList.contains("cnl-cta-vista")
            gsap.fromTo(
              v,
              { clipPath: big ? "inset(12% 9% 12% 9% round 40px)" : "inset(7% 5% 7% 5% round 28px)" },
              {
                clipPath: "inset(0% 0% 0% 0% round 14px)",
                ease: "none",
                scrollTrigger: {
                  trigger: v,
                  start: "top 96%",
                  end: big ? "top 25%" : "top 45%",
                  scrub: 0.5,
                  pinnedContainer: pc || undefined,
                },
              },
            )
            gsap.fromTo(
              v.querySelector("[data-vista-media]"),
              { yPercent: -6 },
              {
                yPercent: 6,
                ease: "none",
                scrollTrigger: { trigger: v, start: "top bottom", end: "bottom top", scrub: true, pinnedContainer: pc || undefined },
              },
            )
          })

        ;(Array.from(r.querySelectorAll("[data-scrub]")) as HTMLElement[]).forEach((h) => {
          gsap.fromTo(
            h.querySelectorAll("[data-word]"),
            { opacity: 0.13 },
            { opacity: 1, stagger: 0.12, ease: "none", scrollTrigger: { trigger: h, start: "top 85%", end: "top 40%", scrub: true } },
          )
        })

        const items = Array.from(r.querySelectorAll("[data-reveal]")) as HTMLElement[]
        gsap.set(items, { autoAlpha: 0, y: 28 })
        ScrollTrigger.batch(items, {
          start: "top 90%",
          once: true,
          onEnter: (b) => gsap.to(b, { autoAlpha: 1, y: 0, duration: 1.1, ease: "expo.out", stagger: 0.08, overwrite: true }),
        })

        const fw = r.querySelector("[data-foot-word]")
        if (fw)
          gsap.fromTo(
            fw,
            { yPercent: 70 },
            { yPercent: 0, ease: "none", scrollTrigger: { trigger: fw.parentElement, start: "top bottom", end: "bottom bottom", scrub: true } },
          )
      })
    }, r)
    const raf = requestAnimationFrame(() => ScrollTrigger.refresh())
    const onLoad = () => ScrollTrigger.refresh()
    window.addEventListener("load", onLoad)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener("load", onLoad)
      ctx.revert()
    }
  }, [showingSubPage])

  const openTalk = React.useCallback(
    (source: string) => {
      setTalk(true)
      emit("talk_dialog_open", { source })
    },
    [emit],
  )

  const resolvedFooter = footer
    ? {
        ...footer,
        status: footer.status
          ? footer.status.state === "loading"
            ? { ...footer.status, ...liveStatus }
            : footer.status
          : null,
      }
    : null

  const vars = {
    "--cnl-day": pal.bg,
    "--cnl-night-bg": pal.night,
    "--cnl-accent": pal.accent,
    "--cnl-agent": pal.agent,
    ...(style || {}),
  } as React.CSSProperties

  return (
    <div ref={rootRef} className={"cnl-root" + (className ? " " + className : "")} data-scheme={scheme} style={vars}>
      <a className="cnl-skip" href="#main-content">
        Skip to content
      </a>
      <Nav
        brand={brand}
        logo={logo}
        nav={nav}
        login={login}
        userName={user ? user.name.split(" ")[0] : null}
        isDark={scheme === "auto" ? isDark : scheme === "dark"}
        onToggleDark={scheme === "auto" ? toggleDark : undefined}
        action={action}
        onAction={() => openTalk("nav")}
        onNav={go}
        reduced={reduced}
      />
      {route === "/sign-in" ? (
        <SignInPage
          brand={brand}
          logo={logo}
          image={img.hero}
          tones={pal.ridges}
          user={user}
          reduced={reduced}
          onUserChange={(nextUser) => setUser(nextUser)}
          onBack={() => navigateRoute("/")}
          onTalk={() => openTalk("sign_in")}
          onEvent={(name, detail) => emit(name, detail)}
        />
      ) : showingSubPage ? (
        <SubPageView
          route={route as Parameters<typeof SubPageView>[0]["route"]}
          brand={brand}
          statusState={liveStatus.state}
          statusLabel={liveStatus.label}
          onBack={() => navigateRoute("/")}
          onTalk={() => openTalk("subpage")}
        />
      ) : (
        <main id="main-content" tabIndex={-1}>
          <ErrorBoundary fallbackTitle="Hero preview unavailable">
            <Hero
              announcement={announcement}
              title={title}
              subtitle={subtitle}
              primary={primaryAction}
              onPrimary={() => openTalk("hero")}
              image={img.hero}
              tones={pal.ridges}
              height={height}
              scenarios={scenarios.length ? scenarios : DEFAULT_SCENARIOS}
              brand={brand}
              reduced={reduced}
              liveCalls={liveCalls}
              onNav={go}
              onScenarioSelect={(label) => emit("hero_scenario_select", { label })}
            />
          </ErrorBoundary>
          {logos && logos.length ? <Logos logos={logos} label={logosLabel} /> : null}
          {canvas && canvas.steps.length ? (
            <ErrorBoundary fallbackTitle="Agent Canvas unavailable">
              <Canvas
                data={canvas}
                image={img.canvas}
                tones={pal.ridges}
                reduced={reduced}
                onStepSelect={(index, stepTitle) => emit("canvas_step_select", { index, stepTitle })}
                onSimRun={(runs) => emit("canvas_sim_run", { runs })}
                onGoLive={(channelCount) => emit("canvas_go_live", { channelCount })}
              />
            </ErrorBoundary>
          ) : null}
          {call ? (
            <ErrorBoundary fallbackTitle="Call playback unavailable">
              <Call
                kicker={call.kicker}
                title={call.title}
                text={call.text}
                data={call.data}
                image={img.call}
                tones={pal.ridges}
                reduced={reduced}
                brand={brand}
                onToggle={(playing) => emit("call_toggle", { playing })}
              />
            </ErrorBoundary>
          ) : null}
          {stats && stats.items.length ? (
            <Stats kicker={stats.kicker} title={stats.title} items={stats.items} reduced={reduced} />
          ) : null}
          {quotes && quotes.items.length ? <Quotes kicker={quotes.kicker} items={quotes.items} /> : null}
          {cta ? (
            <Cta
              data={cta}
              image={img.cta}
              tones={pal.ridges}
              onSubscribe={onSubscribe}
              onTalk={() => openTalk("cta")}
              onEvent={(ok, reason) =>
                emit(ok ? "cta_subscribe_submit" : "cta_subscribe_error", reason ? { reason } : undefined)
              }
              reduced={reduced}
            />
          ) : null}
        </main>
      )}
      {resolvedFooter ? <Footer brand={brand} logo={logo} data={resolvedFooter} onNav={go} /> : null}
      {talk ? (
        <TalkDialog
          brand={brand}
          volumes={volumes}
          onClose={() => setTalk(false)}
          onTalk={onTalk}
          onEvent={(ok, reason) =>
            emit(ok ? "talk_dialog_submit" : "talk_dialog_error", reason ? { reason } : undefined)
          }
        />
      ) : null}
    </div>
  )
}
