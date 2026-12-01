import type {
  CairnAgentsLandingProps,
  CnlCall,
  CnlCanvas,
  CnlFooterData,
  CnlImageSource,
  CnlLink,
  CnlLogo,
  CnlQuote,
  CnlScenario,
  CnlStat,
} from "../types/landing"

const scene = (slug: string, sizes = "100vw"): CnlImageSource => ({
  src: `/images/${slug}-1600.webp`,
  srcSet: `/images/${slug}-800.webp 800w, /images/${slug}-1600.webp 1600w, /images/${slug}-2400.webp 2400w`,
  sizes,
})

export const DEFAULT_IMAGES = {
  hero: scene("hero-fog"),
  canvas: scene("canvas-fog", "(min-width: 1024px) 60vw, 100vw"),
  call: scene("call-fog", "(min-width: 1200px) 1180px, 100vw"),
  cta: scene("cta-night"),
}

export const EMBER_IMAGES = {
  hero: scene("hero-ember"),
  canvas: scene("canvas-ember", "(min-width: 1024px) 60vw, 100vw"),
  call: scene("call-ember", "(min-width: 1200px) 1180px, 100vw"),
  cta: scene("cta-night"),
}

export const DEFAULT_NAV: CnlLink[] = [
  { label: "Demo", href: "#demo" },
  { label: "Product", href: "#product" },
  { label: "Customers", href: "#customers" },
  { label: "Company", href: "/company" },
]

export const DEFAULT_SCENARIOS: CnlScenario[] = [
  {
    label: "Outage",
    alert: "Our system just went down. Customers are flooding support.",
    reply: "I'm already handling the calls. Zero wait time. Your team can focus on the fix.",
    replyLink: { label: "Learn more", href: "#product" },
    voice: "Wait. You've got every single call covered?",
  },
  {
    label: "Peak season",
    alert: "Holiday traffic is 40× normal and the queue is still climbing.",
    reply: "Every caller is answered in under a second, in their own language. Refunds under $200 are already approved.",
    replyLink: { label: "See the policies", href: "#product" },
    voice: "So nobody is on hold. At all?",
  },
  {
    label: "After hours",
    alert: "It's 3 a.m. in Manila and the whole team is asleep.",
    reply: "I remember every customer's history, so they pick up exactly where they left off. Summaries are in your inbox by 8.",
    replyLink: { label: "Hear a call", href: "#demo" },
    voice: "Even the angry ones remember you?",
  },
]

/** Replace with verified customer wordmarks or `src` logos before production launch. */
export const DEFAULT_LOGOS: CnlLogo[] = [
  { name: "Riovera (Sample)", style: "script", color: "#b8321f" },
  { name: "Kettle (Sample)", style: "badge", color: "#ef5b25" },
  { name: "ledger·one", style: "heavy", color: "#151515" },
  { name: "zippa", style: "round", color: "#6b2bd9" },
  { name: "Northbeam", style: "mono", color: "#0f5f8a" },
  { name: "Fernhill & Co.", style: "serif", color: "#2f5d3a" },
]

export const DEFAULT_CANVAS: CnlCanvas = {
  kicker: "The enterprise way",
  heading: "Built for the most\ncomplex enterprises",
  title: "Agent Canvas",
  text: "Agent Canvas is a low-code environment that lets you build, test, and deploy custom voice agents fast.",
  steps: [
    {
      title: "Create the agent",
      panel: "create",
      text: "Choose an agent type and upload documents so your agent understands your brand, policies, and workflows.",
    },
    {
      title: "Define policies",
      panel: "policies",
      text: "Write the rules in plain English: what it may approve, when it must verify identity, and when a person takes over.",
    },
    {
      title: "Simulate thousands of calls",
      panel: "simulate",
      text: "Stress-test against frustrated, hurried and hard-to-hear callers before a single customer hears it.",
    },
    {
      title: "Deploy everywhere",
      panel: "deploy",
      text: "Go live on phone, chat, WhatsApp and email with one switch, and watch every conversation as it happens.",
    },
  ],
  policies: [
    { id: "refund", title: "Approve refunds up to $200", text: "Above that, draft it for a supervisor.", on: true },
    { id: "verify", title: "Verify identity before account changes", text: "Date of birth and the card's last four.", on: true },
    { id: "legal", title: "Hand off on legal or safety language", text: "Transfer to Tier 2 with a one-line summary.", on: true },
    { id: "dates", title: "Never promise delivery dates", text: "Quote the carrier's window instead.", on: false },
  ],
  personas: ["Frustrated", "In a hurry", "Second language", "Interrupts", "Elderly"],
  intents: [
    "Card declined",
    "Refund status",
    "Change address",
    "Cancel plan",
    "Billing dispute",
    "Reset password",
    "Order missing",
    "Upgrade plan",
  ],
  channels: [
    { id: "phone", label: "Phone", detail: "SIP / PSTN voice routing", icon: "phone", on: true },
    { id: "chat", label: "Web chat", detail: "Embeddable support widget", icon: "chat", on: true },
    { id: "whatsapp", label: "WhatsApp", detail: "Business API", icon: "whats", on: false },
    { id: "email", label: "Email", detail: "Inbound support triage", icon: "mail", on: false },
  ],
  samples: [
    { name: "refund-policy-2026.pdf", size: 248000 },
    { name: "brand-voice.md", size: 18400 },
    { name: "escalation-matrix.xlsx", size: 96200 },
  ],
}

