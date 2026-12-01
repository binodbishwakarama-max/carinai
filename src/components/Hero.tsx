import * as React from "react"
import { splitTitle } from "../lib/simulation"
import type { CnlImageSource, CnlLink, CnlScenario } from "../types/landing"
import { HeroChat } from "./HeroChat"
import { Icon, Pill, Vista } from "./Primitives"

export function Hero({
  announcement,
  title,
  subtitle,
  primary,
  onPrimary,
  image,
  tones,
  height,
  scenarios,
  brand,
  reduced,
  liveCalls,
  onNav,
  onScenarioSelect,
}: {
  announcement: CnlLink | null
  title: string
  subtitle: string
  primary: CnlLink
  onPrimary: () => void
  image?: CnlImageSource
  tones: string[]
  height: string
  scenarios: CnlScenario[]
  brand: string
  reduced: boolean
  liveCalls: number | null
  onNav: (href: string | undefined, e?: React.MouseEvent) => void
  onScenarioSelect?: (label: string) => void
}) {
  const lines = splitTitle(title)
  return (
    <section className="cnl-hero" data-sec="top">
      <div className="cnl-hero-copy">
        {announcement ? (
          <a
            className="cnl-badge"
            data-intro=""
            href={announcement.href || "/company"}
            onClick={(e) => onNav(announcement.href, e)}
          >
            <span className="cnl-badge-dot" aria-hidden="true" />
            <span>{announcement.label}</span>
            <Icon name="chev" size={12} stroke={2} />
          </a>
        ) : null}
        <h1 className="cnl-title" aria-label={lines.join(" ")}>
          {lines.map((l, k) => (
            <span key={k} className="cnl-line" aria-hidden="true">
              <span className="cnl-line-in" data-line="">
                {l}
              </span>
            </span>
          ))}
        </h1>
        <p className="cnl-sub" data-intro="">
          {subtitle}
        </p>
        <div className="cnl-hero-cta" data-intro="">
          <Pill
            label={primary.label}
            href={primary.href}
            reduced={reduced}
            onClick={(e) => {
              if (!primary.href) {
                e.preventDefault()
                onPrimary()
              } else onNav(primary.href, e)
            }}
          />
        </div>
      </div>
      <div className="cnl-hero-stage" data-hero-stage="">
        <Vista
          className="cnl-hero-vista"
          src={image}
          tones={tones}
          eager
          style={{ height: "clamp(460px, calc(" + height + " * 0.66), 860px)" }}
        >
          <HeroChat
            scenarios={scenarios}
            brand={brand}
            reduced={reduced}
            liveCalls={liveCalls}
            onNav={onNav}
            onScenarioSelect={onScenarioSelect}
          />
        </Vista>
      </div>
    </section>
  )
}
