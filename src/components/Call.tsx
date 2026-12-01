import * as React from "react"
import { gsap } from "gsap"
import { useIso, useVisible } from "../lib/hooks"
import {
  callTimeline,
  formatClock,
  lineAt,
  litWords,
  moodAt,
  moodLabel,
  sentimentPath,
  splitTitle,
  splitWords,
} from "../lib/simulation"
import type { CnlCall, CnlImageSource } from "../types/landing"
import { Avatar, Icon, Vista } from "./Primitives"

export function Call({
  kicker,
  title,
  text,
  data,
  image,
  tones,
  reduced,
  brand,
  onToggle,
}: {
  kicker?: string
  title: string
  text?: string
  data: CnlCall
  image?: CnlImageSource
  tones: string[]
  reduced: boolean
  brand: string
  onToggle?: (playing: boolean) => void
}) {
  const { marks, total } = React.useMemo(() => callTimeline(data.lines), [data])
  const [t, setT] = React.useState(0)
  const [playing, setPlaying] = React.useState(false)
  const [sound, setSound] = React.useState(false)
  const [canSpeak, setCanSpeak] = React.useState(false)
  const box = React.useRef<HTMLDivElement | null>(null)
  const wave = React.useRef<HTMLDivElement | null>(null)
  const track = React.useRef<HTMLDivElement | null>(null)
  const tRef = React.useRef(0)
  const speaking = React.useRef(false)
  const soundRef = React.useRef(false)
  const started = React.useRef(false)
  const visible = useVisible(box, 0.35)
  const idx = lineAt(marks, t)
  const BARS = 54

  soundRef.current = sound

  const draw = React.useCallback(
    (tt: number) => {
      const w = wave.current
      if (!w) return
      const i = lineAt(marks, tt)
      const talking = i >= 0 && tt < marks[i].end
      w.dataset.who = talking ? data.lines[i].who : ""
      const bars = w.children
      for (let k = 0; k < bars.length; k++) {
        const env = Math.sin((k / (bars.length - 1)) * Math.PI) * 0.7 + 0.3
        const a = talking
          ? Math.abs(Math.sin(k * 0.73 + tt * 9.1) * Math.sin(k * 0.21 + tt * 4.7)) * env * 0.92 + 0.08
          : 0.06 + 0.03 * Math.sin(k + tt * 2)
        ;(bars[k] as HTMLElement).style.transform = "scaleY(" + a.toFixed(3) + ")"
      }
    },
    [marks, data],
  )

  React.useEffect(() => {
    if (!playing) return
    let raf = 0
    let last = performance.now()
    let shown = tRef.current
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      let nt = tRef.current + dt
      const i = lineAt(marks, tRef.current)
      if (soundRef.current && speaking.current && i >= 0 && nt > marks[i].end) nt = marks[i].end
      if (nt >= total) {
        nt = total
        tRef.current = nt
        setT(nt)
        draw(nt)
        setPlaying(false)
        return
      }
      tRef.current = nt
      if (!reduced) draw(nt)
      if (Math.floor(nt * 12) !== Math.floor(shown * 12)) {
        shown = nt
        setT(nt)
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [playing, marks, total, draw, reduced])

  React.useEffect(() => {
    if (visible && !started.current && !reduced) {
      started.current = true
      setPlaying(true)
    }
    if (!visible && playing) setPlaying(false)
  }, [visible, reduced])

  React.useEffect(() => {
    const synth = typeof window !== "undefined" ? window.speechSynthesis : undefined
    if (!synth) return
    if (!sound || !playing || idx < 0) {
      synth.cancel()
      speaking.current = false
      return
    }
    const line = data.lines[idx]
    if (!line) return
    synth.cancel()
    const u = new SpeechSynthesisUtterance(line.text)
    const voices = synth.getVoices().filter((v) => /^en/i.test(v.lang))
    if (voices.length) u.voice = voices[line.who === "agent" ? 0 : Math.min(voices.length - 1, 1)]
    u.rate = 1.04
    u.pitch = line.who === "agent" ? 1 : 1.15
    u.onend = () => {
      speaking.current = false
    }
    speaking.current = true
    synth.speak(u)
  }, [idx, sound, playing, data])

  React.useEffect(() => {
    setCanSpeak(typeof window !== "undefined" && "speechSynthesis" in window)
    return () => {
      if (typeof window !== "undefined" && window.speechSynthesis) window.speechSynthesis.cancel()
    }
  }, [])

  useIso(() => {
    const tr = track.current
    if (!tr) return
    const el = tr.children[Math.max(0, idx)] as HTMLElement | undefined
    const y = el ? Math.max(0, el.offsetTop - 26) : 0
    if (reduced) gsap.set(tr, { y: -y })
    else gsap.to(tr, { y: -y, duration: 0.7, ease: "expo.out" })
  }, [idx, reduced])

  React.useEffect(() => draw(tRef.current), [draw])

  const seek = (v: number) => {
    tRef.current = v
    setT(v)
    draw(v)
    if (typeof window !== "undefined" && window.speechSynthesis) window.speechSynthesis.cancel()
    speaking.current = false
  }
  const toggle = () => {
    if (!playing && tRef.current >= total - 0.01) seek(0)
    started.current = true
    setPlaying((p) => {
      const next = !p
      onToggle?.(next)
      return next
    })
  }
  const mem = (data.memory || []).concat(
    data.lines
      .slice(0, idx + 1)
      .filter((l) => l.memory)
      .map((l) => l.memory as string),
  )
  const known = (data.memory || []).length
  const mood = moodAt(data.lines, marks, t)
  const spark = sentimentPath(data.lines, marks, total, t, 238, 64)
  const ended = t >= total - 0.01
  const titleLines = splitTitle(title)

  return (
    <section className="cnl-call" data-sec="demo">
      <div className="cnl-sec-head">
        {kicker ? (
          <p className="cnl-kicker" data-reveal="">
            {kicker}
          </p>
        ) : null}
        <h2 className="cnl-h2" data-reveal="">
          {titleLines.map((l, k) => (
            <span key={k}>{l}</span>
          ))}
        </h2>
        {text ? (
          <p className="cnl-sec-text" data-reveal="">
            {text}
          </p>
        ) : null}
      </div>
      <Vista className="cnl-call-vista" src={image} tones={tones}>
        <div className="cnl-call-in" ref={box}>
          <div className="cnl-player" role="group" aria-label={"Call with " + data.caller}>
            <div className="cnl-player-head">
              <Avatar name={data.caller} />
              <div className="cnl-player-who">
                <b>{data.caller}</b>
                <span>
                  {data.topic} · with {brand}
                </span>
              </div>
              <span className={"cnl-clock" + (playing ? " is-live" : "")}>{formatClock(t)}</span>
              {canSpeak ? (
                <button
                  type="button"
                  className="cnl-icon-btn"
                  aria-pressed={sound}
                  aria-label={sound ? "Mute voices" : "Play voices aloud"}
                  onClick={() => setSound((s) => !s)}
                >
                  <Icon name={sound ? "sound" : "mute"} size={16} />
                </button>
              ) : null}
            </div>
            <div className="cnl-wave" ref={wave} aria-hidden="true">
              {Array.from({ length: BARS }, (_, k) => (
                <i key={k} />
              ))}
            </div>
            <div className="cnl-tx" aria-live="polite">
              <div className="cnl-tx-track" ref={track}>
                {data.lines.map((l, k) => {
                  const local = k === idx ? (t - marks[k].start) / (marks[k].end - marks[k].start) : k < idx ? 1 : 0
                  const lit = litWords(l.text, local)
                  return (
                    <div
                      key={k}
                      className={"cnl-tx-line" + (k < idx ? " is-past" : k > idx ? " is-next" : "")}
                      data-who={l.who}
                    >
                      <small>{l.who === "agent" ? brand : data.caller.split(" ")[0]}</small>
                      <p>
                        {splitWords(l.text).map((w, j) => (
                          <React.Fragment key={j}>
                            <span className={j < lit ? "is-lit" : ""}>{w}</span>{" "}
                          </React.Fragment>
                        ))}
                      </p>
                    </div>
                  )
                })}
              </div>
            </div>
            <div className="cnl-controls">
              <button
                type="button"
                className="cnl-play"
                aria-label={playing ? "Pause call" : ended ? "Replay call" : "Play call"}
                onClick={toggle}
              >
                <Icon
                  name={playing ? "pause" : ended ? "restart" : "play"}
                  size={15}
                  stroke={ended && !playing ? 2.2 : 1.7}
                />
              </button>
              <input
                className="cnl-scrub"
                type="range"
                min={0}
                max={Math.round(total * 10)}
                value={Math.round(t * 10)}
                aria-label="Seek"
                onChange={(e) => seek(Number(e.target.value) / 10)}
              />
              <span className="cnl-time">
                {formatClock(t)} / {formatClock(total)}
              </span>
            </div>
            {ended && data.outcome ? (
              <p className="cnl-outcome" role="status">
                <Icon name="check" size={14} stroke={2.2} />
                {data.outcome}
              </p>
            ) : null}
          </div>
          <aside className="cnl-mem" aria-label="What the agent knows">
            <h4>Memory</h4>
            <ul className="cnl-mem-list">
              {mem.map((m, k) => (
                <li key={m} className={k >= known ? "is-new" : ""}>
                  <Icon name={k >= known ? "memory" : "user"} size={13} />
                  {m}
                </li>
              ))}
            </ul>
            <h4>Sentiment</h4>
            <div className="cnl-mood">
              <b>{moodLabel(mood)}</b>
              <span>{(mood > 0 ? "+" : "") + mood.toFixed(2)}</span>
            </div>
            <svg className="cnl-spark" width="238" height="64" viewBox="0 0 238 64" aria-hidden="true">
              <line x1="0" y1="32" x2="238" y2="32" stroke="currentColor" strokeOpacity="0.15" strokeDasharray="2 4" />
              <path d={spark.d} fill="none" stroke="var(--cnl-agent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx={spark.x} cy={spark.y} r="4" fill="var(--cnl-card)" stroke="var(--cnl-agent)" strokeWidth="2" />
            </svg>
          </aside>
        </div>
      </Vista>
    </section>
  )
}
