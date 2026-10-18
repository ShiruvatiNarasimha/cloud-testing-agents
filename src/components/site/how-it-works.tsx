"use client";

import { useEffect, useRef, useState } from "react";
import { animate, AnimatePresence, motion, useInView } from "motion/react";
import { Check, CornerDownLeft, Globe, Loader2, Play, Terminal } from "lucide-react";
import { cn } from "@/lib/utils";
import { HelixScreen, Scaled, type HelixPage } from "./helix";
import { Cursor, EASE, Reveal, SectionHeading, useClock, useLoop } from "./primitives";

const steps = [
  {
    k: "01",
    title: "Point Feena at a URL.",
    body: "No SDK, no scripts, no recorder. Agents crawl your app, map every route and form, and work out which flows make you money: sign-up, invites, billing.",
    Visual: CrawlVisual,
  },
  {
    k: "02",
    title: "Agents use it like real people.",
    body: "Each agent runs a persona. The first-timer, the keyboard power user, the impatient double-clicker, the admin in Tokyo. They don't follow happy paths. They wander, in parallel.",
    Visual: PersonaVisual,
  },
  {
    k: "03",
    title: "Every failure arrives reproducible.",
    body: "Video, steps, console, network and DOM, captured at the exact moment it broke. Feena replays the path from a clean session to confirm it before anyone gets paged.",
    Visual: ReplayVisual,
  },
  {
    k: "04",
    title: "Then it becomes a test. Forever.",
    body: "Each confirmed bug compiles into a deterministic Playwright test and joins your suite. Coverage grows every time something breaks, and nobody writes or maintains it.",
    Visual: TestVisual,
  },
];

