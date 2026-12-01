import type { CnlEventName } from "../types/landing"

export type AnalyticsHandler = (event: {
  name: CnlEventName
  timestamp: string
  path: string
  detail?: Record<string, string | number | boolean>
}) => void

const listeners = new Set<AnalyticsHandler>()

export function subscribeAnalytics(fn: AnalyticsHandler) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

/** Records a structured UI or conversion event without blocking interaction. */
export function trackEvent(
  name: CnlEventName,
  detail?: Record<string, string | number | boolean>,
  customHandler?: (name: CnlEventName, detail?: Record<string, string | number | boolean>) => void,
) {
  if (customHandler) {
    try {
      customHandler(name, detail)
    } catch {
      // Telemetry callbacks must never break UX flows.
    }
  }
  if (typeof window === "undefined") return

  const payload = {
    name,
    timestamp: new Date().toISOString(),
    path: window.location.pathname,
    detail,
  }

  for (const fn of listeners) {
    try {
      fn(payload)
    } catch {
      // Ignore observer failures.
    }
  }

  if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
    try {
      const blob = new Blob([JSON.stringify(payload)], { type: "application/json" })
      navigator.sendBeacon("/api/events", blob)
    } catch {
      // Best-effort non-blocking beacon.
    }
  }
}
