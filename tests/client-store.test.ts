import { describe, expect, test } from "bun:test"
import {
  checkSsoDirectory,
  fetchHealth,
  fetchSession,
  fetchWorkspaceSummary,
  loginWithPassword,
  logoutSession,
  registerWorkspace,
  submitSubscribe,
  submitTalk,
} from "../src/lib/api"

describe("frontend lead capture and local workspace auth", () => {
  test("submitTalk and submitSubscribe validate inputs, reject honeypot, and store locally", async () => {
    await expect(
      submitTalk({
        name: "Ada",
        company: "Acme",
        email: "bad-email",
        volume: "10k–100k",
        message: "",
      }),
    ).rejects.toThrow("Enter a valid work email.")

    await expect(
      submitTalk({
        name: "Ada",
        company: "Acme",
        email: "ada@acme.com",
        volume: "10k–100k",
        message: "",
        website: "https://spam.example",
      }),
    ).rejects.toThrow("Invalid submission.")

    const talkRes = await submitTalk({
      name: "Ada Lovelace",
      company: "Analytical",
      email: "ada@analytical.org",
      volume: "100k–1M",
      message: "Hello",
      website: "",
    })
    expect(talkRes).toEqual({ ok: true, mode: "local" })

    await expect(submitSubscribe("bad")).rejects.toThrow("That doesn't look like a work email.")
    const subRes = await submitSubscribe("team@analytical.org", { email: "team@analytical.org", website: "" })
    expect(subRes).toEqual({ ok: true, mode: "local" })
  })

  test("registerWorkspace, loginWithPassword, fetchSession, summary, SSO, and logout flow", async () => {
    expect(await fetchSession()).toBeNull()
    expect(await fetchWorkspaceSummary()).toBeNull()
    expect(await fetchHealth()).toEqual({ status: "operational" })

    await expect(
      registerWorkspace({
        name: "Grace",
        company: "Compiler Co",
        email: "grace@compiler.co",
        password: "short",
      }),
    ).rejects.toThrow("Password must be at least 8 characters.")

    const user = await registerWorkspace({
      name: "Grace Hopper",
      company: "Compiler Co",
      email: "grace@compiler.co",
      password: "correct-horse-battery",
    })
    expect(user.email).toBe("grace@compiler.co")

    const active = await fetchSession()
    expect(active?.company).toBe("Compiler Co")

    const summary = await fetchWorkspaceSummary()
    expect(summary).not.toBeNull()
    expect(summary?.talkCount).toBeGreaterThanOrEqual(1)

    await expect(
      registerWorkspace({
        name: "Grace",
        company: "Compiler Co",
        email: "grace@compiler.co",
        password: "correct-horse-battery",
      }),
    ).rejects.toThrow("already exists")

    await logoutSession()
    expect(await fetchSession()).toBeNull()

    await expect(
      loginWithPassword({ email: "grace@compiler.co", password: "wrong-password" }),
    ).rejects.toThrow("Invalid email or password.")

    const loggedIn = await loginWithPassword({
      email: "grace@compiler.co",
      password: "correct-horse-battery",
    })
    expect(loggedIn.name).toBe("Grace Hopper")

    await expect(checkSsoDirectory({ email: "grace@compiler.co" })).rejects.toThrow("No SAML/OIDC directory")
    await logoutSession()
  })
})
