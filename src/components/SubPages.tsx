import * as React from "react"
import type { CnlStatusState } from "../types/landing"
import { Icon, Pill } from "./Primitives"

export type SubPageRoute =
  | "/privacy"
  | "/terms"
  | "/security"
  | "/status"
  | "/docs"
  | "/company"
  | "/integrations"
  | "/careers"
  | "/press"
  | "/changelog"
  | "/sign-in"

const VALID_ROUTES = new Set<string>([
  "/privacy",
  "/terms",
  "/security",
  "/status",
  "/docs",
  "/company",
  "/integrations",
  "/careers",
  "/press",
  "/changelog",
  "/sign-in",
])

export function normalizeRoute(pathname: string): string {
  if (!pathname || pathname === "/") return "/"
  return pathname.replace(/\/+$/, "") || "/"
}

export function isSubPageRoute(path: string): path is SubPageRoute {
  return VALID_ROUTES.has(normalizeRoute(path))
}

export function SubPageView({
  route,
  brand,
  statusState,
  statusLabel,
  onBack,
  onTalk,
}: {
  route: SubPageRoute
  brand: string
  statusState: CnlStatusState
  statusLabel: string
  onBack: () => void
  onTalk: () => void
}) {
  const meta: Record<
    SubPageRoute,
    { kicker: string; title: string; lead: string; sections: { heading: string; body: string; bullets?: string[] }[] }
  > = {
    "/privacy": {
      kicker: "Legal",
      title: "Privacy Notice",
      lead: `How ${brand} handles contact requests, call-simulation configuration, and site telemetry.`,
      sections: [
        {
          heading: "Data collected via contact forms",
          body: "When you submit your email or request a pilot conversation, we collect only the fields you enter (name, company, work email, estimated call volume, and notes) solely to respond to your inquiry.",
        },
        {
          heading: "Retention & deletion",
          body: "Lead submissions are stored in our transactional store for onboarding follow-up and can be deleted upon request. We do not sell personal data or run third-party advertising trackers.",
        },
      ],
    },
    "/terms": {
      kicker: "Legal",
      title: "Terms of Service",
      lead: `Standard terms governing evaluation sandboxes and website access for ${brand}.`,
      sections: [
        {
          heading: "Evaluation & sandbox environments",
          body: "Interactive browser demos on this site simulate call workflows locally using deterministic seeded models and sample files.",
        },
        {
          heading: "Acceptable use",
          body: "Automated scraping, abuse of lead submission endpoints, or unauthorized load generation against API routes is prohibited and rate-limited.",
        },
      ],
    },
    "/security": {
      kicker: "Trust",
      title: "Security Overview",
      lead: `Transport encryption, input validation, and guardrail architecture for ${brand} deployments.`,
      sections: [
        {
          heading: "Application & API controls",
          body: "All lead and status endpoints enforce server-side schema validation, anti-automation checks, and per-IP rate limiting.",
          bullets: [
            "TLS encryption for all inbound and outbound traffic",
            "Deterministic policy guardrails and configurable human escalation thresholds",
            "Self-hosted static assets and fonts with zero third-party image CDN tracking",
          ],
        },
      ],
    },
    "/status": {
      kicker: "Operations",
      title: "System Status",
      lead: `Connectivity and client build status for ${brand}.`,
      sections: [
        {
          heading: "Current availability",
          body:
            statusState === "operational"
              ? "Frontend application and static delivery are operating normally in your browser."
              : statusState === "loading"
                ? "Checking availability…"
                : "Browser connectivity or the configured health probe is reporting offline/degraded status.",
        },
      ],
    },
    "/docs": {
      kicker: "Documentation",
      title: "Developer & Operations Guide",
      lead: `Configure ${brand} policies, voice routing, and webhook integrations.`,
      sections: [
        {
          heading: "Quickstart checklist",
          body: "Launch a sandbox in three steps: upload knowledge documents, define plain-English escalation rules, and run seeded 500-call stress tests before enabling live channels.",
        },
      ],
    },
    "/company": {
      kicker: "Company",
      title: `About ${brand}`,
      lead: "Support teams deserve software that handles volume spikes calmly without forcing callers onto hold.",
      sections: [
        {
          heading: "Our approach",
          body: "Every conversation blends persistent customer memory, deterministic escalation rules, and low-latency voice handoffs so human agents focus on edge cases that truly need judgment.",
        },
      ],
    },
    "/integrations": {
      kicker: "Platform",
      title: "Integrations",
      lead: "Connect SIP/PSTN telephony, web chat, WhatsApp Business API, ticketing CRMs, and webhook targets.",
      sections: [
        {
          heading: "Supported channels & webhooks",
          body: "Every workspace supports HTTP webhook notifications and configurable channel switches across phone, web chat, WhatsApp, and email.",
        },
      ],
    },
    "/careers": {
      kicker: "Team",
      title: "Careers",
      lead: `Build resilient real-time voice infrastructure and thoughtful human-centered tools at ${brand}.`,
      sections: [
        {
          heading: "Get in touch",
          body: "Use the Talk to us form to introduce yourself and share systems or frontend work you're proud of.",
        },
      ],
    },
    "/press": {
      kicker: "Resources",
      title: "Press & Brand Kit",
      lead: `Product descriptions, brand marks, and media inquiries for ${brand}.`,
      sections: [
        {
          heading: "Media inquiries",
          body: "Reach out through our engineering contact dialog for product screenshots, architecture briefings, or interviews.",
        },
      ],
    },
    "/changelog": {
      kicker: "Releases",
      title: "Changelog",
      lead: "Recent platform updates across Agent Canvas, policy simulation, and live transcription.",
      sections: [
        {
          heading: "Latest updates",
          body: "Added deterministic 500-call simulation runs, live sentiment tracking, and self-hosted low-latency web typography.",
        },
      ],
    },
    "/sign-in": {
      kicker: "Workspace",
      title: "Workspace Sign-In",
      lead: `Existing customers access their ${brand} dashboard through their organization's SSO link.`,
      sections: [
        {
          heading: "Need workspace access?",
          body: "If your team is onboarding or needs a new sandbox workspace provisioned, request access via Talk to us.",
        },
      ],
    },
  }

  const page = meta[route]

  return (
    <main className="cnl-subpage" id="main-content" tabIndex={-1}>
      <a
        href="/"
        className="cnl-subpage-back"
        onClick={(e) => {
          e.preventDefault()
          onBack()
        }}
      >
        <Icon name="arrow" size={14} />
        Back to overview
      </a>
      <p className="cnl-kicker">{page.kicker}</p>
      <h1>{page.title}</h1>
      <p className="cnl-subpage-lead">{page.lead}</p>
      <div className="cnl-subpage-card">
        {route === "/status" ? (
          <div className="cnl-status-pill" data-state={statusState}>
            {statusLabel}
          </div>
        ) : null}
        {page.sections.map((sec) => (
          <section key={sec.heading}>
            <h2>{sec.heading}</h2>
            <p style={{ marginTop: 8 }}>{sec.body}</p>
            {sec.bullets ? (
              <ul style={{ marginTop: 10 }}>
                {sec.bullets.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            ) : null}
          </section>
        ))}
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", paddingTop: 4 }}>
          <Pill label="Talk to us" onClick={onTalk} />
          <Pill
            label="Back home"
            href="/"
            onClick={(e) => {
              e.preventDefault()
              onBack()
            }}
          />
        </div>
      </div>
    </main>
  )
}
