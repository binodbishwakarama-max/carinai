import type * as React from "react"

export type CnlLink = {
  label: string
  href?: string
}

export type CnlImageSource =
  | string
  | {
      src: string
      srcSet?: string
      sizes?: string
    }

export type CnlScenario = {
  /** The chip under the window, e.g. "Outage". */
  label: string
  /** The dark bubble: what just happened to the business. */
  alert: string
  /** The white bubble: the agent's answer. */
  reply: string
  replyLink?: CnlLink | null
  /** The voice pill: a caller's line, heard live. */
  voice: string
}

export type CnlLogoStyle = "script" | "badge" | "heavy" | "round" | "mono" | "serif"

export type CnlLogo = {
  name: string
  style?: CnlLogoStyle
  color?: string
  src?: string
}

export type CnlPanel = "create" | "policies" | "simulate" | "deploy"

export type CnlStep = {
  title: string
  text: string
  panel: CnlPanel
}

export type CnlPolicy = {
  id: string
  title: string
  text: string
  on?: boolean
}

export type CnlChannel = {
  id: string
  label: string
  detail: string
  icon?: "phone" | "chat" | "whats" | "mail" | "globe"
  on?: boolean
}

export type CnlSample = {
  name: string
  size: number
}

export type CnlCanvas = {
  kicker?: string
  heading?: string
  title: string
  text: string
  steps: CnlStep[]
  policies: CnlPolicy[]
  personas: string[]
  intents: string[]
  channels: CnlChannel[]
  samples: CnlSample[]
}

export type CnlLine = {
  who: "caller" | "agent"
  text: string
  /** Shown in the Memory card once this line is reached. */
  memory?: string
  /** -1 (furious) to 1 (relieved), drawn as the sentiment line. */
  mood: number
}

export type CnlCall = {
  caller: string
  topic: string
  lines: CnlLine[]
  /** Already known before the call starts. */
  memory?: string[]
  outcome?: string
}

export type CnlStat = {
  value: number
  /** Counts from here, e.g. an industry hold time down to zero. */
  from?: number
  decimals?: number
  prefix?: string
  suffix?: string
  /** Format as m:ss. */
  clock?: boolean
  label: string
  note?: string
}

export type CnlQuote = {
  quote: string
  name: string
  role: string
  company: string
  avatar?: CnlImageSource
}

export type CnlImages = {
  hero?: CnlImageSource
  canvas?: CnlImageSource
  call?: CnlImageSource
  cta?: CnlImageSource
}

export type CnlPaletteName = "fog" | "ember"

export type CnlPalette = {
  bg: string
  night: string
  accent: string
  agent: string
  ridges: string[]
}

export type CnlPaletteInput = {
  bg?: string
  night?: string
  accent?: string
  agent?: string
  ridges?: string[]
}

export type CnlTalkRequest = {
  name: string
  email: string
  company: string
  volume: string
  message: string
  /** Optional honeypot field — must stay empty for legitimate requests. */
  website?: string
}

export type CnlSubscribeRequest = {
  email: string
  /** Optional honeypot field — must stay empty for legitimate requests. */
  website?: string
}

export type CnlStatusState = "loading" | "operational" | "degraded"

export type CnlFooterData = {
  tagline?: string
  columns?: { title: string; links: CnlLink[] }[]
  legalLinks?: CnlLink[]
  status?: {
    label: string
    state?: CnlStatusState
    href?: string
  } | null
  note?: string
}

export type CnlEventName =
  | "hero_scenario_select"
  | "canvas_step_select"
  | "canvas_sim_run"
  | "canvas_go_live"
  | "call_toggle"
  | "cta_subscribe_submit"
  | "cta_subscribe_error"
  | "talk_dialog_open"
  | "talk_dialog_submit"
  | "talk_dialog_error"
  | "auth_login"
  | "auth_register"
  | "auth_logout"
  | "route_navigate"

export type CnlUser = {
  id: number
  name: string
  email: string
  company: string
}

export interface CairnAgentsLandingProps {
  brand?: string
  /** Replaces the cairn mark. */
  logo?: React.ReactNode
  nav?: CnlLink[]
  login?: CnlLink | null
  /** The nav's pill. Without an href it opens the talk-to-us dialog. */
  action?: CnlLink
  /** The pill above the headline. */
  announcement?: CnlLink | null
  /** "\n" breaks the line. Pass it in braces so the newline is real. */
  title?: string
  subtitle?: string
  /** The hero button. Without an href it opens the dialog. */
  primaryAction?: CnlLink
  scenarios?: CnlScenario[]
  /** Starting value of the live call counter in the hero; null hides it. */
  liveCalls?: number | null
  logosLabel?: string
  logos?: CnlLogo[] | null
  canvas?: CnlCanvas | null
  call?: { kicker?: string; title: string; text?: string; data: CnlCall } | null
  stats?: { kicker?: string; title?: string; items: CnlStat[] } | null
  quotes?: { kicker?: string; items: CnlQuote[] } | null
  cta?: { kicker?: string; title: string; text?: string; action?: string; assurances?: string[] } | null
  footer?: CnlFooterData | null
  images?: CnlImages
  palette?: CnlPaletteName | CnlPaletteInput
  /** "auto" follows a `.dark` class on an ancestor. */
  scheme?: "auto" | "light" | "dark"
  /** Sets the hero window's scale. A definite length; defaults to 100svh. */
  height?: string
  /** Call volumes offered in the dialog. */
  volumes?: string[]
  onTalk?: (data: CnlTalkRequest) => unknown
  onSubscribe?: (email: string, meta?: CnlSubscribeRequest) => unknown
  onNavigate?: (href: string) => void
  onEvent?: (name: CnlEventName, detail?: Record<string, string | number | boolean>) => void
  className?: string
  style?: React.CSSProperties
}

export type CnlFile = {
  id: number
  name: string
  size: number
  progress: number
}

export type CnlSimCall = {
  id: number
  persona: string
  intent: string
  outcome: "resolved" | "handoff" | "flagged"
  ms: number
}

export type CnlSimResult = {
  calls: CnlSimCall[]
  resolved: number
  handoff: number
  flagged: number
}

export type CnlMark = {
  start: number
  end: number
}