export function HowItWorks() {
  const [active, setActive] = useState(0);

  return (
    <section id="how" className="border-t border-line bg-paper-2/50 py-24 md:py-36">
      <div className="container-page">
        <SectionHeading
          eyebrow="How it works"
          title="From first click to permanent coverage."
          body="Feena closes the loop that manual QA never could. Find the bug, prove the bug, and make sure it never ships again."
        />

        <div className="mt-16 grid gap-10 lg:mt-20 lg:grid-cols-[0.75fr_1.25fr] lg:gap-16">
          <div className="min-w-0">
            {steps.map((s, i) => (
              <Step key={s.k} index={i} onActive={setActive} active={active === i} {...s} />
            ))}
          </div>

          <div className="hidden lg:block">
            <div className="sticky top-[calc(50vh-290px)] h-[580px]">
              <div className="relative h-full overflow-hidden rounded-2xl border border-line bg-card shadow-[0_40px_80px_-50px_rgba(21,19,15,.35)]">
                <div className="flex h-11 items-center gap-4 border-b border-line px-5">
                  {steps.map((s, i) => (
                    <span key={s.k} className={cn("font-mono text-[10.5px] transition-colors", i === active ? "text-ink" : "text-ink-3/60")}>
                      {s.k}
                    </span>
                  ))}
                  <div className="relative ml-2 h-px flex-1 bg-line">
                    <motion.div
                      className="absolute inset-y-0 left-0 bg-signal"
                      animate={{ width: `${((active + 1) / steps.length) * 100}%` }}
                      transition={{ duration: 0.6, ease: EASE }}
                    />
                  </div>
                </div>
                <div className="bg-dots absolute inset-0 top-11 opacity-40" />
                <AnimatePresence mode="wait">
                  {steps.map(
                    (s, i) =>
                      i === active && (
                        <motion.div
                          key={s.k}
                          initial={{ opacity: 0, y: 16, filter: "blur(6px)" }}
                          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                          exit={{ opacity: 0, y: -12, filter: "blur(6px)" }}
                          transition={{ duration: 0.45, ease: EASE }}
                          className="absolute inset-0 top-11 p-7"
                        >
                          <s.Visual />
                        </motion.div>
                      )
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Step({
  k,
  title,
  body,
  Visual,
  index,
  active,
  onActive,
}: (typeof steps)[number] & { index: number; active: boolean; onActive: (i: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-45% 0px -45% 0px" });
  const mobileRef = useRef<HTMLDivElement>(null);
  const mobileInView = useInView(mobileRef, { margin: "-10%" });
  useEffect(() => {
    if (inView) onActive(index);
  }, [inView, index, onActive]);

  return (
    <div ref={ref} className="border-t border-line py-10 lg:flex lg:min-h-[70vh] lg:flex-col lg:justify-center lg:border-t-0 lg:py-0">
      <Reveal>
        <div className={cn("transition-opacity duration-500 lg:opacity-30", active && "lg:opacity-100")}>
          <span className="font-mono text-[12px] text-signal">{k}</span>
          <h3 className="mt-3 text-[1.75rem] leading-[1.1] font-semibold tracking-[-0.035em] text-ink md:text-[2.125rem]">
            {title}
          </h3>
          <p className="mt-4 max-w-[44ch] text-[16px] leading-relaxed text-ink-3">{body}</p>
        </div>
      </Reveal>
      <div ref={mobileRef} className="mt-8 h-[480px] overflow-hidden rounded-2xl border border-line bg-card p-3 sm:p-6 lg:hidden">
        {mobileInView && <Visual />}
      </div>
    </div>
  );
}

/* ——— 01 · Crawl ——— */

const PAGES: { page: HelixPage; route: string; critical?: boolean }[] = [
  { page: "signup", route: "/signup", critical: true },
  { page: "onboarding", route: "/onboarding" },
  { page: "dashboard", route: "/acme" },
  { page: "projects", route: "/acme/projects" },
  { page: "issue", route: "/acme/issue/:id" },
  { page: "members", route: "/settings/members", critical: true },
  { page: "billing", route: "/settings/billing", critical: true },
  { page: "settings", route: "/settings/workspace" },
];

function Count({ to, delay }: { to: number; delay: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const c = animate(0, to, {
      duration: 3.2,
      delay,
      ease: [0.3, 0, 0.2, 1],
      onUpdate: (v) => (el.textContent = Math.round(v).toString()),
    });
    return () => c.stop();
  }, [to, delay]);
  return <span ref={ref}>0</span>;
}

function CrawlVisual() {
  const n = useLoop(9000);
  const url = "app.helix.so";
  return (
    <div key={n} className="flex h-full flex-col gap-4">
      <div className="flex items-center gap-2">
        <div className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-lg border border-line-strong bg-card px-3 font-mono text-[12.5px] shadow-[0_1px_2px_rgba(0,0,0,.04)]">
          <Globe className="size-3.5 shrink-0 text-ink-3" />
          <span className="text-ink-3">https://</span>
          <span className="text-ink">
            {url.split("").map((ch, i) => (
              <motion.span key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 + i * 0.05, duration: 0.01 }}>
                {ch}
              </motion.span>
            ))}
          </span>
        </div>
        <motion.div
          animate={{ scale: [1, 0.94, 1] }}
          transition={{ delay: 1, duration: 0.25 }}
          className="flex h-10 shrink-0 items-center gap-1.5 rounded-lg bg-ink px-3.5 text-[12.5px] font-medium text-paper"
        >
          Run agents <CornerDownLeft className="size-3.5 opacity-60" />
        </motion.div>
      </div>

      <div className="grid flex-1 grid-cols-3 content-start gap-2.5 sm:grid-cols-4 sm:gap-3">
        {PAGES.map((p, i) => (
          <motion.div
            key={p.route}
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: 1.4 + i * 0.32, duration: 0.5, ease: EASE }}
            className={cn(i >= 6 && "max-sm:hidden")}
          >
            <div
              className={cn(
                "relative overflow-hidden rounded-md border bg-white shadow-[0_6px_16px_-10px_rgba(21,19,15,.35)]",
                p.critical ? "border-signal/50 ring-2 ring-signal/15" : "border-line"
              )}
            >
              <Scaled width={1024} height={640}>
                <HelixScreen page={p.page} />
              </Scaled>
              <motion.div
                className="absolute inset-x-0 h-8 bg-gradient-to-b from-transparent via-signal/25 to-transparent"
                initial={{ top: "-30%" }}
                animate={{ top: "120%" }}
                transition={{ delay: 1.5 + i * 0.32, duration: 0.9, ease: "linear" }}
              />
            </div>
            <div className={cn("mt-1.5 truncate font-mono text-[9.5px]", p.critical ? "text-signal" : "text-ink-3")}>{p.route}</div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-3 divide-x divide-line rounded-lg border border-line bg-card">
        {(
          [
            ["Routes", 142],
            ["Forms", 38],
            ["Critical flows", 6],
          ] as const
        ).map(([l, v], i) => (
          <div key={l} className="px-3 py-3 sm:px-4">
            <div className="eyebrow truncate text-ink-3">{l}</div>
            <div className={cn("mt-1 text-[22px] font-semibold tracking-tight tabular-nums", i === 2 ? "text-signal" : "text-ink")}>
              <Count to={v} delay={1.4} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ——— 02 · Personas, running in parallel ——— */

const PERSONAS: {
  name: string;
  meta: string;
  page: HelixPage;
  greeting?: string;
  path: { left: string[]; top: string[] };
  actions: string[];
  bug?: string;
}[] = [
  {
    name: "First-timer",
    meta: "Chrome · en-US",
    page: "onboarding",
    path: { left: ["30%", "70%", "30%", "62%", "30%"], top: ["55%", "55%", "68%", "68%", "55%"] },
    actions: ["Reading nothing", "Clicking every option", "Skipping the tour"],
  },
  {
    name: "Admin in Tokyo",
    meta: "Safari · ja-JP",
    page: "dashboard",
    greeting: "おはようございます、Maya",
    path: { left: ["40%", "75%", "55%", "30%", "40%"], top: ["25%", "30%", "60%", "45%", "25%"] },
    actions: ["IME input in search", "Checking ¥ formatting", "Long strings in tables"],
  },
  {
    name: "Keyboard power user",
    meta: "Firefox · en-GB",
    page: "projects",
    path: { left: ["25%", "25%", "25%", "25%", "25%"], top: ["38%", "48%", "58%", "68%", "38%"] },
    actions: ["Tab, tab, enter", "⌘K → New project", "Escape mid-request"],
  },
  {
    name: "Impatient",
    meta: "Chrome · Android",
    page: "billing",
    path: { left: ["35%", "35%", "60%", "60%", "60%"], top: ["32%", "32%", "32%", "32%", "32%"] },
    actions: ["Double-clicking ‘Upgrade’", "Back button mid-payment", "Refreshing on submit"],
    bug: "Charged twice on double-click",
  },
];

function PersonaVisual() {
  const clock = useClock(12000, 1000);
  return (
    <div className="grid h-full grid-cols-1 grid-rows-4 gap-2.5 sm:grid-cols-2 sm:grid-rows-2 sm:gap-3">
      {PERSONAS.map((p, i) => {
        const failed = p.bug && clock > 6.5;
        const action = Math.floor(clock / 2.5) % p.actions.length;
        return (
          <div
            key={p.name}
            className={cn(
              "flex min-h-0 flex-col overflow-hidden rounded-lg border bg-white transition-colors duration-500",
              failed ? "border-fail/60 ring-2 ring-fail/15" : "border-line"
            )}
          >
            <div className="flex items-center gap-2 border-b border-line bg-paper-2/60 px-2.5 py-1.5">
              <span className={cn("size-1.5 rounded-full", failed ? "bg-fail" : "animate-pulse bg-signal")} />
              <span className="text-[11px] font-medium text-ink">{p.name}</span>
              <span className="ml-auto font-mono text-[9.5px] text-ink-3">{p.meta}</span>
            </div>
            <div className="relative min-h-0 flex-1 overflow-hidden">
              <Scaled width={1024} height={640}>
                <HelixScreen page={p.page} greeting={p.greeting} />
              </Scaled>
              <motion.div
                className="absolute z-10"
                initial={{ left: p.path.left[0], top: p.path.top[0] }}
                animate={p.path}
                transition={{ duration: 6 + i, repeat: Infinity, ease: "easeInOut" }}
              >
                <Cursor className="scale-75" />
              </motion.div>
              <AnimatePresence>
                {failed && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-x-2 bottom-2 z-20 rounded-md bg-fail px-2 py-1 text-[10.5px] font-medium text-white shadow-lg"
                  >
                    Bug · {p.bug}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <div className="flex items-center gap-1.5 border-t border-line px-2.5 py-1.5 font-mono text-[10px] text-ink-3">
              <Loader2 className="size-3 shrink-0 animate-spin" />
              <AnimatePresence mode="wait">
                <motion.span
                  key={action}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="truncate"
                >
                  {p.actions[action]}
                </motion.span>
              </AnimatePresence>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ——— 03 · Replay ——— */

const REPRO = [
  { at: 0, text: "Open Settings → Billing" },
  { at: 1.6, text: "Select Starter plan" },
  { at: 3.0, text: "Confirm downgrade" },
  { at: 4.4, text: "Upcoming invoice still $288.00" },
];
const NETWORK = [
  { at: 1.8, text: "GET  /api/billing/plans      200  84ms", err: false },
  { at: 3.2, text: "POST /api/billing/plan       200  212ms", err: false },
  { at: 4.5, text: "GET  /api/invoice/upcoming → 28800, expected 0", err: true },
];
const LEN = 6;

function ReplayVisual() {
  const t = useClock(9500, 1000);
  const play = Math.min(t, LEN);
  const failed = play >= 4.4;
  const reruns = t < 6.4 ? 0 : t < 7.1 ? 1 : t < 7.8 ? 2 : 3;

  return (
    <div className="grid h-full gap-3 sm:grid-cols-[1.35fr_1fr] sm:gap-4">
      <div className="flex min-h-0 flex-col">
        <div className={cn("relative overflow-hidden rounded-lg border bg-white transition-colors", failed ? "border-fail/60" : "border-line")}>
          <Scaled width={1024} height={640}>
            <HelixScreen page="billing" />
          </Scaled>
          <motion.div
            className="absolute z-10"
            initial={{ left: "55%", top: "70%" }}
            animate={{ left: ["55%", "30%", "30%", "62%", "62%"], top: ["70%", "36%", "36%", "52%", "52%"] }}
            transition={{ duration: LEN, times: [0, 0.25, 0.45, 0.7, 1], ease: "easeInOut", repeat: Infinity, repeatDelay: 3.5 }}
          >
            <Cursor className="scale-90" label="replay" />
          </motion.div>
          {failed && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute top-[4%] right-[3%] rounded bg-fail px-1.5 py-0.5 font-mono text-[9.5px] text-white"
            >
              ASSERTION FAILED
            </motion.div>
          )}
          <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-gradient-to-t from-black/60 to-transparent px-3 pt-6 pb-2">
            <Play className="size-3 fill-white text-white" />
            <div className="relative h-1 flex-1 rounded-full bg-white/30">
              <div className="h-full rounded-full bg-white" style={{ width: `${(play / LEN) * 100}%` }} />
              <span className="absolute top-1/2 size-2 -translate-y-1/2 rounded-full bg-fail" style={{ left: `${(4.4 / LEN) * 100}%` }} />
            </div>
            <span className="font-mono text-[9.5px] text-white tabular-nums">0:0{Math.floor(play)} / 0:06</span>
          </div>
        </div>

        <div className="mt-3 h-[104px] overflow-hidden rounded-lg border border-[#2a2824] bg-[#171613] p-3 font-mono text-[10.5px] leading-[1.75]">
          <div className="mb-1 flex items-center gap-1.5 text-white/40">
            <Terminal className="size-3" /> network
          </div>
          {NETWORK.filter((c) => play >= c.at).map((c) => (
            <motion.div
              key={c.text}
              initial={{ opacity: 0, x: -4 }}
              animate={{ opacity: 1, x: 0 }}
              className={cn("truncate whitespace-pre", c.err ? "text-[#ff8a8d]" : "text-white/60")}
            >
              {c.text}
            </motion.div>
          ))}
        </div>
      </div>

      <div className="flex min-h-0 flex-col gap-3 max-sm:hidden">
        <div className="rounded-lg border border-line bg-card p-4">
          <div className="font-mono text-[10px] text-ink-3">FEE-1291 · P1 · billing</div>
          <div className="mt-1.5 text-[14px] leading-snug font-medium tracking-tight text-ink">
            Downgrading to Starter keeps billing 12 seats
          </div>
          <ol className="mt-4 space-y-2">
            {REPRO.map((s, i) => {
              const on = play >= s.at;
              const current = on && (i === REPRO.length - 1 || play < REPRO[i + 1].at);
              return (
                <li key={s.text} className="flex items-center gap-2.5 text-[12px]">
                  <span
                    className={cn(
                      "grid size-5 shrink-0 place-items-center rounded-full border font-mono text-[9.5px] transition-colors",
                      i === 3 && on ? "border-fail bg-fail text-white" : on ? "border-ink bg-ink text-paper" : "border-line text-ink-3"
                    )}
                  >
                    {i + 1}
                  </span>
                  <span className={cn("transition-colors", current ? "font-medium text-ink" : on ? "text-ink-2" : "text-ink-3/60")}>
                    {s.text}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
        <div className="rounded-lg border border-line bg-card p-4">
          <div className="eyebrow text-ink-3">Clean-session replays</div>
          <div className="mt-3 flex gap-2">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className={cn(
                  "flex h-9 flex-1 items-center justify-center gap-1 rounded-md border font-mono text-[10.5px] transition-all duration-300",
                  reruns > i ? "border-fail/30 bg-fail/8 text-fail" : "border-line text-ink-3"
                )}
              >
                {reruns > i ? "reproduced" : <Loader2 className={cn("size-3", t > 6 && "animate-spin")} />}
              </div>
            ))}
          </div>
          <div className={cn("mt-3 text-[12px] transition-colors", reruns === 3 ? "font-medium text-ink" : "text-ink-3")}>
            {reruns === 3 ? "Confirmed 3 of 3. Paging #billing-oncall." : "Confirming before anyone is paged…"}
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {["video", "HAR", "console", "DOM", "cookies", "localStorage"].map((a) => (
            <span key={a} className="rounded border border-line bg-card px-1.5 py-0.5 font-mono text-[9.5px] text-ink-3">
              {a}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ——— 04 · Test ——— */

const TEST_LINES: [string, string][] = [
  ["c", "// generated from FEE-1291 · reproduced 3/3"],
  ["k", "test('downgrade stops seat billing', async ({ page }) => {"],
  ["p", "  await page.goto('/settings/billing')"],
  ["p", "  await page.getByRole('radio', { name: 'Starter' }).check()"],
  ["p", "  await page.getByRole('button', { name: 'Confirm' }).click()"],
  ["p", "  const invoice = await upcomingInvoice(page)"],
  ["a", "  expect(invoice.total).toBe(0)"],
  ["k", "})"],
];

const SUITE = [
  "invites › dedupe by email",
  "auth › reset after email change",
  "sso › okta first login",
  "projects › archive keeps issues",
  "i18n › ja-JP date formatting",
];

function TestVisual() {
  const n = useLoop(10000);
  return (
    <div key={n} className="grid h-full grid-rows-[auto_1fr] gap-4">
      <div className="overflow-hidden rounded-lg border border-[#2a2824] bg-[#171613] shadow-[0_20px_40px_-24px_rgba(0,0,0,.5)]">
        <div className="flex items-center gap-2 border-b border-white/8 px-3 py-2 font-mono text-[10.5px] text-white/45">
          <span className="text-white/80">billing-downgrade.spec.ts</span>
          <span className="ml-auto">tests/feena/</span>
        </div>
        <div className="overflow-hidden px-3 py-3 font-mono text-[10.5px] leading-[1.75] sm:px-4 sm:text-[11.5px]">
          {TEST_LINES.map(([k, line], i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, clipPath: "inset(0 100% 0 0)" }}
              animate={{ opacity: 1, clipPath: "inset(0 0% 0 0)" }}
              transition={{ delay: 0.2 + i * 0.3, duration: 0.35, ease: "linear" }}
              className={cn(
                "flex gap-4 truncate whitespace-pre",
                k === "c" && "text-white/35",
                k === "k" && "text-[#c4a7ff]",
                k === "p" && "text-[#cfc9bd]",
                k === "a" && "text-[#7ee2a8]"
              )}
            >
              <span className="w-4 shrink-0 text-right text-white/20">{i + 1}</span>
              {line}
            </motion.div>
          ))}
        </div>
      </div>

      <div className="flex min-h-0 flex-col overflow-hidden rounded-lg border border-line bg-card">
        <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
          <span className="text-[12.5px] font-medium text-ink">Regression suite · every PR</span>
          <span className="font-mono text-[11px] text-ink-3 tabular-nums">
            <Swap from="1,284" to="1,285" at={3.2} /> tests
          </span>
        </div>
        <div className="h-0.5 bg-paper-2">
          <motion.div
            className="h-full bg-pass"
            initial={{ width: 0 }}
            animate={{ width: "100%" }}
            transition={{ delay: 3, duration: 4, ease: "easeInOut" }}
          />
        </div>
        <div className="divide-y divide-line overflow-hidden">
          <motion.div
            initial={{ opacity: 0, height: 0, backgroundColor: "rgba(42,69,255,.08)" }}
            animate={{ opacity: 1, height: "auto", backgroundColor: "rgba(42,69,255,0)" }}
            transition={{ delay: 3.2, duration: 1.4, ease: EASE }}
            className="flex items-center gap-3 px-4 py-2"
          >
            <Pass delay={3.8} />
            <span className="truncate font-mono text-[11.5px] text-ink">billing › downgrade stops seat billing</span>
            <span className="ml-auto rounded bg-signal-soft px-1.5 py-px font-mono text-[9.5px] text-signal">new</span>
          </motion.div>
          {SUITE.map((s, i) => (
            <div key={s} className="flex items-center gap-3 px-4 py-2">
              <Pass delay={3.4 + i * 0.5} />
              <span className="truncate font-mono text-[11.5px] text-ink-2">{s}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Swap({ from, to, at }: { from: string; to: string; at: number }) {
  const [v, setV] = useState(from);
  useEffect(() => {
    const t = setTimeout(() => setV(to), at * 1000);
    return () => clearTimeout(t);
  }, [to, at]);
  return (
    <AnimatePresence mode="wait">
      <motion.span key={v} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} className="inline-block">
        {v}
      </motion.span>
    </AnimatePresence>
  );
}

function Pass({ delay }: { delay: number }) {
  return (
    <span className="relative grid size-4 shrink-0 place-items-center">
      <motion.span
        className="absolute inset-0 rounded-full border-[1.5px] border-line-strong border-t-ink-3"
        initial={{ opacity: 1, rotate: 0 }}
        animate={{ opacity: 0, rotate: 720 }}
        transition={{ rotate: { duration: delay, ease: "linear" }, opacity: { delay, duration: 0.1 } }}
      />
      <motion.span
        className="grid size-4 place-items-center rounded-full bg-pass/15 text-pass"
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay, type: "spring", stiffness: 400, damping: 20 }}
      >
        <Check className="size-2.5" strokeWidth={3} />
      </motion.span>
    </span>
  );
}
