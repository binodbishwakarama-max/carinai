import { describe, expect, test } from "bun:test"
import {
  PALETTES,
  callTimeline,
  chunksFor,
  fileKind,
  formatBytes,
  formatClock,
  initials,
  isEmail,
  lineAt,
  litWords,
  moodAt,
  moodLabel,
  nextIndex,
  resolvePalette,
  sentimentPath,
  simulateCalls,
  stepAt,
  stepLocal,
  tally,
} from "../src/lib/simulation"

describe("validation and formatting helpers", () => {
  test("isEmail validates work addresses accurately", () => {
    expect(isEmail("alex@company.com")).toBe(true)
    expect(isEmail("  ops+team@sub.domain.co.uk  ")).toBe(true)
    expect(isEmail("bad-email")).toBe(false)
    expect(isEmail("user@localhost")).toBe(false)
    expect(isEmail("user@.com")).toBe(false)
    expect(isEmail("")).toBe(false)
  })

  test("formatClock formats seconds into m:ss", () => {
    expect(formatClock(0)).toBe("0:00")
    expect(formatClock(65)).toBe("1:05")
    expect(formatClock(702)).toBe("11:42")
    expect(formatClock(-5)).toBe("0:00")
  })

  test("formatBytes and chunksFor compute readable sizes", () => {
    expect(formatBytes(512)).toBe("512 B")
    expect(formatBytes(18400)).toBe("18 KB")
    expect(formatBytes(2_500_000)).toBe("2.4 MB")
    expect(chunksFor(1)).toBe(1)
    expect(chunksFor(18000)).toBe(10)
  })

  test("fileKind categorizes extensions properly", () => {
    expect(fileKind("brand.png")).toBe("image")
    expect(fileKind("call.mp3")).toBe("music")
    expect(fileKind("archive.zip")).toBe("folder")
    expect(fileKind("policy.pdf")).toBe("doc")
  })

  test("initials and nextIndex handle edge cases", () => {
    expect(initials("Maya Ortiz")).toBe("MO")
    expect(initials("Cher")).toBe("C")
    expect(initials("   ")).toBe("?")
    expect(nextIndex(0, "ArrowRight", 3)).toBe(1)
    expect(nextIndex(0, "ArrowLeft", 3)).toBe(2)
    expect(nextIndex(1, "Home", 3)).toBe(0)
    expect(nextIndex(0, "End", 3)).toBe(2)
  })
})

describe("canvas step math and call simulation", () => {
  test("stepAt and stepLocal map scroll progress cleanly", () => {
    expect(stepAt(0, 4)).toBe(0)
    expect(stepAt(0.26, 4)).toBe(1)
    expect(stepAt(1, 4)).toBe(3)
    expect(stepLocal(0.5, 4, 2)).toBe(0)
    expect(stepLocal(0.625, 4, 2)).toBe(0.5)
  })

  test("simulateCalls is deterministic and responds to policies & sensitivity", () => {
    const a = simulateCalls(500, {
      seed: 42,
      personas: ["Frustrated", "In a hurry"],
      intents: ["Refund status", "Card declined"],
      policies: 4,
      sensitivity: 45,
    })
    const b = simulateCalls(500, {
      seed: 42,
      personas: ["Frustrated", "In a hurry"],
      intents: ["Refund status", "Card declined"],
      policies: 4,
      sensitivity: 45,
    })
    expect(a).toEqual(b)
    expect(a.resolved + a.handoff + a.flagged).toBe(500)

    const fewerPolicies = simulateCalls(500, {
      seed: 42,
      personas: ["Frustrated"],
      intents: ["Refund status"],
      policies: 0,
      sensitivity: 20,
    })
    const morePolicies = simulateCalls(500, {
      seed: 42,
      personas: ["Frustrated"],
      intents: ["Refund status"],
      policies: 4,
      sensitivity: 20,
    })
    expect(morePolicies.flagged).toBeLessThanOrEqual(fewerPolicies.flagged)

    const calm = simulateCalls(500, {
      seed: 42,
      personas: ["Typical"],
      intents: ["General"],
      policies: 4,
      sensitivity: 5,
    })
    const careful = simulateCalls(500, {
      seed: 42,
      personas: ["Typical"],
      intents: ["General"],
      policies: 4,
      sensitivity: 95,
    })
    expect(careful.handoff).toBeGreaterThan(calm.handoff)
  })

  test("tally counts partial progress accurately", () => {
    const sim = simulateCalls(100, {
      seed: 7,
      personas: ["Typical"],
      intents: ["General"],
      policies: 3,
      sensitivity: 40,
    })
    const part = tally(sim.calls, 25)
    expect(part.done).toBe(25)
    expect(part.resolved + part.handoff + part.flagged).toBe(25)
  })
})

describe("call timeline, sentiment, and palettes", () => {
  const sampleLines = [
    { mood: -0.75, text: "Hello, my card was declined today." },
    { mood: 0.1, text: "I see the travel block and cleared it." },
    { mood: 0.85, text: "Thank you so much for fixing that quickly." },
  ]

  test("callTimeline and lineAt track active speech windows", () => {
    const { marks, total } = callTimeline(sampleLines)
    expect(marks.length).toBe(3)
    expect(total).toBeGreaterThan(marks[2].end)
    expect(lineAt(marks, 0)).toBe(-1)
    expect(lineAt(marks, marks[0].start)).toBe(0)
    expect(lineAt(marks, marks[2].start + 0.1)).toBe(2)
    expect(litWords(sampleLines[0].text, 0.5)).toBeGreaterThan(0)
  })

  test("moodAt, moodLabel, and sentimentPath produce bounded SVG paths", () => {
    const { marks, total } = callTimeline(sampleLines)
    expect(moodAt(sampleLines, marks, 0)).toBe(-0.75)
    expect(moodAt(sampleLines, marks, total)).toBe(0.85)
    expect(moodLabel(-0.6)).toBe("Frustrated")
    expect(moodLabel(-0.1)).toBe("Uneasy")
    expect(moodLabel(0.3)).toBe("Calmer")
    expect(moodLabel(0.8)).toBe("Relieved")

    const path = sentimentPath(sampleLines, marks, total, total, 238, 64)
    expect(path.d.startsWith("M0.0")).toBe(true)
    expect(path.x).toBe(238)
    expect(path.y).toBeGreaterThanOrEqual(0)
    expect(path.y).toBeLessThanOrEqual(64)
  })

  test("resolvePalette falls back safely and accepts custom colors", () => {
    expect(resolvePalette("fog")).toEqual(PALETTES.fog)
    expect(resolvePalette("ember")).toEqual(PALETTES.ember)
    const custom = resolvePalette({ accent: "#123456" })
    expect(custom.accent).toBe("#123456")
    expect(custom.bg).toBe(PALETTES.fog.bg)
  })
})
