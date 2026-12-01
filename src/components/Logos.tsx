import type { CnlLogo } from "../types/landing"
import { Wordmark } from "./Primitives"

export function Logos({ logos, label }: { logos: CnlLogo[]; label: string }) {
  return (
    <section className="cnl-logos" data-sec="customers" aria-label="Customers">
      {label ? (
        <p className="cnl-logos-label" data-reveal="">
          {label}
        </p>
      ) : null}
      <div className="cnl-marquee" data-reveal="">
        <ul className="cnl-track">
          {logos.concat(logos).map((l, k) => (
            <li key={k} className="cnl-logo" aria-hidden={k >= logos.length ? true : undefined} title={l.name}>
              <Wordmark logo={l} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
