import * as React from "react"
import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { useIso } from "../lib/hooks"
import {
  chunksFor,
  fileKind,
  formatBytes,
  nextIndex,
  sensitivityLabel,
  simulateCalls,
  splitTitle,
  splitWords,
  stepAt,
  stepLocal,
  tally,
} from "../lib/simulation"
import type { CnlCanvas, CnlFile, CnlImageSource, CnlSimResult } from "../types/landing"
import { type CnlIconName, Icon, Vista } from "./Primitives"

export function Canvas({
  data,
  image,
  tones,
  reduced,
  onStepSelect,
  onSimRun,
  onGoLive,
}: {
  data: CnlCanvas
  image?: CnlImageSource
  tones: string[]
  reduced: boolean
  onStepSelect?: (index: number, title: string) => void
  onSimRun?: (runs: number) => void
  onGoLive?: (channelCount: number) => void
}) {
  const steps = data.steps
  const n = steps.length
  const uid = "cnl" + React.useId().replace(/[^a-zA-Z0-9]/g, "")
  const [active, setActive] = React.useState(0)
  const [pinned, setPinned] = React.useState(false)
  const sec = React.useRef<HTMLElement | null>(null)
  const pin = React.useRef<HTMLDivElement | null>(null)
  const bodyRef = React.useRef<HTMLDivElement | null>(null)
  const trig = React.useRef<ScrollTrigger | null>(null)
  const prevH = React.useRef(0)

  const [mode, setMode] = React.useState(1)
  const [files, setFiles] = React.useState<CnlFile[]>([])
  const [over, setOver] = React.useState(false)
  const [policies, setPolicies] = React.useState(() => data.policies.map((p) => ({ ...p, on: p.on !== false })))
  const [sensitivity, setSensitivity] = React.useState(45)
  const [personas, setPersonas] = React.useState(() => data.personas.slice(0, 2))
  const [sim, setSim] = React.useState<{
    state: string
    done: number
    runs: number
    result: CnlSimResult | null
  }>({ state: "idle", done: 0, runs: 0, result: null })
  const [channels, setChannels] = React.useState(() => data.channels.map((c) => ({ ...c, on: c.on !== false })))
  const [live, setLive] = React.useState(0)
  const fileId = React.useRef(1)

  useIso(() => {
    const s = sec.current
    const p = pin.current
    if (!s || !p) return
    const mm = gsap.matchMedia()
    mm.add("(min-width: 1024px)", () => {
      setPinned(true)
      const st = ScrollTrigger.create({
        trigger: s,
        start: "top top",
        end: () => "+=" + Math.round(window.innerHeight * n * 0.75),
        pin: p,
        anticipatePin: 1,
        onUpdate: (self) => {
          const k = stepAt(self.progress, n)
          setActive((a) => (a === k ? a : k))
          s.style.setProperty("--cnl-sp", String(stepLocal(self.progress, n, k)))
        },
      })
      trig.current = st
      return () => {
        trig.current = null
        setPinned(false)
        s.style.removeProperty("--cnl-sp")
      }
    })
    return () => mm.revert()
  }, [n])

  useIso(() => {
    const b = bodyRef.current
    if (!b) return
    const h = b.offsetHeight
    const from = prevH.current
    prevH.current = h
    if (reduced || !from) return
    const ctx = gsap.context(() => {
      if (Math.abs(from - h) > 1) {
        gsap.fromTo(b, { height: from }, { height: h, duration: 0.7, ease: "expo.inOut", clearProps: "height" })
      }
      gsap.fromTo(
        b.querySelectorAll("[data-st]"),
        { autoAlpha: 0, y: 14, filter: "blur(6px)" },
        {
          autoAlpha: 1,
          y: 0,
          filter: "blur(0px)",
          duration: 0.6,
          stagger: 0.045,
          delay: 0.1,
          ease: "power3.out",
          clearProps: "filter,transform,opacity,visibility",
        },
      )
    }, b)
    return () => ctx.revert()
  }, [active])

  const hasPendingFiles = files.some((f) => f.progress < 1)
  React.useEffect(() => {
    if (!hasPendingFiles) return
    if (reduced) {
      setFiles((fs) => fs.map((f) => ({ ...f, progress: 1 })))
      return
    }
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      setFiles((fs) =>
        fs.map((f) =>
          f.progress >= 1 ? f : { ...f, progress: Math.min(1, f.progress + dt / (0.8 + Math.min(2.4, f.size / 300000))) },
        ),
      )
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [hasPendingFiles, reduced])

  React.useEffect(() => {
    if (sim.state !== "running" || !sim.result) return
    const total = sim.result.calls.length
    if (reduced) {
      setSim((s) => ({ ...s, state: "done", done: total }))
      return
    }
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      let fin = false
      setSim((s) => {
        const done = Math.min(total, s.done + dt * total * 0.45)
        fin = done >= total
        return { ...s, done, state: fin ? "done" : "running" }
      })
      if (!fin) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [sim.state, sim.runs, reduced])

  React.useEffect(() => {
    if (live < 1 || live > 4) return
    const id = window.setTimeout(() => setLive((l) => l + 1), reduced ? 0 : 700)
    return () => window.clearTimeout(id)
  }, [live, reduced])

  const choose = (k: number) => {
    const st = steps[k]
    if (st) onStepSelect?.(k, st.title)
    const t = trig.current
    if (t) {
      const y = t.start + (t.end - t.start) * ((k + 0.12) / n)
      window.scrollTo({ top: y, behavior: reduced ? "auto" : "smooth" })
      return
    }
    setActive(k)
  }

  const addFiles = (list: { name: string; size: number }[]) => {
    if (!list.length) return
    setFiles((fs) => fs.concat(list.map((f) => ({ id: fileId.current++, name: f.name, size: f.size, progress: 0 }))).slice(-3))
  }

  const run = () => {
    const nextRuns = sim.runs + 1
    const result = simulateCalls(500, {
      seed: 7 + sim.runs * 101,
      personas,
      intents: data.intents,
      policies: policies.filter((p) => p.on).length,
      sensitivity,
    })
    setSim({ state: "running", done: 0, runs: nextRuns, result })
    onSimRun?.(nextRuns)
  }

  const tabs = [
    { label: "Chat", icon: "chat" as CnlIconName },
    { label: "Voice", icon: "mic" as CnlIconName },
    { label: "Multi-modal", icon: "multi" as CnlIconName },
  ]
  const step = steps[active] || steps[0]
  const panel = step ? step.panel : "create"
  const heads = { create: "Create new agent", policies: "Policies", simulate: "Simulation lab", deploy: "Go live" }
  const t = sim.result ? tally(sim.result.calls, sim.done) : { done: 0, resolved: 0, handoff: 0, flagged: 0 }
  const feed = sim.result ? sim.result.calls.slice(Math.max(0, t.done - 4), t.done).reverse() : []
  const activeChannelsCount = channels.filter((c) => c.on).length
  const anyOn = activeChannelsCount > 0
  const checks = [
    "Provisioning numbers",
    "Syncing " + Math.max(1, files.length) + " knowledge source" + (files.length === 1 ? "" : "s"),
    "Warming up voices",
    "Routing live traffic",
  ]
  const lines = splitTitle(data.heading || "")

  let content: React.ReactNode = null
  if (panel === "create") {
    content = (
      <>
        <div className="cnl-seg" role="tablist" aria-label="Agent type" style={{ "--cnl-i": mode } as React.CSSProperties} data-st="">
          {tabs.map((tb, k) => (
            <button
              key={tb.label}
              type="button"
              role="tab"
              aria-selected={k === mode}
              tabIndex={k === mode ? 0 : -1}
              onClick={() => setMode(k)}
              onKeyDown={(e) => {
                const j = nextIndex(mode, e.key, tabs.length)
                if (j !== mode) {
                  e.preventDefault()
                  setMode(j)
                  const sib = (e.currentTarget.parentElement as HTMLElement).children[j] as HTMLElement
                  sib.focus()
                }
              }}
            >
              <Icon name={tb.icon} size={13} />
              {tb.label}
            </button>
          ))}
        </div>
        <div className="cnl-lbl" data-st="">
          <b>Add training documents</b>
          <span>Attach files to give your agent business context</span>
        </div>
        <label
          className={"cnl-drop" + (over ? " is-over" : "")}
          data-st=""
          onDragOver={(e) => {
            e.preventDefault()
            setOver(true)
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault()
            setOver(false)
            addFiles(Array.from(e.dataTransfer.files))
          }}
        >
          <input
            type="file"
            multiple
            className="cnl-sr"
            onChange={(e) => {
              addFiles(Array.from(e.target.files || []))
              e.target.value = ""
            }}
          />
          <span className="cnl-drop-icons" aria-hidden="true">
            <span>
              <Icon name="folder" size={13} />
            </span>
            <em />
            <span>
              <Icon name="doc" size={13} />
            </span>
            <span>
              <Icon name="image" size={13} />
            </span>
            <span>
              <Icon name="music" size={13} />
            </span>
          </span>
          <span>
            Drag files here or <u>click to browse</u>
          </span>
        </label>
        {files.length ? (
          <ul className="cnl-files" aria-live="polite">
            {files.map((f) => (
              <li key={f.id} className="cnl-file">
                <span aria-hidden="true">
                  <Icon name={fileKind(f.name) as CnlIconName} size={13} />
                </span>
                <span className="cnl-file-name">
                  <b>{f.name}</b>
                  <span>
                    {f.progress < 1
                      ? "Indexing… " + Math.round(f.progress * 100) + "%"
                      : chunksFor(f.size) + " chunks · " + formatBytes(f.size)}
                  </span>
                  {f.progress < 1 ? (
                    <span className="cnl-file-bar">
                      <i style={{ transform: "scaleX(" + f.progress + ")" }} />
                    </span>
                  ) : null}
                </span>
                <button
                  type="button"
                  className="cnl-x"
                  aria-label={"Remove " + f.name}
                  onClick={() => setFiles((fs) => fs.filter((x) => x.id !== f.id))}
                >
                  <Icon name="x" size={13} />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <button type="button" className="cnl-sample" data-st="" onClick={() => addFiles(data.samples)}>
            Use sample files
          </button>
        )}
      </>
    )
  } else if (panel === "policies") {
    content = (
      <>
        {policies.map((p) => (
          <div key={p.id} className="cnl-row" data-st="">
            <div>
              <b>{p.title}</b>
              <span>{p.text}</span>
            </div>
            <button
              type="button"
              className="cnl-switch"
              role="switch"
              aria-checked={p.on}
              aria-label={p.title}
              onClick={() => setPolicies((ps) => ps.map((x) => (x.id === p.id ? { ...x, on: !x.on } : x)))}
            />
          </div>
        ))}
        <div className="cnl-range" data-st="">
          <div className="cnl-range-top">
            <b>Hand-off sensitivity</b>
            <span>{sensitivityLabel(sensitivity)}</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={sensitivity}
            aria-label="Hand-off sensitivity"
            onChange={(e) => setSensitivity(Number(e.target.value))}
          />
        </div>
        <p className="cnl-rule" data-st="">
          {policies.filter((p) => p.on).length} of {policies.length} rules active.{" "}
          <em>When a caller mentions a chargeback</em>, transfer to Tier 2 with a one-line summary.
        </p>
      </>
    )
  } else if (panel === "simulate") {
    content = (
      <>
        <div className="cnl-lbl" data-st="" style={{ marginTop: 0 }}>
          <b>Caller personas</b>
          <span>Mix the callers your agent will face</span>
        </div>
        <div className="cnl-chips" data-st="">
          {data.personas.map((p) => (
            <button
              key={p}
              type="button"
              className="cnl-chip"
              aria-pressed={personas.includes(p)}
              onClick={() => setPersonas((ps) => (ps.includes(p) ? ps.filter((x) => x !== p) : ps.concat(p)))}
            >
              {p}
            </button>
          ))}
        </div>
        <button type="button" className="cnl-run" data-st="" onClick={run} disabled={sim.state === "running"}>
          <Icon name="bolt" size={14} />
          {sim.state === "running" ? "Simulating…" : sim.state === "done" ? "Run again" : "Run 500 calls"}
        </button>
        <div data-st="">
          <div className="cnl-sim-top">
            <span>Calls simulated</span>
            <b>
              {t.done}
              <span style={{ fontSize: 12, color: "var(--cnl-card-mute)" }}> / 500</span>
            </b>
          </div>
          <div className="cnl-sim-bar">
            <i style={{ transform: "scaleX(" + t.done / 500 + ")" }} />
          </div>
          <div className="cnl-tiles">
            <div className="cnl-tile">
              <b>{t.done ? ((t.resolved / t.done) * 100).toFixed(1) + "%" : "–"}</b>
              <span>Resolved</span>
            </div>
            <div className="cnl-tile">
              <b>{t.handoff}</b>
              <span>Handed off</span>
            </div>
            <div className="cnl-tile">
              <b>{t.flagged}</b>
              <span>Flagged</span>
            </div>
          </div>
        </div>
        <ul className="cnl-feed" data-st="" aria-live="off">
          {feed.map((c) => (
            <li key={c.id}>
              <code>#{String(c.id).padStart(3, "0")}</code>
              <span>
                {c.persona} · {c.intent}
              </span>
              <em className="cnl-tag" data-o={c.outcome}>
                {c.outcome === "handoff" ? "hand-off" : c.outcome}
              </em>
              <code>{(c.ms / 1000).toFixed(1)}s</code>
            </li>
          ))}
        </ul>
      </>
    )
  } else {
    content = (
      <>
        {channels.map((c) => (
          <div key={c.id} className="cnl-row" data-st="">
            <div className="cnl-row-ico">
              <i aria-hidden="true">
                <Icon name={(c.icon || "globe") as CnlIconName} size={14} />
              </i>
              <div>
                <b>{c.label}</b>
                <span>{c.detail}</span>
              </div>
            </div>
            <button
              type="button"
              className="cnl-switch"
              role="switch"
              aria-checked={c.on}
              aria-label={c.label}
              disabled={live > 0 && live < 5}
              onClick={() => setChannels((cs) => cs.map((x) => (x.id === c.id ? { ...x, on: !x.on } : x)))}
            />
          </div>
        ))}
        {live === 0 ? (
          <button
            type="button"
            className="cnl-run"
            data-st=""
            disabled={!anyOn}
            onClick={() => {
              setLive(1)
              onGoLive?.(activeChannelsCount)
            }}
          >
            <Icon name="bolt" size={14} />
            {anyOn
              ? "Go live on " + activeChannelsCount + " channel" + (activeChannelsCount === 1 ? "" : "s")
              : "Pick a channel"}
          </button>
        ) : (
          <ul className="cnl-checks" aria-live="polite" data-st="">
            {checks.map((c, k) => (
              <li key={c} className={live > k + 1 ? "is-done" : live === k + 1 ? "is-busy" : ""}>
                <i aria-hidden="true">{live > k + 1 ? <Icon name="check" size={11} stroke={2.6} /> : null}</i>
                {c}
              </li>
            ))}
          </ul>
        )}
        {live >= 5 ? (
          <div className="cnl-golive" role="status">
            <b>Live · answering in 0.4s</b>
            <button type="button" onClick={() => setLive(0)}>
              Pause
            </button>
          </div>
        ) : null}
      </>
    )
  }

  return (
    <>
      {data.heading ? (
        <section className="cnl-way">
          {data.kicker ? (
            <p className="cnl-kicker" data-reveal="">
              {data.kicker}
            </p>
          ) : null}
          <h2 className="cnl-h2" data-scrub="">
            {lines.map((l, k) => (
              <span key={k}>
                {splitWords(l).map((w, j) => (
                  <React.Fragment key={j}>
                    <span data-word="">{w}</span>{" "}
                  </React.Fragment>
                ))}
              </span>
            ))}
          </h2>
        </section>
      ) : null}
      <section ref={sec} className={"cnl-canvas" + (pinned ? " is-pinned" : "")} data-sec="product">
        <div ref={pin} className="cnl-canvas-pin">
          <div className="cnl-canvas-copy">
            <div className="cnl-canvas-name" data-reveal="">
              <span className="cnl-orb" aria-hidden="true" />
              <h3>{data.title}</h3>
            </div>
            <p className="cnl-canvas-text" data-reveal="">
              {data.text}
            </p>
            <ol className="cnl-steps" data-reveal="">
              {steps.map((st, k) => (
                <li key={st.title} className={k === active ? "is-on" : ""}>
                  <span className="cnl-step-bar" aria-hidden="true">
                    <i />
                  </span>
                  <button
                    type="button"
                    className="cnl-step-btn"
                    aria-expanded={k === active}
                    aria-controls={uid + "-app"}
                    onClick={() => choose(k)}
                  >
                    <span className="cnl-step-num">{String(k + 1).padStart(2, "0")}</span>
                    {st.title}
                  </button>
                  <div className="cnl-step-body">
                    <div>
                      <p>{st.text}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <Vista className="cnl-canvas-vista" src={image} tones={tones}>
            <div className="cnl-app" id={uid + "-app"} role="region" aria-label={data.title + ": " + heads[panel]}>
              <div className="cnl-app-head">
                <span className="cnl-orb is-sm" aria-hidden="true" />
                <span className="cnl-app-title" key={panel}>
                  {heads[panel]}
                </span>
                <span className="cnl-app-step">
                  {active + 1}/{n}
                </span>
              </div>
              <div className="cnl-app-body" ref={bodyRef}>
                {content}
              </div>
            </div>
          </Vista>
        </div>
      </section>
    </>
  )
}
