import type { CnlEventName } from "../types/landing"

export type AnalyticsHandler = (event: {
  name: CnlEventName
  timestamp: string
  path: string
  detail?: Record<string, string | number | boolean>
}) => void

const EVENT_COUNT_KEY = "cairn.eventsCount"
const listeners = new Set<AnalyticsHandler>()

export function subscribeAnalytics(fn: AnalyticsHandler) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

export function getTrackedEventCount(): number {
  if (typeof window === "undefined") return 0
  try {
    return Number(window.localStorage.getItem(EVENT_COUNT_KEY) || "0") || 0
  } catch {
    return 0
  }
}

/** Records a structured UI or conversion event locally and optionally beacons to VITE_ANALYTICS_ENDPOINT. */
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

  try {
    const next = getTrackedEventCount() + 1
    window.localStorage.setItem(EVENT_COUNT_KEY, String(next))
  } catch {
    // Ignore storage quota / privacy mode failures.
  }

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

  const endpoint = (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_ANALYTICS_ENDPOINT
  if (endpoint && typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
    try {
      const blob = new Blob([JSON.stringify(payload)], { type: "application/json" })
      navigator.sendBeacon(endpoint, blob)
    } catch {
      // Best-effort non-blocking beacon.
    }
  }
}
