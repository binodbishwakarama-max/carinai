import * as React from "react"
import { useFocusTrap, useScrollLock } from "../lib/hooks"
import type { CnlLink } from "../types/landing"
import { Icon, Mark, Pill } from "./Primitives"

export function Nav({
  brand,
  logo,
  nav,
  login,
  userName,
  isDark,
  onToggleDark,
  action,
  onAction,
  onNav,
  reduced,
}: {
  brand: string
  logo?: React.ReactNode
  nav: CnlLink[]
  login: CnlLink | null
  userName?: string | null
  isDark?: boolean
  onToggleDark?: () => void
  action: CnlLink
  onAction: () => void
  onNav: (href: string | undefined, e?: React.MouseEvent) => void
  reduced: boolean
}) {
  const [scrolled, setScrolled] = React.useState(false)
  const [hidden, setHidden] = React.useState(false)
  const [open, setOpen] = React.useState(false)
  const links = React.useRef<HTMLDivElement | null>(null)
  const sheetRef = React.useRef<HTMLDivElement | null>(null)

  React.useEffect(() => {
    let last = window.scrollY
    const on = () => {
      const y = window.scrollY
      setScrolled(y > 8)
      if (y > 640 && y - last > 6) setHidden(true)
      else if (last - y > 6 || y < 640) setHidden(false)
      last = y
    }
    on()
    window.addEventListener("scroll", on, { passive: true })
    return () => window.removeEventListener("scroll", on)
  }, [])

  useScrollLock(open)
  useFocusTrap(open, sheetRef, () => setOpen(false))

  const hover = (e: React.PointerEvent | React.FocusEvent) => {
    const box = links.current
    const el = e.currentTarget as HTMLElement
    if (!box) return
    box.style.setProperty("--cnl-lx", el.offsetLeft + "px")
    box.style.setProperty("--cnl-lw", el.offsetWidth + "px")
    box.style.setProperty("--cnl-lo", "1")
  }
  const out = () => links.current && links.current.style.setProperty("--cnl-lo", "0")
  const act = (e: React.MouseEvent) => {
    if (!action.href) {
      e.preventDefault()
      onAction()
    } else onNav(action.href, e)
  }

  return (
    <header className={"cnl-nav" + (scrolled ? " is-scrolled" : "") + (hidden && !open ? " is-hidden" : "")}>
      <a className="cnl-brand" href="/#top" onClick={(e) => onNav("#top", e)} aria-label={brand + ", home"}>
        {logo || <Mark />}
        <span>{brand}</span>
      </a>
      <nav className="cnl-links" ref={links} aria-label="Main" onPointerLeave={out}>
        {nav.map((l) => (
          <a
            key={l.label}
            className="cnl-link"
            href={l.href || "/"}
            onPointerEnter={hover}
            onFocus={hover}
            onBlur={out}
            onClick={(e) => onNav(l.href, e)}
          >
            {l.label}
          </a>
        ))}
      </nav>
      <div className="cnl-nav-end">
        {onToggleDark ? (
          <button
            type="button"
            className="cnl-theme-btn"
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            aria-pressed={Boolean(isDark)}
            onClick={onToggleDark}
          >
            <Icon name={isDark ? "sun" : "moon"} size={15} />
          </button>
        ) : null}
        {login ? (
          <a
            className="cnl-signin cnl-signin-pill"
            href={login.href || "/sign-in"}
            onClick={(e) => onNav(login.href || "/sign-in", e)}
          >
            {userName ? (
              <>
                <span className="cnl-signin-dot" aria-hidden="true" />
                {userName}
              </>
            ) : (
              login.label
            )}
          </a>
        ) : null}
        <Pill label={action.label} href={action.href} onClick={act} reduced={reduced} />
        <button
          className="cnl-burger"
          type="button"
          aria-label="Open menu"
          aria-expanded={open}
          onClick={() => setOpen(true)}
        >
          <Icon name="menu" size={18} />
        </button>
      </div>
      {open ? (
        <div ref={sheetRef} className="cnl-sheet" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="cnl-sheet-top">
            <span className="cnl-brand">
              {logo || <Mark />}
              <span>{brand}</span>
            </span>
            <button className="cnl-burger" type="button" aria-label="Close menu" onClick={() => setOpen(false)}>
              <Icon name="x" size={18} />
            </button>
          </div>
          <div className="cnl-sheet-links">
            {nav.map((l, k) => (
              <a
                key={l.label}
                href={l.href || "/"}
                style={{ animationDelay: 60 + k * 50 + "ms" }}
                onClick={(e) => {
                  setOpen(false)
                  onNav(l.href, e)
                }}
              >
                {l.label}
              </a>
            ))}
          </div>
          <div className="cnl-sheet-end">
            <Pill
              label={action.label}
              href={action.href}
              size="lg"
              reduced={reduced}
              onClick={(e) => {
                setOpen(false)
                act(e)
              }}
            />
            {login ? (
              <a
                className="cnl-signin cnl-signin-pill"
                style={{ display: "inline-flex" }}
                href={login.href || "/sign-in"}
                onClick={(e) => {
                  setOpen(false)
                  onNav(login.href || "/sign-in", e)
                }}
              >
                {userName ? (
                  <>
                    <span className="cnl-signin-dot" aria-hidden="true" />
                    {userName}
                  </>
                ) : (
                  login.label
                )}
              </a>
            ) : null}
          </div>
        </div>
      ) : null}
    </header>
  )
}