export const DEFAULT_CALL: { kicker?: string; title: string; text?: string; data: CnlCall } = {
  kicker: "Listen in",
  title: "Memory and empathy,\non every call.",
  text: "A sample conversation walkthrough, start to finish. The agent recalls earlier context, reads the mood, and routes to resolution without a transfer.",
  data: {
    caller: "Maya Ortiz",
    topic: "Card services · sample call",
    memory: ["Customer since 2019", "Prefers a callback over email"],
    outcome: "Resolved in 1:52 · no hold · card unpaused",
    lines: [
      {
        who: "caller",
        mood: -0.75,
        text: "Hi, my card just got declined at the pharmacy, and this is the third time I've called today.",
      },
      {
        who: "agent",
        mood: -0.55,
        memory: "Two earlier calls today",
        text: "I'm sorry, Maya. I can see both calls, so you won't have to repeat anything. A fraud check paused your card over a charge from Lisbon.",
      },
      { who: "caller", mood: -0.6, text: "Lisbon? I haven't been there since March." },
      {
        who: "agent",
        mood: -0.1,
        memory: "Travel notice · Lisbon, Mar 2–9",
        text: "That matches your travel notice, so this one isn't you. I've blocked that merchant and unpaused your card.",
      },
      { who: "caller", mood: 0.25, text: "Wait, so I can pay right now?" },
      {
        who: "agent",
        mood: 0.6,
        memory: "Ships to · Oakland, CA",
        text: "Right now. A replacement ships tonight to your Oakland address, and I've waived the express fee.",
      },
      { who: "caller", mood: 0.88, text: "Okay. Wow. Thank you, honestly." },
    ],
  },
}

/** Product capability benchmarks — replace with verified production telemetry prior to GA launch. */
export const DEFAULT_STATS: { kicker?: string; title?: string; items: CnlStat[] } = {
  kicker: "Zero wait time",
  title: "The queue, retired.",
  items: [
    { value: 0, from: 702, clock: true, label: "Target hold time", note: "Typical industry wait 11:42" },
    { value: 500, label: "Calls per sandbox simulation", note: "Seeded pre-launch test" },
    { value: 4, label: "Channels per workspace", note: "Phone, chat, WhatsApp, email" },
    { value: 14, suffix: "d", label: "Typical onboarding window", note: "From pilot to live routing" },
  ],
}

/** Illustrative customer stories — swap with signed customer quotes before public release. */
export const DEFAULT_QUOTES: { kicker?: string; items: CnlQuote[] } = {
  kicker: "Illustrative scenarios",
  items: [
    {
      quote:
        "During a traffic spike, every caller gets an immediate update instead of waiting in a 20-minute queue while engineers ship the fix.",
      name: "Priya Raman",
      role: "VP Customer Experience (Sample)",
      company: "Riovera Lending",
      avatar: "/images/avatar-priya.webp",
    },
    {
      quote:
        "Bringing prior ticket memory straight into voice calls stops customers from having to repeat their story three times.",
      name: "Daniel Okafor",
      role: "Head of Support Ops (Sample)",
      company: "Kettle",
      avatar: "/images/avatar-daniel.webp",
    },
    {
      quote:
        "Running hundreds of simulated edge-case calls against plain-English rules catches policy gaps before real traffic hits.",
      name: "Lena Marsh",
      role: "Director, Contact Centre (Sample)",
      company: "Northbeam",
      avatar: "/images/avatar-lena.webp",
    },
  ],
}

export const DEFAULT_CTA: NonNullable<CairnAgentsLandingProps["cta"]> = {
  kicker: "Talk to us",
  title: "Every call answered.\nStarting tonight.",
  text: "Start with a sandbox trained on your own documentation and routing rules.",
  action: "Talk to us",
  assurances: ["TLS in transit", "Policy guardrails", "Guided onboarding"],
}

export const DEFAULT_FOOTER: CnlFooterData = {
  tagline: "AI agents for enterprise support. Every call answered, every customer remembered.",
  columns: [
    {
      title: "Product",
      links: [
        { label: "Agent Canvas", href: "#product" },
        { label: "Voice", href: "#demo" },
        { label: "Simulations", href: "#product" },
        { label: "Integrations", href: "/integrations" },
      ],
    },
    {
      title: "Company",
      links: [
        { label: "About", href: "/company" },
        { label: "Customers", href: "#customers" },
        { label: "Careers", href: "/careers" },
        { label: "Press", href: "/press" },
      ],
    },
    {
      title: "Resources",
      links: [
        { label: "Docs", href: "/docs" },
        { label: "Security", href: "/security" },
        { label: "Status", href: "/status" },
        { label: "Changelog", href: "/changelog" },
      ],
    },
  ],
  legalLinks: [
    { label: "Privacy", href: "/privacy" },
    { label: "Terms", href: "/terms" },
    { label: "Security", href: "/security" },
  ],
  status: {
    label: "System status",
    state: "loading",
    href: "/status",
  },
  note: "Made for people who pick up the phone.",
}

