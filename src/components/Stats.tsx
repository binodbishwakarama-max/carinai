import * as React from "react"
import { gsap } from "gsap"
import { useIso } from "../lib/hooks"
import { formatClock, formatStat } from "../lib/simulation"
import type { CnlStat } from "../types/landing"

export function Stats({
  kicker,
  title,
  items,
  reduced,
}: {
  kicker?: string
  title?: string
  items: CnlStat[]
  reduced: boolean
}) {
  const box = React.useRef<HTMLDivElement | null>(null)
  const fmt = (s: CnlStat, v: number) =>
    s.clock ? formatClock(v) : (s.prefix || "") + formatStat(v, s.decimals || 0) + (s.suffix || "")

  useIso(() => {
    const b = box.current
    if (!b || reduced) return
    const nums = Array.from(b.querySelectorAll("[data-num]")) as HTMLElement[]
    const ctx = gsap.context(() => {
      nums.forEach((el, k) => {
        const s = items[k]
        if (!s) return
        const o = { v: s.from != null ? s.from : 0 }
        el.textContent = fmt(s, o.v)
        gsap.to(o, {
          v: s.value,
          duration: s.clock ? 2.6 : 2.2,
          ease: s.clock ? "power2.inOut" : "power3.out",
          delay: k * 0.12,
          onUpdate: () => {
            el.textContent = fmt(s, o.v)
          },
          scrollTrigger: { trigger: b, start: "top 80%", once: true },
        })
      })
    }, b)
    return () => ctx.revert()
  }, [JSON.stringify(items), reduced])

  return (
    <section className="cnl-stats" aria-label={kicker || "Numbers"}>
      <div className="cnl-stats-head">
        <div>
          {kicker ? (
            <p className="cnl-kicker" data-reveal="">
              {kicker}
            </p>
          ) : null}
          {title ? (
            <h2 className="cnl-h2" data-reveal="">
              {title}
            </h2>
          ) : null}
        </div>
      </div>
      <div className="cnl-stat-grid" ref={box}>
        {items.map((s, k) => (
          <div key={k} className="cnl-stat" data-reveal="">
            <small>{s.note || ""}</small>
            <b data-num="">{fmt(s, s.value)}</b>
            <span>{s.label}</span>
          </div>
        ))}
      </div>
    </section>
  )
}
