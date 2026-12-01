import * as React from "react"
import { splitWords } from "../lib/simulation"
import type { CnlQuote } from "../types/landing"
import { Avatar } from "./Primitives"

export function Quotes({ kicker, items }: { kicker?: string; items: CnlQuote[] }) {
  const [i, setI] = React.useState(0)
  const q = items[i] || items[0]
  if (!q) return null
  return (
    <section className="cnl-quotes" aria-label="Testimonials">
      <figure>
        {kicker ? (
          <p className="cnl-kicker" data-reveal="">
            {kicker}
          </p>
        ) : null}
        <blockquote className="cnl-quote" key={i} data-reveal="">
          {splitWords(q.quote).map((w, k) => (
            <React.Fragment key={k}>
              <span style={{ animationDelay: k * 22 + "ms" }}>{w}</span>{" "}
            </React.Fragment>
          ))}
        </blockquote>
        <figcaption className="cnl-cite" key={"c" + i}>
          <b>{q.name}</b> · {q.role}, {q.company}
        </figcaption>
      </figure>
      <div className="cnl-people" data-reveal="">
        {items.map((p, k) => (
          <button
            key={p.name}
            type="button"
            className="cnl-person"
            aria-current={k === i}
            onClick={() => setI(k)}
          >
            <Avatar name={p.name} src={p.avatar} />
            <span>
              <b>{p.name}</b>
              <span>{p.company}</span>
            </span>
            <i aria-hidden="true" onAnimationEnd={() => setI((x) => (x + 1) % items.length)} />
          </button>
        ))}
      </div>
    </section>
  )
}
