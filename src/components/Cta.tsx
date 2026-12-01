import * as React from "react"
import { isEmail, splitTitle } from "../lib/simulation"
import type { CairnAgentsLandingProps, CnlImageSource, CnlSubscribeRequest } from "../types/landing"
import { Icon, Pill, Vista } from "./Primitives"

export function Cta({
  data,
  image,
  tones,
  onSubscribe,
  onTalk,
  onEvent,
  reduced,
}: {
  data: NonNullable<CairnAgentsLandingProps["cta"]>
  image?: CnlImageSource
  tones: string[]
  onSubscribe?: (email: string, meta?: CnlSubscribeRequest) => unknown
  onTalk: () => void
  onEvent?: (ok: boolean, reason?: string) => void
  reduced: boolean
}) {
  const [email, setEmail] = React.useState("")
  const [website, setWebsite] = React.useState("")
  const [state, setState] = React.useState<"idle" | "error" | "busy" | "sent" | "failed">("idle")
  const [errorDetail, setErrorDetail] = React.useState("")

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isEmail(email)) {
      setState("error")
      setErrorDetail("That doesn't look like a work email.")
      onEvent?.(false, "invalid_email")
      return
    }
    if (!onSubscribe) {
      setState("failed")
      setErrorDetail("Lead capture is not configured yet. Please use Book a call.")
      onEvent?.(false, "missing_handler")
      return
    }
    setState("busy")
    setErrorDetail("")
    try {
      const clean = email.trim()
      await onSubscribe(clean, { email: clean, website })
      setState("sent")
      onEvent?.(true)
    } catch (err) {
      const msg = err instanceof Error && err.message ? err.message : "Something went wrong. Try again in a moment."
      setState("failed")
      setErrorDetail(msg)
      onEvent?.(false, "request_failed")
    }
  }

  const lines = splitTitle(data.title)
  return (
    <section className="cnl-cta" data-sec="talk">
      <Vista className="cnl-cta-vista" src={image} tones={tones}>
        <div className="cnl-cta-in">
          {data.kicker ? (
            <p className="cnl-kicker" data-reveal="">
              {data.kicker}
            </p>
          ) : null}
          <h2 className="cnl-h2" data-reveal="">
            {lines.map((l, k) => (
              <span key={k}>{l}</span>
            ))}
          </h2>
          {data.text ? (
            <p className="cnl-sec-text" data-reveal="">
              {data.text}
            </p>
          ) : null}
          {state === "sent" ? (
            <div className="cnl-sent" role="status">
              <Icon name="check" size={16} stroke={2.2} />
              We've logged {email.trim()} and will follow up within one business day.
            </div>
          ) : (
            <>
              <form
                className={"cnl-form" + (state === "error" || state === "failed" ? " is-error" : "")}
                onSubmit={submit}
                noValidate
                data-reveal=""
              >
                <label className="cnl-sr" htmlFor="cnl-cta-email">
                  Work email
                </label>
                <input
                  id="cnl-cta-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@company.com"
                  value={email}
                  aria-invalid={state === "error" || state === "failed"}
                  aria-describedby="cnl-cta-msg"
                  onChange={(e) => {
                    setEmail(e.target.value)
                    if (state === "error" || state === "failed") {
                      setState("idle")
                      setErrorDetail("")
                    }
                  }}
                />
                <input
                  type="text"
                  name="website"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  className="cnl-honeypot"
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                />
                <Pill
                  label={state === "busy" ? "Sending…" : data.action || "Talk to us"}
                  type="submit"
                  tone="light"
                  disabled={state === "busy"}
                  reduced={reduced}
                />
              </form>
              <p className="cnl-form-msg" id="cnl-cta-msg" aria-live="polite">
                {state === "error" || state === "failed" ? (
                  errorDetail
                ) : (
                  <>
                    Rather pick a time?{" "}
                    <button style={{ textDecoration: "underline", textUnderlineOffset: 3 }} onClick={onTalk} type="button">
                      Book a call
                    </button>
                  </>
                )}
              </p>
            </>
          )}
          {data.assurances && data.assurances.length ? (
            <ul className="cnl-assure">
              {data.assurances.map((a) => (
                <li key={a}>
                  <Icon name="shield" size={12} />
                  {a}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </Vista>
    </section>
  )
}
