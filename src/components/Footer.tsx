import * as React from "react"
import type { CnlFooterData } from "../types/landing"
import { Mark } from "./Primitives"

const DEFAULT_LEGAL_LINKS = [
  { label: "Privacy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
  { label: "Security", href: "/security" },
]

export function Footer({
  brand,
  logo,
  data,
  onNav,
}: {
  brand: string
  logo?: React.ReactNode
  data: CnlFooterData
  onNav: (href: string | undefined, e?: React.MouseEvent) => void
}) {
  const legal = data.legalLinks ?? DEFAULT_LEGAL_LINKS
  const status = data.status
  return (
    <footer className="cnl-foot" data-sec="company">
      <div className="cnl-foot-top">
        <div className="cnl-foot-brand">
          <span className="cnl-brand">
            {logo || <Mark />}
            <span>{brand}</span>
          </span>
          {data.tagline ? <p>{data.tagline}</p> : null}
          {status ? (
            status.href ? (
              <a
                className="cnl-status"
                data-state={status.state || "operational"}
                href={status.href}
                onClick={(e) => onNav(status.href, e)}
              >
                {status.label}
              </a>
            ) : (
              <span className="cnl-status" data-state={status.state || "operational"}>
                {status.label}
              </span>
            )
          ) : null}
        </div>
        {(data.columns || []).map((c) => (
          <div key={c.title} className="cnl-foot-col">
            <h4>{c.title}</h4>
            <ul>
              {c.links.map((l) => (
                <li key={l.label}>
                  <a href={l.href || "/"} onClick={(e) => onNav(l.href, e)}>
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="cnl-foot-word" aria-hidden="true">
        <span data-foot-word="">{brand}</span>
      </div>
      <div className="cnl-foot-bottom">
        <span>
          © {new Date().getFullYear()} {brand} Inc.
          {data.note ? " · " + data.note : ""}
        </span>
        {legal.length ? (
          <nav aria-label="Legal">
            {legal.map((l) => (
              <a key={l.label} href={l.href || "/"} onClick={(e) => onNav(l.href, e)}>
                {l.label}
              </a>
            ))}
          </nav>
        ) : null}
      </div>
    </footer>
  )
}
