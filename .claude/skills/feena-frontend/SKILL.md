---
name: feena-frontend
description: Feena's design system and frontend craft rules. Use for any UI, section, component, animation, or copy change on the Feena site so new work matches the existing look and never reads as AI-generated.
---

# Feena frontend

The bar: it should feel like a top-tier, well-funded devtools company built it by hand. Restraint over decoration. Every pixel is either information or breathing room.

## Color — paper, ink, one signal
Tokens live in `src/app/globals.css` and are exposed as Tailwind colors.

| Token | Use |
|---|---|
| `paper` `#f5f2eb`, `paper-2`, `paper-3` | page and surface backgrounds (warm, never pure white) |
| `card` `#fbf9f4` | raised surfaces |
| `ink` `#15130f`, `ink-2`, `ink-3` | text: primary / body / secondary |
| `line`, `line-strong` | hairlines and borders |
| `signal` `#2a45ff` | the only brand accent: agent cursor, active state, focus, eyebrow dot |
| `pass` / `fail` / `warn` | **only** for test outcomes — never decoration |

- Dark sections use `#121110` with white at reduced opacity (`text-white/55`), plus at most one blurred `signal` bloom.
- On dark, use the night tokens: `bg-night` / `night-2` / `night-3` for surfaces, and `signal-glow` / `pass-glow` / `fail-glow` for state (the base colors are too dim on black). Mark the section `data-nav="dark"` so the navbar switches to dark glass over it.
- Never: purple-to-pink gradients, rainbow glows, glassmorphism stacks, neon.
- Motion can't tween CSS variables — use hex literals inside `animate={{ backgroundColor }}`.

## Type
- Geist Sans for everything; Geist Mono for UI chrome, timestamps, eyebrows, file names.
- Display: `font-semibold`, tracking `-0.04em` to `-0.05em`, leading `0.98–1.05`, `text-balance`.
- Body: 15–17px, `text-ink-3`, `leading-relaxed`, max ~52ch, `text-pretty`.
- Eyebrows: the `eyebrow` utility + signal dot (`<Eyebrow>`). One per section, 1–3 words.

## Layout
- Wrap content in `container-page` (1200px max). Section rhythm `py-24 md:py-36`.
- Alternate background bands (`paper` → `paper-2/50` → dark) to pace the scroll; separate with `border-line` hairlines, not shadows.
- Radii: cards `rounded-2xl`, inner UI `rounded-lg`/`rounded-md`, pills `rounded-full`.
- Shadows are long and soft, tinted ink: `shadow-[0_30px_60px_-40px_rgba(21,19,15,.35)]`.

## Visuals: show the product, don't illustrate it
- Every visual is a plausible product surface: browser frame (`BrowserFrame`), run log, PR check, bug ticket, test file, session grid. Use realistic data — real-sounding routes, durations, ticket IDs.
- The agent is always the blue `Cursor` with a mono label (`agent-07`).
- Bugs should be specific and believable ("Coupon stacks on rapid clicks; total goes negative"), never "Error found!".

## Motion
- Easing: `EASE = [0.22, 1, 0.36, 1]`. Durations 0.3–0.9s. Entrances: fade + 12–18px rise + slight blur via `Reveal`.
- Animate to explain a mechanism (agent finds bug → ticket → test), not for decoration.
- Loops only run while in view (`useInView`). Respect reduced motion (global CSS handles it).
- Never set state synchronously in an effect body — schedule it (timer/callback); the lint rule enforces this.

## Copy
- Short declaratives. Concrete over abstract: "Double-tapping ‘Pay’ creates two charges" beats "catch critical issues".
- Banned: "revolutionize", "seamless", "unlock", "supercharge", "next-gen", "AI-powered" as a headline crutch, emoji in UI.
- No em dashes in copy. Use a period, colon or comma instead.

## The app under test: Helix
- Every demo runs on Helix (`helix.tsx`), a fictional B2B workspace app (workspace "Acme"). Never show e-commerce or placeholder grey boxes; render a real Helix screen via `<Scaled><HelixScreen page=… /></Scaled>` or `HelixMobile`.
- Bugs shown must be believable SaaS bugs (seats, invites, billing, SSO, i18n), with consistent ticket IDs (FEE-12xx).

## Checklist before finishing UI work
1. `npx tsc --noEmit` and `npx eslint src/components/site` are clean.
2. No horizontal scroll at 390px (grid children need `min-w-0`).
3. Screenshot desktop (1440) and mobile (390) and look at them.
