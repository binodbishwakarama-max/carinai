import * as React from "react"
import { useFocusTrap, useScrollLock } from "../lib/hooks"
import { isEmail } from "../lib/simulation"
import type { CnlTalkRequest } from "../types/landing"
import { Icon, Pill } from "./Primitives"

export function TalkDialog({
  brand,
  volumes,
  onClose,
  onTalk,
  onEvent,
}: {
  brand: string
  volumes: string[]
  onClose: () => void
  onTalk?: (d: CnlTalkRequest) => unknown
  onEvent?: (ok: boolean, reason?: string) => void
}) {
  const [f, setF] = React.useState({
    name: "",
    email: "",
    company: "",
    volume: volumes[1] || volumes[0] || "",
    message: "",
    website: "",
  })
  const [tried, setTried] = React.useState(false)
  const [state, setState] = React.useState<"idle" | "busy" | "sent" | "failed">("idle")
  const [errorMsg, setErrorMsg] = React.useState("")
  const box = React.useRef<HTMLDivElement | null>(null)

  useScrollLock(true)
  useFocusTrap(true, box, onClose)

  const bad = {
    name: !f.name.trim(),
    email: !isEmail(f.email),
    company: !f.company.trim(),
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setTried(true)
    if (bad.name || bad.email || bad.company) {
      onEvent?.(false, "validation")
      return
    }
    if (!onTalk) {
      setState("failed")
      setErrorMsg("Lead submission handler is not configured.")
      onEvent?.(false, "missing_handler")
      return
    }
    setState("busy")
    setErrorMsg("")
    try {
      await onTalk({
        ...f,
        name: f.name.trim(),
        company: f.company.trim(),
        email: f.email.trim(),
        message: f.message.trim(),
      })
      setState("sent")
      onEvent?.(true)
    } catch (err) {
      setState("failed")
      setErrorMsg(err instanceof Error && err.message ? err.message : "That didn't send. Try again.")
      onEvent?.(false, "request_failed")
    }
  }

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setF((x) => ({ ...x, [k]: e.target.value }))
    if (state === "failed") {
      setState("idle")
      setErrorMsg("")
    }
  }

  return (
    <div className="cnl-dialog" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="cnl-dialog-box" ref={box} role="dialog" aria-modal="true" aria-labelledby="cnl-dlg-t">
        <button type="button" className="cnl-dialog-close" aria-label="Close" onClick={onClose}>
          <Icon name="x" size={16} />
        </button>
        {state === "sent" ? (
          <div className="cnl-done" role="status">
            <i>
              <Icon name="check" size={22} stroke={2.4} />
            </i>
            <h2 id="cnl-dlg-t">Talk soon, {f.name.trim().split(" ")[0]}.</h2>
            <p>
              A {brand} engineer will reach {f.email.trim()} within one business day with a sandbox built around your workflows.
            </p>
            <div style={{ marginTop: 20 }}>
              <Pill label="Done" onClick={onClose} />
            </div>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <h2 id="cnl-dlg-t">Talk to us</h2>
            <p style={{ marginTop: 8, fontSize: 13.5, color: "var(--cnl-card-mute)", lineHeight: 1.6 }}>
              Tell us a little about your support line. We'll come back with a working agent, trained on your docs.
            </p>
            <input
              type="text"
              name="website"
              value={f.website}
              onChange={set("website")}
              className="cnl-honeypot"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
            />
            <div className="cnl-fields">
              <div className={"cnl-field" + (tried && bad.name ? " is-bad" : "")}>
                <label htmlFor="cnl-dlg-name">Name</label>
                <input
                  id="cnl-dlg-name"
                  value={f.name}
                  onChange={set("name")}
                  autoComplete="name"
                  aria-invalid={tried && bad.name}
                  aria-describedby={tried && bad.name ? "cnl-dlg-name-err" : undefined}
                />
                {tried && bad.name ? <em id="cnl-dlg-name-err">Enter your name</em> : null}
              </div>
              <div className={"cnl-field" + (tried && bad.company ? " is-bad" : "")}>
                <label htmlFor="cnl-dlg-company">Company</label>
                <input
                  id="cnl-dlg-company"
                  value={f.company}
                  onChange={set("company")}
                  autoComplete="organization"
                  aria-invalid={tried && bad.company}
                  aria-describedby={tried && bad.company ? "cnl-dlg-company-err" : undefined}
                />
                {tried && bad.company ? <em id="cnl-dlg-company-err">Enter your company</em> : null}
              </div>
              <div className={"cnl-field is-wide" + (tried && bad.email ? " is-bad" : "")}>
                <label htmlFor="cnl-dlg-email">Work email</label>
                <input
                  id="cnl-dlg-email"
                  type="email"
                  value={f.email}
                  onChange={set("email")}
                  autoComplete="email"
                  aria-invalid={tried && bad.email}
                  aria-describedby={tried && bad.email ? "cnl-dlg-email-err" : undefined}
                />
                {tried && bad.email ? <em id="cnl-dlg-email-err">Enter an address like you@company.com</em> : null}
              </div>
              <div className="cnl-field is-wide">
                <span id="cnl-vol-l">Calls per month</span>
                <div className="cnl-vol" role="radiogroup" aria-labelledby="cnl-vol-l">
                  {volumes.map((v) => (
                    <button
                      key={v}
                      type="button"
                      role="radio"
                      aria-checked={f.volume === v}
                      onClick={() => setF((x) => ({ ...x, volume: v }))}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>
              <div className="cnl-field is-wide">
                <label htmlFor="cnl-dlg-msg">Anything we should know?</label>
                <textarea
                  id="cnl-dlg-msg"
                  value={f.message}
                  onChange={set("message")}
                  placeholder="Peak hours, languages, the systems you use…"
                />
              </div>
            </div>
            <div className="cnl-dialog-foot">
              <small className={state === "failed" ? "is-err" : ""}>
                {state === "failed" ? errorMsg : "No sales script. An engineer replies."}
              </small>
              <Pill label={state === "busy" ? "Sending…" : "Send"} type="submit" disabled={state === "busy"} />
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