export const DEFAULT_VOLUMES = ["Under 10k", "10k–100k", "100k–1M", "1M+"]

export const EMBER_PROPS: Omit<CairnAgentsLandingProps, "onTalk" | "onSubscribe" | "onNavigate" | "onEvent" | "footer"> = {
  brand: "Wayfern",
  palette: "ember",
  announcement: { label: "New: Wayfern supports multi-language clinic scheduling", href: "#demo" },
  title: "Every patient call,\nanswered kindly.",
  subtitle:
    "Voice agents for clinic networks: booking, refills and triage questions, with the patience of your best front desk and none of the hold music.",
  liveCalls: 386,
  images: EMBER_IMAGES,
  scenarios: [
    {
      label: "Flu season",
      alert: "Flu season just hit. The phone lines have been red since 7 a.m.",
      reply: "I'm booking every caller into the nearest open slot and sending the address by text. Nobody waits.",
      replyLink: { label: "See how", href: "#product" },
      voice: "Can you get my daughter in today?",
    },
    {
      label: "Snow day",
      alert: "Two clinics closed for snow. 300 appointments need moving.",
      reply: "I'm calling every patient now, offering video visits first and the next in-person slot second.",
      replyLink: { label: "Hear a call", href: "#demo" },
      voice: "Oh, you called me first? Thank you.",
    },
  ],
  logos: [
    { name: "Aldermoor Health", style: "serif", color: "#7a2e1d" },
    { name: "pulse+", style: "round", color: "#0f7c6e" },
    { name: "Meridian", style: "mono", color: "#5b3a8c" },
    { name: "Calloway", style: "script", color: "#b4471f" },
    { name: "Brightwell", style: "badge", color: "#d9480f" },
  ],
  logosLabel: "Built for multi-site clinic networks across every time zone",
  call: {
    kicker: "Listen in",
    title: "Patient, every time.\nEven at 2 a.m.",
    text: "A sample refill walkthrough, start to finish. The agent checks patient context, confirms the pharmacy, and never says “please hold”.",
    data: {
      caller: "Arthur Bell",
      topic: "Pharmacy line · sample call",
      memory: ["Patient since 2014", "Hard of hearing: speak slowly"],
      outcome: "Refill sent in 1:21 · no hold · pharmacy confirmed",
      lines: [
        {
          who: "caller",
          mood: -0.5,
          text: "Hello? I've run out of my blood pressure tablets and the pharmacy says it needs the doctor.",
        },
        {
          who: "agent",
          mood: -0.25,
          memory: "Lisinopril 10 mg · last filled Sep 2",
          text: "Good evening, Arthur. I can see your lisinopril, last filled on the second of September. Dr. Osei has approved refills.",
        },
        { who: "caller", mood: -0.1, text: "So I don't need to come in?" },
        {
          who: "agent",
          mood: 0.45,
          memory: "Pharmacy · Elm Street CVS",
          text: "Not this time. I've sent it to the Elm Street pharmacy, and it's ready after 9 tomorrow morning.",
        },
        { who: "caller", mood: 0.85, text: "Well, that was easy. Thank you, dear." },
      ],
    },
  },
  stats: {
    kicker: "Zero wait time",
    title: "The waiting room, emptied.",
    items: [
      { value: 0, from: 548, clock: true, label: "Target hold time", note: "Typical clinic wait 9:08" },
      { value: 500, label: "Simulated patient calls per run" },
      { value: 4, label: "Intake & scheduling channels" },
      { value: 14, suffix: "d", label: "Typical clinic rollout window" },
    ],
  },
  quotes: {
    kicker: "Illustrative feedback",
    items: [
      {
        quote:
          "Receptionists can spend the morning with the patients standing in front of them instead of clearing overnight voicemail queues.",
        name: "Grace Whitfield",
        role: "Practice Manager (Sample)",
        company: "Aldermoor Health",
        avatar: "/images/avatar-grace.webp",
      },
      {
        quote:
          "Adjusting speech pacing and escalation sensitivity per clinic line makes after-hours refill triage effortless.",
        name: "Dr. Kwame Osei",
        role: "Medical Director (Sample)",
        company: "Meridian Clinics",
        avatar: "/images/avatar-kwame.webp",
      },
    ],
  },
  cta: {
    kicker: "Talk to us",
    title: "Quiet phones.\nHappier patients.",
    text: "Pilot on your clinic phone lines with guided EHR and pharmacy workflow integration.",
    action: "Book a demo",
    assurances: ["BAA ready workflow", "Encrypted transport", "EHR integration options"],
  },
}
