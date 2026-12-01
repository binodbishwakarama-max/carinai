# Cairn Agents Landing

A static React + TypeScript + GSAP landing page and interactive showcase for an AI support-agent platform, complete with pre-rendered SSG routes, self-hosted responsive photography and web fonts, dark/light theme support, and a client-side workspace sign-in flow.

Originally built around the `CairnAgentsLanding` component by [Kedhareswer Naidu](https://kedhar.pages.dev) (MIT License) and structured for production static hosting on Vercel.

## Features

- **Interactive Showcase:** Scroll-choreographed hero window (`GSAP` + `ScrollTrigger`), rotating live scenarios, pinned 4-step **Agent Canvas** (file drop/indexing, policy rules, seeded 500-call simulator, channel go-live), and synchronized call playback with sentiment graphing and optional `speechSynthesis`.
- **Pages & Routing:** `/` (`fog` palette), `/#cairn-agents-landing/ember` (`ember` palette), `/sign-in` (workspace sign-in, account creation, and local dashboard), plus `/company`, `/docs`, `/integrations`, `/security`, `/status`, `/privacy`, `/terms`, `/careers`, `/press`, and `/changelog`.
- **Light & Dark Modes:** Built-in theme toggle in the navbar (persisted in `localStorage`) plus `?dark` query parameter support.
- **Static SSG Build:** Pre-renders static HTML for every route into `dist/` alongside `sitemap.xml`, `robots.txt`, Open Graph tags, and self-hosted `.webp` / `.woff2` assets.
- **Zero-Backend Preview Mode:** Forms (`TalkDialog`, CTA email form) and `/sign-in` workspace accounts work out of the box using `localStorage`, or can be pointed at external endpoints (e.g., Formspree / custom webhooks) via `.env`.

## Local Development

```bash
# Install dependencies (npm or bun)
npm install

# Start Vite dev server
npm run dev
```

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite development server (`http://localhost:5180`) |
| `npm run build` | Typecheck, build client/SSR bundles, and pre-render static routes to `dist/` |
| `npm run preview` | Preview the static pre-rendered `dist/` build locally |
| `bun test` | Run unit and local-store tests (`tests/*.test.ts`) |
| `npm run test:e2e` | Run Playwright end-to-end checks against `vite preview` |

## Optional Environment Variables

Copy `.env.example` to `.env` if you want to connect external form or analytics endpoints:

- `SITE_URL` — Canonical origin used at build time (auto-detected on Vercel via `VERCEL_PROJECT_PRODUCTION_URL`)
- `VITE_TALK_ENDPOINT` / `VITE_SUBSCRIBE_ENDPOINT` — External HTTP `POST` webhook for lead forms
- `VITE_ANALYTICS_ENDPOINT` — Endpoint for `navigator.sendBeacon` UI events
- `VITE_HEALTH_URL` — Status probe URL for the footer health badge

## Deploy to Vercel

The repository includes [vercel.json](./vercel.json) configured for zero-config static deployment:

1. Push this repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com/new) (Framework Preset: **Vite**, Build Command: `npm run build`, Output Directory: `dist`).
3. Or deploy from CLI:

```bash
npx vercel --prod
```

## License

MIT
