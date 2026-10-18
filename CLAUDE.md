# Feena — marketing site

Landing page for Feena: cloud agents that use and break your app like real users, and turn every failure into a reproducible bug and a regression test.

## Stack
- Next.js 16 (App Router, Turbopack, Cache Components on) · React 19 · TypeScript
- Tailwind CSS v4 (tokens in `src/app/globals.css`, no tailwind.config)
- shadcn/ui, `base-nova` style — built on **Base UI**, not Radix. Use `render={...}` instead of `asChild`; for link-styled buttons apply `buttonVariants()` to an `<a>`.
- `cn` comes from the `cn` package (shadcn's tailwind-merge replacement), re-exported by `@/lib/utils`.
- Motion: `motion/react`. Icons: `lucide-react`.

## Layout
- `src/app/page.tsx` — section order (the narrative). Change order here, not inside sections.
- `src/components/site/*` — one file per section. `helix.tsx` is the fictional SaaS app (Helix) rendered inside every product demo. `primitives.tsx` holds `Reveal`, `SectionHeading`, `Eyebrow`, `BrowserFrame`, `Cursor`, `Logo`, `EASE`.
- `src/components/ui/*` — generated shadcn components. Don't hand-edit unless necessary; prefer wrapping.

## Commands
- `npm run dev` / `npm run build` / `npm run lint`
- Known lint noise: `ui/carousel.tsx` and `hooks/use-mobile.ts` (generated) trip `react-hooks/set-state-in-effect`.
- Cache Components: no `new Date()` / `Math.random()` during render in prerendered components — move to effects.

## Product app (`/signup` → `/onboarding` → `/app/*`)
- Client-only: all data lives in `localStorage` (`feena:db:v1`) via `src/lib/feena/store.ts` (`useSyncExternalStore`, mutations as plain functions, tabs synced by the `storage` event). `/app/*` routes export `instant = false`; the server only renders the shell skeleton.
- `src/lib/feena/plan.ts` is the run engine: a run record (seed, journeys, constraints) expands deterministically into agents, steps, console/network logs, blocked sessions and findings. `runSummary(run, now)` reads it at any instant, so runs survive reloads. Never store derived run data.
- `src/lib/feena/catalog.ts` holds plans, personas, journeys and bug templates (with their Playwright test bodies). `findings.ts` derives findings (FEE-12xx ids by first confirmation) and merges user triage state from `db.findingState`.
- `src/lib/feena/seed.ts` builds the sandbox workspace ("Explore the sandbox workspace" on `/login`).
- `src/components/app/target-screen.tsx` renders the customer's app at 1024×640 (390×780 mobile); cursor/highlight coordinates in the catalog are percentages of that frame.
- `src/components/app/*` — one file per surface (shell, auth, new-project wizard A–E, run view, session evidence, findings, tests, settings). Route files in `src/app/app/**` only import from `components/app/pages.tsx`.

## Design rules
Use the `feena-frontend` skill (`.claude/skills/feena-frontend/SKILL.md`) for any UI work. Short version: paper + ink + one signal blue; red/green only for test state; Geist with tight tracking; every product visual is a believable UI surface, never an illustration or stock gradient.

## Placeholder content to replace before launch
Customer wordmarks (`logos.tsx`), stats and quotes (`proof.tsx`), bug feed examples (`bug-feed.tsx`), and the email in `faq.tsx` are illustrative.
