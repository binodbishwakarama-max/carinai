import type { CnlMark, CnlPalette, CnlPaletteInput, CnlPaletteName, CnlSimCall } from "../types/landing"

export const PALETTES: Record<CnlPaletteName, CnlPalette> = {
  fog: {
    bg: "#f7f7f5",
    night: "#0c0d0d",
    accent: "#e4572e",
    agent: "#2a6ee0",
    ridges: ["#c9d3dc", "#e7d9cc", "#a9b8b4", "#86998f", "#5f776c", "#3c5148"],
  },
  ember: {
    bg: "#f8f5f0",
    night: "#100d0b",
    accent: "#d9480f",
    agent: "#0f7c6e",
    ridges: ["#f2c8a0", "#f6e2c8", "#d59b86", "#b9767a", "#8a5868", "#4f3646"],
  },
}

export function clamp(v: number, a: number, b: number) {
  return Math.min(b, Math.max(a, v))
}

export function isEmail(s: string) {
  return /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[a-z]{2,}$/i.test(s.trim())
}

export function formatClock(sec: number) {
  const s = Math.max(0, Math.round(sec))
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0")
}

export function formatBytes(n: number) {
  if (n < 1024) return Math.round(n) + " B"
  if (n < 1024 * 1024) return Math.round(n / 1024) + " KB"
  return (n / 1048576).toFixed(1) + " MB"
}

export function formatStat(v: number, decimals: number) {
  return v.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
}

export function chunksFor(bytes: number) {
  return Math.max(1, Math.ceil(bytes / 1800))
}

export function fileKind(name: string): "image" | "music" | "folder" | "doc" {
  const ext = (name.split(".").pop() || "").toLowerCase()
  if (/^(png|jpe?g|gif|webp|svg|heic|avif)$/.test(ext)) return "image"
  if (/^(mp3|wav|m4a|ogg|flac|aac)$/.test(ext)) return "music"
  if (/^(zip|tar|gz|rar|7z)$/.test(ext)) return "folder"
  return "doc"
}

export function splitTitle(t: string) {
  return t
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean)
}

export function splitWords(t: string) {
  return t.split(/\s+/).filter(Boolean)
}

