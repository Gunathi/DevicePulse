# DevicePulse — Instant Hardware Diagnostic Suite

A 100% client-side web application and companion Manifest V3 browser extension that runs real-time browser hardware diagnostics (`MediaDevices`, `Web Audio API`, `Gamepad API`) and translates raw technical telemetry into **one-line plain-English verdicts** paired with contextual hardware fix recommendations.

## Monorepo Architecture

- `packages/diagnostic-core` — Pure TypeScript hardware engines (`WebcamEngine`, `MicEngine`, `SpeakerEngine`, `GamepadEngine`), deterministic verdict rules (`VerdictTranslator`), `PermissionsAdapter`, and the contextual affiliate fix catalog.
- `packages/ui` — Shared React + Tailwind CSS components (`VerdictBanner`, `WebcamDiagnostic`, `MicDiagnostic`, `SpeakerDiagnostic`, `GamepadDiagnostic`, `ControllerSvg`, `AdSlot`, `ExtensionPopupView`, `DiagnosticSuite`).
- `apps/web` — Static-first Astro + React SEO web application with 13 dedicated landing routes (`/`, `/webcam-test`, `/webcam-fps-check`, `/4k-webcam-test`, `/mic-test`, `/mic-volume-check`, `/mic-noise-cancellation-test`, `/speaker-test`, `/stereo-sound-check`, `/left-right-audio-test`, `/controller-test`, `/ps5-controller-drift-test`, `/xbox-controller-drift-test`), JSON-LD structured data, crawlable FAQs, and `sitemap.xml`.
- `apps/extension` — Chrome / Edge / Brave Manifest V3 extension with a 400×550px fast-check `popup.html`, Chrome `sidepanel.html`, and automatic `tab.html` permission fallback.

## Quick Commands

```bash
# Install dependencies
corepack pnpm install

# Run unit tests (diagnostic-core rules & signal math)
corepack pnpm test

# Typecheck all packages and apps
corepack pnpm typecheck

# Start Astro web dev server (http://localhost:4321)
corepack pnpm dev:web

# Build both the Astro static site and the MV3 extension
corepack pnpm build
```

## Deployment & Packaging

- **Web App (Cloudflare Pages / Vercel):**
  - Build command: `corepack pnpm build:web`
  - Output directory: `apps/web/dist`
- **Browser Extension (Chrome Web Store / Edge Add-ons):**
  - Build command: `corepack pnpm build:ext`
  - Load unpacked or zip `apps/extension/dist`

