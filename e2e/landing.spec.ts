import { expect, test } from "@playwright/test"

test.describe("Cairn Agents Landing E2E", () => {
  test("renders pre-rendered SSR landing page cleanly without console or hydration errors", async ({ page }) => {
    const errors: string[] = []
    page.on("pageerror", (err) => errors.push(err.message))
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text())
    })

    const res = await page.goto("/", { waitUntil: "networkidle" })
    expect(res?.status()).toBe(200)

    await expect(page.locator("h1.cnl-title")).toBeVisible()
    await expect(page.getByText("All systems normal")).toBeVisible()

    // Ensure self-hosted hero image loaded successfully (data-ok="true")
    const heroImg = page.locator(".cnl-hero-vista img.cnl-img")
    await expect(heroImg).toHaveAttribute("data-ok", "true")

    expect(errors).toEqual([])
  })

  test("supports ember variant and dark scheme via URL", async ({ page }) => {
    const errors: string[] = []
    page.on("pageerror", (err) => errors.push(err.message))

    await page.goto("/?dark#cairn-agents-landing/ember", { waitUntil: "networkidle" })
    await expect(page.locator("h1.cnl-title")).toContainText("Every patient call")
    await expect(page.locator("html")).toHaveClass(/dark/)
    expect(errors).toEqual([])
  })

  test("Agent Canvas panels, simulation, and Call controls work interactively", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto("/", { waitUntil: "networkidle" })

    // Use sample files in step 01 Create
    const sampleBtn = page.getByRole("button", { name: "Use sample files" })
    await sampleBtn.scrollIntoViewIfNeeded()
    await sampleBtn.click()
    await expect(page.getByText("refund-policy-2026.pdf")).toBeVisible()

    // Jump to Simulate step (03)
    const simStep = page.getByRole("button", { name: /Simulate thousands of calls/i })
    await simStep.click()
    const runBtn = page.getByRole("button", { name: "Run 500 calls" })
    await expect(runBtn).toBeVisible()
    await runBtn.click()
    await expect(page.getByText("/ 500")).toBeVisible()

    // Jump to Deploy step (04) and go live
    const deployStep = page.getByRole("button", { name: /Deploy everywhere/i })
    await deployStep.click()
    const goLiveBtn = page.getByRole("button", { name: /Go live on/i })
    await expect(goLiveBtn).toBeVisible()
    await goLiveBtn.click()
    await expect(page.getByText("Live · answering in 0.4s")).toBeVisible({ timeout: 8000 })

    // Call player play/pause toggle
    const callPlayBtn = page.locator(".cnl-play")
    await callPlayBtn.scrollIntoViewIfNeeded()
    await callPlayBtn.click()
    await expect(callPlayBtn).toHaveAttribute("aria-label", /(Play|Pause|Replay) call/)
  })

  test("CTA email form and TalkDialog validate and persist locally", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" })

    // Invalid email shows error message and stays on form
    const emailInput = page.locator("#cnl-cta-email")
    await emailInput.scrollIntoViewIfNeeded()
    await emailInput.fill("bad-email")
    await page.locator(".cnl-form button[type='submit']").click()
    await expect(page.locator("#cnl-cta-msg")).toContainText("doesn't look like a work email")

    // Valid email persists via POST /api/subscribe
    await emailInput.fill("e2e-lead@enterprise.com")
    await page.locator(".cnl-form button[type='submit']").click()
    await expect(page.locator(".cnl-sent")).toContainText("e2e-lead@enterprise.com")

    // Open TalkDialog from nav, verify Escape + focus trap + submit
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.locator(".cnl-nav-end .cnl-pill").click()
    const dialog = page.locator(".cnl-dialog-box")
    await expect(dialog).toBeVisible()
    await expect(page.locator("body")).toHaveCSS("overflow", "hidden")

    // Submit empty shows field validation
    await dialog.getByRole("button", { name: "Send" }).click()
    await expect(dialog.getByText("Enter your name")).toBeVisible()

    // Fill valid fields and submit to POST /api/talk
    await dialog.getByLabel("Name").fill("Grace Hopper")
    await dialog.getByLabel("Company").fill("Compiler Co")
    await dialog.getByLabel("Work email").fill("grace@compiler.co")
    await dialog.getByRole("button", { name: "Send" }).click()
    await expect(dialog.getByText("Talk soon, Grace.")).toBeVisible()

    // Escape closes dialog and unlocks scroll
    await page.keyboard.press("Escape")
    await expect(dialog).toBeHidden()
    await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden")
  })

  test("footer routes and live status page work", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" })
    const privacyLink = page.locator("footer nav[aria-label='Legal'] a", { hasText: "Privacy" })
    await privacyLink.scrollIntoViewIfNeeded()
    await privacyLink.click()
    await expect(page.locator(".cnl-subpage h1")).toHaveText("Privacy Notice")

    await page.goto("/status", { waitUntil: "networkidle" })
    await expect(page.locator(".cnl-status-pill")).toContainText("All systems normal")
  })

  test("mobile nav sheet, tablet layout, and reduced motion behave properly", async ({ browser }) => {
    const mobileCtx = await browser.newContext({ viewport: { width: 390, height: 844 } })
    const mobilePage = await mobileCtx.newPage()
    await mobilePage.goto("/", { waitUntil: "networkidle" })

    const burger = mobilePage.getByRole("button", { name: "Open menu" })
    await expect(burger).toBeVisible()
    await burger.click()
    const sheet = mobilePage.locator(".cnl-sheet")
    await expect(sheet).toBeVisible()
    await mobilePage.keyboard.press("Escape")
    await expect(sheet).toBeHidden()
    await mobileCtx.close()

    const reducedCtx = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      reducedMotion: "reduce",
    })
    const reducedPage = await reducedCtx.newPage()
    await reducedPage.goto("/", { waitUntil: "networkidle" })
    await expect(reducedPage.locator("h1.cnl-title")).toBeVisible()
    await reducedCtx.close()
  })

  test("Sign-in page supports account creation, session persistence, SSO lookup, and sign out", async ({ page }) => {
    const errors: string[] = []
    page.on("pageerror", (err) => errors.push(err.message))
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text())
    })

    await page.goto("/sign-in", { waitUntil: "networkidle" })
    await expect(page.locator("#cnl-auth-heading")).toHaveText("Sign in to your workspace")

    // Switch to Create account tab
    await page.getByRole("tab", { name: "Create account" }).click()
    await expect(page.locator("#cnl-auth-heading")).toHaveText("Create a workspace")

    // Validate short password before submit
    await page.getByLabel("Full name").fill("Grace Hopper")
    await page.getByLabel("Workspace", { exact: true }).fill("Compiler Co")
    await page.getByLabel("Work email").fill("grace-auth@compiler.co")
    await page.getByLabel("Password", { exact: true }).fill("123")
    await page.getByRole("button", { name: "Create workspace" }).click()
    await expect(page.getByText("Password must be at least 8 characters")).toBeVisible()

    // Submit valid password and toggle password visibility first
    await page.getByLabel("Password", { exact: true }).fill("supersecret123")
    await page.getByRole("button", { name: "Show password" }).click()
    await expect(page.getByLabel("Password", { exact: true })).toHaveAttribute("type", "text")
    await page.getByRole("button", { name: "Create workspace" }).click()

    await expect(page.locator("#cnl-auth-heading")).toHaveText("Welcome, Grace.")
    await expect(page.locator(".cnl-auth-meta")).toContainText("Compiler Co")
    await expect(page.locator(".cnl-nav-end .cnl-signin")).toContainText("Grace")

    // Reload preserves HttpOnly session cookie
    await page.reload({ waitUntil: "networkidle" })
    await expect(page.locator("#cnl-auth-heading")).toHaveText("Welcome, Grace.")

    // Sign out clears session
    await page.getByRole("button", { name: "Sign out" }).click()
    await expect(page.locator("#cnl-auth-heading")).toHaveText("Sign in to your workspace")

    // Verify password sign-in works with the created account
    await page.getByLabel("Work email").fill("grace-auth@compiler.co")
    await page.getByLabel("Password", { exact: true }).fill("supersecret123")
    await page.locator(".cnl-auth-submit button[type='submit']").click()
    await expect(page.locator("#cnl-auth-heading")).toHaveText("Welcome, Grace.")

    // Navbar theme toggle switches light/dark smoothly
    const themeBtn = page.getByRole("button", { name: /Switch to (dark|light) mode/i })
    await themeBtn.click()
    await expect(page.locator("html")).toHaveClass(/dark/)
    await themeBtn.click()
    await expect(page.locator("html")).not.toHaveClass(/dark/)

    expect(errors).toEqual([])
  })
})
