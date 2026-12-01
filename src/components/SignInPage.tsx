import * as React from "react"
import {
  checkSsoDirectory,
  clearPreviewData,
  fetchWorkspaceSummary,
  loginWithPassword,
  logoutSession,
  registerWorkspace,
} from "../lib/api"
import { isEmail, nextIndex } from "../lib/simulation"
import type { CnlImageSource, CnlUser } from "../types/landing"
import { Icon, Mark, Pill, Vista } from "./Primitives"

type AuthMode = "login" | "register" | "sso"

export function SignInPage({
  brand,
  logo,
  image,
  tones,
  user,
  reduced,
  onUserChange,
  onBack,
  onTalk,
  onEvent,
}: {
  brand: string
  logo?: React.ReactNode
  image?: CnlImageSource
  tones: string[]
  user: CnlUser | null
  reduced: boolean
  onUserChange: (next: CnlUser | null, event: "auth_login" | "auth_register" | "auth_logout") => void
  onBack: () => void
  onTalk: () => void
  onEvent?: (name: "auth_login" | "auth_register" | "auth_logout", detail?: Record<string, string | boolean>) => void
}) {
  const [mode, setMode] = React.useState<AuthMode>("login")
  const [name, setName] = React.useState("")
  const [company, setCompany] = React.useState("")
  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [website, setWebsite] = React.useState("")
  const [showPw, setShowPw] = React.useState(false)
  const [tried, setTried] = React.useState(false)
  const [busy, setBusy] = React.useState(false)
  const [errorMsg, setErrorMsg] = React.useState("")
  const [summary, setSummary] = React.useState<{
    talkCount: number
    subscriberCount: number
    eventCount: number
    recentTalks: { id: number; name: string; company: string; email: string }[]
    recentSubscribers: { email: string }[]
  } | null>(null)

  React.useEffect(() => {
    if (!user) {
      setSummary(null)
      return
    }
    let active = true
    fetchWorkspaceSummary().then((data) => {
      if (active && data) setSummary(data)
    })
    return () => {
      active = false
    }
  }, [user])

  const modes: { id: AuthMode; label: string }[] = [
    { id: "login", label: "Sign in" },
    { id: "register", label: "Create account" },
    { id: "sso", label: "SSO" },
  ]
  const modeIndex = modes.findIndex((m) => m.id === mode)

  const switchMode = (next: AuthMode) => {
    setMode(next)
    setTried(false)
    setErrorMsg("")
  }

  const badEmail = !isEmail(email)
  const badPassword = mode === "login" ? !password : mode === "register" ? password.length < 8 : false
  const badName = mode === "register" && !name.trim()
  const badCompany = mode === "register" && !company.trim()

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setTried(true)
    setErrorMsg("")

    if (badEmail || badPassword || badName || badCompany) {
      return
    }

    setBusy(true)
    try {
      if (mode === "login") {
        const nextUser = await loginWithPassword({ email: email.trim(), password, website })
        onUserChange(nextUser, "auth_login")
        onEvent?.("auth_login", { method: "password" })
        setPassword("")
      } else if (mode === "register") {
        const nextUser = await registerWorkspace({
          name: name.trim(),
          company: company.trim(),
          email: email.trim(),
          password,
          website,
        })
        onUserChange(nextUser, "auth_register")
        onEvent?.("auth_register", { method: "password" })
        setPassword("")
      } else {
        await checkSsoDirectory({ email: email.trim(), website })
      }
    } catch (err) {
      setErrorMsg(err instanceof Error && err.message ? err.message : "Authentication failed. Please try again.")
    } finally {
      setBusy(false)
    }
  }

  const handleLogout = async () => {
    setBusy(true)
    try {
      await logoutSession()
      onUserChange(null, "auth_logout")
      onEvent?.("auth_logout")
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="cnl-auth" id="main-content" tabIndex={-1}>
      <Vista className="cnl-auth-vista" src={image} tones={tones} eager>
        <section className="cnl-auth-card" aria-labelledby="cnl-auth-heading">
          <div className="cnl-auth-top">
            <a
              href="/"
              className="cnl-auth-back"
              onClick={(e) => {
                e.preventDefault()
                onBack()
              }}
            >
              <Icon name="arrow" size={14} />
              Overview
            </a>
            <span className="cnl-brand" style={{ minWidth: 0, fontSize: 16 }}>
              {logo || <Mark size={18} />}
              <span>{brand}</span>
            </span>
          </div>

          {user ? (
            <>
              <p className="cnl-kicker">Workspace active</p>
              <h1 id="cnl-auth-heading">Welcome, {user.name.split(" ")[0]}.</h1>
              <p className="cnl-auth-sub">
                Your workspace session is active locally in this browser. Inspect captured preview activity or return to the overview.
              </p>
              <div className="cnl-auth-meta">
                <b>{user.company}</b>
                <span>
                  {user.name} · {user.email}
                </span>
              </div>
              <div className="cnl-auth-grid">
                <div className="cnl-tile">
                  <b>{summary ? summary.talkCount : "–"}</b>
                  <span>Talk leads</span>
                </div>
                <div className="cnl-tile">
                  <b>{summary ? summary.subscriberCount : "–"}</b>
                  <span>Subscribers</span>
                </div>
                <div className="cnl-tile">
                  <b>{summary ? summary.eventCount : "–"}</b>
                  <span>Events</span>
                </div>
              </div>
              {summary && (summary.recentTalks.length > 0 || summary.recentSubscribers.length > 0) ? (
                <ul className="cnl-auth-list" aria-label="Recent local submissions">
                  {summary.recentTalks.map((t) => (
                    <li key={"t-" + t.id}>
                      <b>
                        {t.name} · {t.company}
                      </b>
                      <span>Talk request</span>
                    </li>
                  ))}
                  {summary.recentSubscribers.map((s) => (
                    <li key={"s-" + s.email}>
                      <b>{s.email}</b>
                      <span>Subscriber</span>
                    </li>
                  ))}
                </ul>
              ) : null}
              <div className="cnl-auth-actions">
                <Pill
                  label="Back to overview"
                  href="/"
                  reduced={reduced}
                  onClick={(e) => {
                    e.preventDefault()
                    onBack()
                  }}
                />
                <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
                  {summary && (summary.talkCount > 0 || summary.subscriberCount > 0 || summary.eventCount > 0) ? (
                    <button
                      type="button"
                      className="cnl-sample"
                      style={{ marginTop: 0, color: "var(--cnl-card-mute)" }}
                      onClick={() => {
                        clearPreviewData()
                        setSummary({
                          talkCount: 0,
                          subscriberCount: 0,
                          eventCount: 0,
                          recentTalks: [],
                          recentSubscribers: [],
                        })
                      }}
                    >
                      Clear demo data
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="cnl-sample"
                    style={{ marginTop: 0 }}
                    disabled={busy}
                    onClick={handleLogout}
                  >
                    {busy ? "Signing out…" : "Sign out"}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <>
              <p className="cnl-kicker">Workspace access</p>
              <h1 id="cnl-auth-heading">
                {mode === "login"
                  ? "Sign in to your workspace"
                  : mode === "register"
                    ? "Create a workspace"
                    : "Enterprise SSO"}
              </h1>
              <p className="cnl-auth-sub">
                {mode === "login"
                  ? `Access your ${brand} agent policies, call logs, and routing sandboxes.`
                  : mode === "register"
                    ? `Provision a workspace account to manage ${brand} leads and sandboxes.`
                    : "Check whether your organization's domain uses SAML or OIDC single sign-on."}
              </p>

              <div
                className="cnl-seg cnl-auth-tabs"
                role="tablist"
                aria-label="Authentication method"
                style={{ "--cnl-i": modeIndex } as React.CSSProperties}
              >
                {modes.map((m, k) => (
                  <button
                    key={m.id}
                    type="button"
                    role="tab"
                    aria-selected={m.id === mode}
                    tabIndex={m.id === mode ? 0 : -1}
                    onClick={() => switchMode(m.id)}
                    onKeyDown={(e) => {
                      const j = nextIndex(modeIndex, e.key, modes.length)
                      if (j !== modeIndex) {
                        e.preventDefault()
                        switchMode(modes[j].id)
                        const sib = (e.currentTarget.parentElement as HTMLElement).children[j] as HTMLElement
                        sib.focus()
                      }
                    }}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <form className="cnl-auth-form" onSubmit={submit} noValidate>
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

                {mode === "register" ? (
                  <div className="cnl-fields" style={{ marginTop: 0 }}>
                    <div className={"cnl-field" + (tried && badName ? " is-bad" : "")}>
                      <label htmlFor="cnl-auth-name">Full name</label>
                      <input
                        id="cnl-auth-name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        autoComplete="name"
                        aria-invalid={tried && badName}
                        aria-describedby={tried && badName ? "cnl-auth-name-err" : undefined}
                      />
                      {tried && badName ? <em id="cnl-auth-name-err">Enter your name</em> : null}
                    </div>
                    <div className={"cnl-field" + (tried && badCompany ? " is-bad" : "")}>
                      <label htmlFor="cnl-auth-company">Workspace</label>
                      <input
                        id="cnl-auth-company"
                        value={company}
                        onChange={(e) => setCompany(e.target.value)}
                        autoComplete="organization"
                        aria-invalid={tried && badCompany}
                        aria-describedby={tried && badCompany ? "cnl-auth-company-err" : undefined}
                      />
                      {tried && badCompany ? <em id="cnl-auth-company-err">Enter your workspace</em> : null}
                    </div>
                  </div>
                ) : null}

                <div className={"cnl-field" + (tried && badEmail ? " is-bad" : "")}>
                  <label htmlFor="cnl-auth-email">Work email</label>
                  <input
                    id="cnl-auth-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value)
                      if (errorMsg) setErrorMsg("")
                    }}
                    placeholder="you@company.com"
                    autoComplete="email"
                    aria-invalid={tried && badEmail}
                    aria-describedby={tried && badEmail ? "cnl-auth-email-err" : undefined}
                  />
                  {tried && badEmail ? <em id="cnl-auth-email-err">Enter a valid work email</em> : null}
                </div>

                {mode !== "sso" ? (
                  <div className={"cnl-field" + (tried && badPassword ? " is-bad" : "")}>
                    <label htmlFor="cnl-auth-password">Password</label>
                    <div className="cnl-pw-wrap">
                      <input
                        id="cnl-auth-password"
                        type={showPw ? "text" : "password"}
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value)
                          if (errorMsg) setErrorMsg("")
                        }}
                        placeholder={mode === "register" ? "At least 8 characters" : "Enter your password"}
                        autoComplete={mode === "login" ? "current-password" : "new-password"}
                        aria-invalid={tried && badPassword}
                        aria-describedby={tried && badPassword ? "cnl-auth-pw-err" : undefined}
                      />
                      <button
                        type="button"
                        className="cnl-pw-toggle"
                        aria-pressed={showPw}
                        aria-label={showPw ? "Hide password" : "Show password"}
                        onClick={() => setShowPw((s) => !s)}
                      >
                        {showPw ? "Hide" : "Show"}
                      </button>
                    </div>
                    {tried && badPassword ? (
                      <em id="cnl-auth-pw-err">
                        {mode === "register" ? "Password must be at least 8 characters" : "Enter your password"}
                      </em>
                    ) : null}
                  </div>
                ) : null}

                {errorMsg ? (
                  <div className="cnl-auth-alert" role="alert">
                    {errorMsg}
                  </div>
                ) : null}

                <div className="cnl-auth-submit">
                  <span className="cnl-auth-switch">
                    {mode === "login" ? (
                      <>
                        New team?{" "}
                        <button type="button" onClick={() => switchMode("register")}>
                          Create account
                        </button>
                      </>
                    ) : mode === "register" ? (
                      <>
                        Already onboarded?{" "}
                        <button type="button" onClick={() => switchMode("login")}>
                          Sign in
                        </button>
                      </>
                    ) : (
                      <>
                        Need help?{" "}
                        <button type="button" onClick={onTalk}>
                          Talk to us
                        </button>
                      </>
                    )}
                  </span>
                  <Pill
                    label={
                      busy
                        ? "Working…"
                        : mode === "login"
                          ? "Sign in"
                          : mode === "register"
                            ? "Create workspace"
                            : "Continue with SSO"
                    }
                    type="submit"
                    disabled={busy}
                    reduced={reduced}
                  />
                </div>
              </form>
            </>
          )}
        </section>
      </Vista>
    </main>
  )
}