export function initials(name: string) {
  const p = splitWords(name)
  if (!p.length) return "?"
  return ((p[0][0] || "") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase()
}

export function nextIndex(i: number, key: string, n: number) {
  if (key === "ArrowRight" || key === "ArrowDown") return (i + 1) % n
  if (key === "ArrowLeft" || key === "ArrowUp") return (i - 1 + n) % n
  if (key === "Home") return 0
  if (key === "End") return n - 1
  return i
}

/** Which of n steps a pinned scroll progress (0–1) is on. */
export function stepAt(p: number, n: number) {
  return clamp(Math.floor(clamp(p, 0, 1) * n), 0, n - 1)
}

/** How far through step i that progress is (0–1). */
export function stepLocal(p: number, n: number, i: number) {
  return clamp(p * n - i, 0, 1)
}

export function sensitivityLabel(v: number) {
  if (v < 34) return "Calm: hands off rarely"
  if (v < 67) return "Balanced"
  return "Careful: hands off early"
}

export function mulberry32(seed: number) {
  let a = seed | 0
  return function () {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** A deterministic batch of simulated calls. More policies flag fewer calls; more sensitivity hands off more. */
export function simulateCalls(
  count: number,
  o: { seed: number; personas: string[]; intents: string[]; policies: number; sensitivity: number },
) {
  const rnd = mulberry32(o.seed)
  const pool = o.personas.length ? o.personas : ["Typical"]
  const intents = o.intents.length ? o.intents : ["General question"]
  const hard = (p: string) =>
    /frustrat|angry/i.test(p) ? 0.035 : /interrupt/i.test(p) ? 0.02 : /second|elder|hurry/i.test(p) ? 0.012 : 0
  const handoffBase = 0.02 + (clamp(o.sensitivity, 0, 100) / 100) * 0.08
  const flagBase = Math.max(0.004, 0.05 - clamp(o.policies, 0, 8) * 0.011)
  const calls: CnlSimCall[] = []
  let resolved = 0
  let handoff = 0
  let flagged = 0
  for (let i = 0; i < count; i++) {
    const persona = pool[Math.floor(rnd() * pool.length)]
    const intent = intents[Math.floor(rnd() * intents.length)]
    const r = rnd()
    const h = hard(persona)
    let outcome: CnlSimCall["outcome"] = "resolved"
    if (r < flagBase + h * 0.3) outcome = "flagged"
    else if (r < flagBase + h * 0.3 + handoffBase + h) outcome = "handoff"
    if (outcome === "resolved") resolved++
    else if (outcome === "handoff") handoff++
    else flagged++
    calls.push({ id: i + 1, persona, intent, outcome, ms: Math.round(280 + rnd() * 520) })
  }
  return { calls, resolved, handoff, flagged }
}

export function tally(calls: CnlSimCall[], upto: number) {
  let resolved = 0
  let handoff = 0
  let flagged = 0
  const n = clamp(Math.floor(upto), 0, calls.length)
  for (let i = 0; i < n; i++) {
    const o = calls[i].outcome
    if (o === "resolved") resolved++
    else if (o === "handoff") handoff++
    else flagged++
  }
  return { done: n, resolved, handoff, flagged }
}

/** When each transcript line is spoken, from its length. */
export function callTimeline(lines: { text: string }[], wps = 2.7, gap = 0.6) {
  let t = 0.4
  const marks: CnlMark[] = lines.map((l) => {
    const d = Math.max(1.4, splitWords(l.text).length / wps)
    const m = { start: t, end: t + d }
    t += d + gap
    return m
  })
  return { marks, total: t }
}

export function lineAt(marks: CnlMark[], t: number) {
  let idx = -1
  for (let i = 0; i < marks.length; i++) if (marks[i].start <= t) idx = i
  return idx
}

export function litWords(text: string, local: number) {
  const n = splitWords(text).length
  return clamp(Math.ceil(n * clamp(local, 0, 1)), 0, n)
}

export function moodAt(lines: { mood: number }[], marks: CnlMark[], t: number) {
  if (!lines.length || !marks.length) return 0
  if (t <= marks[0].start) return lines[0].mood
  for (let i = 0; i < marks.length - 1; i++) {
    if (t < marks[i + 1].start) {
      const k = clamp((t - marks[i].start) / (marks[i + 1].start - marks[i].start), 0, 1)
      const e = k * k * (3 - 2 * k)
      return lines[i].mood + (lines[i + 1].mood - lines[i].mood) * e
    }
  }
  return lines[lines.length - 1].mood
}

/** The sentiment line up to time t, sampled across the whole call. */
export function sentimentPath(
  lines: { mood: number }[],
  marks: CnlMark[],
  total: number,
  t: number,
  w: number,
  h: number,
  samples = 60,
) {
  let d = ""
  let x = 0
  let y = h / 2
  const safeTotal = total > 0 ? total : 1
  const upto = clamp(t, 0, safeTotal)
  for (let k = 0; k <= samples; k++) {
    const tt = Math.min((k / samples) * safeTotal, upto)
    const v = moodAt(lines, marks, tt)
    x = (tt / safeTotal) * w
    y = h / 2 - v * (h / 2 - 5)
    d += (k ? " L" : "M") + x.toFixed(1) + " " + y.toFixed(1)
    if (tt >= upto) break
  }
  return { d, x, y }
}

export function moodLabel(v: number) {
  if (v < -0.4) return "Frustrated"
  if (v < 0.05) return "Uneasy"
  if (v < 0.5) return "Calmer"
  return "Relieved"
}

/** A closed mountain ridge for the fallback art. */
export function ridgePath(seed: number, base: number, amp: number, w = 1600, h = 900) {
  const rnd = mulberry32(seed)
  const ph = rnd() * 6.283
  const n = 40
  let d = "M0 " + h
  for (let i = 0; i <= n; i++) {
    const x = (i / n) * w
    const y = base - amp * (0.55 * Math.sin(i * 0.33 + ph) + 0.3 * Math.sin(i * 0.91 + ph * 2) + 0.15 * (rnd() * 2 - 1))
    d += " L" + x.toFixed(1) + " " + y.toFixed(1)
  }
  return d + " L" + w + " " + h + " Z"
}

export function resolvePalette(p?: CnlPaletteName | CnlPaletteInput): CnlPalette {
  const base: CnlPalette = PALETTES.fog
  if (!p) return base
  if (typeof p === "string") return p === "ember" ? PALETTES.ember : base
  return {
    bg: p.bg || base.bg,
    night: p.night || base.night,
    accent: p.accent || base.accent,
    agent: p.agent || base.agent,
    ridges: p.ridges && p.ridges.length >= 6 ? p.ridges.slice(0, 6) : base.ridges,
  }
}
