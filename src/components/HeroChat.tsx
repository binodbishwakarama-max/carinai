import * as React from "react"
import { gsap } from "gsap"
import { useIso, useVisible } from "../lib/hooks"
import type { CnlScenario } from "../types/landing"
import { Mark, Words } from "./Primitives"

export function HeroChat({
  scenarios,
  brand,
  reduced,
  liveCalls,
  onNav,
  onScenarioSelect,
}: {
  scenarios: CnlScenario[]
  brand: string
  reduced: boolean
  liveCalls: number | null
  onNav: (href: string | undefined, e?: React.MouseEvent) => void
  onScenarioSelect?: (label: string) => void
}) {
  const [i, setI] = React.useState(0)
  const [hover, setHover] = React.useState(false)
  const [live, setLive] = React.useState(liveCalls || 0)
  const wrap = React.useRef<HTMLDivElement | null>(null)
  const alert = React.useRef<HTMLDivElement | null>(null)
  const agent = React.useRef<HTMLDivElement | null>(null)
  const typing = React.useRef<HTMLDivElement | null>(null)
  const body = React.useRef<HTMLDivElement | null>(null)
  const voice = React.useRef<HTMLDivElement | null>(null)
  const tl = React.useRef<gsap.core.Timeline | null>(null)
  const visible = useVisible(wrap, 0.15)
  const n = scenarios.length
  const s = scenarios[i % n]

  useIso(() => {
    const a = agent.current
    const c = alert.current
    const v = voice.current
    const t = typing.current
    const b = body.current
    const w = wrap.current
    if (!a || !c || !v || !t || !b || !w) return
    const ctx = gsap.context(() => {
      if (reduced) {
        w.style.setProperty("--cnl-cp", "1")
        return
      }
      const aw = a.offsetWidth
      const ah = a.offsetHeight
      const vw = v.offsetWidth
      const vh = v.offsetHeight
      const x = gsap.timeline({
        onUpdate: () => w.style.setProperty("--cnl-cp", String(x.progress())),
        onComplete: () => setI((k) => (k + 1) % n),
      })
      x.set([c, a, v, b], { autoAlpha: 0 })
      x.set(t, { autoAlpha: 1 })
      x.fromTo(
        c,
        { y: 26, scale: 0.92, filter: "blur(10px)" },
        { autoAlpha: 1, y: 0, scale: 1, filter: "blur(0px)", duration: 0.85, ease: "expo.out" },
        0.25,
      )
      x.fromTo(
        a,
        { width: 64, height: 40, y: 18, scale: 0.86 },
        { autoAlpha: 1, y: 0, scale: 1, duration: 0.6, ease: "back.out(1.7)" },
        1.2,
      )
      x.to(t, { autoAlpha: 0, duration: 0.2 }, 2.6)
      x.to(a, { width: aw, height: ah, duration: 0.85, ease: "expo.inOut" }, 2.55)
      x.set(b, { autoAlpha: 1 }, 2.95)
      x.fromTo(
        b.querySelectorAll("[data-w],[data-link]"),
        { autoAlpha: 0, y: 6 },
        { autoAlpha: 1, y: 0, duration: 0.4, stagger: 0.024, ease: "power2.out" },
        2.95,
      )
      x.fromTo(v, { width: vh, y: 16, scale: 0.9 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.5, ease: "back.out(1.6)" }, 4.35)
      x.to(v, { width: vw, duration: 0.8, ease: "expo.inOut" }, 4.7)
      x.fromTo(v.querySelectorAll("[data-w]"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.18, stagger: 0.07 }, 5.05)
      x.add(() => {
        gsap.set([a, v], { clearProps: "width,height" })
      }, 5.6)
      x.to({}, { duration: 3.6 })
      x.to([c, a, v], { autoAlpha: 0, y: -18, filter: "blur(8px)", duration: 0.5, stagger: 0.07, ease: "power2.in" })
      tl.current = x
    }, w)
    return () => {
      ctx.revert()
      tl.current = null
    }
  }, [i, reduced, n, s.alert, s.reply, s.voice])

  React.useEffect(() => {
    const x = tl.current
    if (!x) return
    if (hover || !visible) x.pause()
    else x.resume()
  }, [hover, visible, i, reduced])

  React.useEffect(() => {
    if (liveCalls == null || reduced || !visible) return
    const id = window.setInterval(() => setLive((v) => Math.max(0, v + Math.round(Math.random() * 15 - 4))), 1400)
    return () => window.clearInterval(id)
  }, [liveCalls, reduced, visible])

  return (
    <div
      className="cnl-chat"
      ref={wrap}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
      onFocus={() => setHover(true)}
      onBlur={() => setHover(false)}
      data-chat=""
    >
      {liveCalls != null ? (
        <p className="cnl-live" aria-label={live.toLocaleString("en-US") + " calls live now"}>
          <b>{live.toLocaleString("en-US")}</b> calls live
        </p>
      ) : null}
      <div className="cnl-b cnl-b-alert" ref={alert} data-depth="1.4">
        <span className="cnl-b-dot" aria-hidden="true" />
        <p>{s.alert}</p>
      </div>
      <div className="cnl-b cnl-b-agent" ref={agent} data-depth="0.8">
        <div className="cnl-typing" ref={typing} aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
        <div className="cnl-b-in" ref={body}>
          <span className="cnl-b-dot" aria-hidden="true" />
          <div>
            <p className="cnl-b-text">
              <Words text={s.reply} />
            </p>
            {s.replyLink ? (
              <a
                className="cnl-b-link"
                data-link=""
                href={s.replyLink.href || "/#product"}
                onClick={(e) => onNav(s.replyLink ? s.replyLink.href : undefined, e)}
              >
                {s.replyLink.label}
              </a>
            ) : null}
          </div>
        </div>
      </div>
      <div className="cnl-voice" ref={voice} data-depth="0.4">
        <span className="cnl-eq" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
        <span>
          <Words text={s.voice} />
        </span>
      </div>
      <p className="cnl-powered">
        Powered by <Mark size={14} />
        <b>{brand}</b>
      </p>
      {n > 1 ? (
        <div className="cnl-scenes" role="group" aria-label="Scenarios">
          {scenarios.map((sc, k) => (
            <button
              key={sc.label + k}
              type="button"
              className="cnl-scene"
              aria-pressed={k === i}
              onClick={() => {
                setI(k)
                onScenarioSelect?.(sc.label)
              }}
            >
              {sc.label}
              <i aria-hidden="true" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
