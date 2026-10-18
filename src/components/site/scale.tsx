"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { Bug, Check, Loader2, Mail } from "lucide-react";
import { cn } from "@/lib/utils";
import { HelixScreen, Scaled, type HelixPage } from "./helix";
import { Cursor, EASE, Eyebrow, Reveal } from "./primitives";

/* ——— Built for scale: one release, 1,056 live sessions in six regions ——— */

const REGIONS = [
  { code: "iad", city: "Virginia" },
  { code: "fra", city: "Frankfurt" },
  { code: "nrt", city: "Tokyo" },
  { code: "gru", city: "São Paulo" },
  { code: "bom", city: "Mumbai" },
  { code: "syd", city: "Sydney" },
];
const COLS = 16;
const PER_RACK = COLS * 11;
const TOTAL = PER_RACK * REGIONS.length;

type Status = 0 | 1 | 2 | 3; // booting, running, passed, bug

type Failure = {
  rack: number;
  cell: number;
  device: string;
  locale: string;
  page: HelixPage;
  greeting?: string;
  title: string;
  ticket: string;
  step: string;
  box?: { left: string; top: string; width: string; height: string };
  cursor: { left: string; top: string };
};

const FAILURES: Failure[] = [
  {
    rack: 2,
    cell: 87,
    device: "Safari 18 · macOS",
    locale: "ja-JP",
    page: "billing",
    title: "Invoice dates render as ‘Invalid Date’",
    ticket: "FEE-1287",
    step: "Billing → Invoices",
    box: { left: "19.5%", top: "41%", width: "77.5%", height: "25%" },
    cursor: { left: "58%", top: "50%" },
  },
  {
    rack: 1,
    cell: 140,
    device: "Firefox 131 · Windows",
    locale: "de-DE",
    page: "billing",
    title: "Plan price shows €24.00 instead of 24,00 €",
    ticket: "FEE-1289",
    step: "Billing → Plans",
    box: { left: "19.5%", top: "21.5%", width: "77.5%", height: "18%" },
    cursor: { left: "47%", top: "30%" },
  },
  {
    rack: 3,
    cell: 38,
    device: "Edge 131 · Windows",
    locale: "pt-BR",
    page: "members",
    title: "Role menu closes before ‘Admin’ can be picked",
    ticket: "FEE-1293",
    step: "Members → Change role",
    cursor: { left: "74%", top: "44%" },
  },
  {
    rack: 4,
    cell: 121,
    device: "Chrome 131 · Windows",
    locale: "hi-IN",
    page: "dashboard",
    greeting: "सुप्रभात, Maya",
    title: "SSO redirect loops after the second login",
    ticket: "FEE-1295",
    step: "Okta SSO → Home",
    cursor: { left: "44%", top: "34%" },
  },
];

const at = (f: Failure) => f.rack * PER_RACK + f.cell;
const sessionId = (f: Failure) => `${REGIONS[f.rack].code}-${String(at(f)).padStart(4, "0")}`;

/* Deterministic first frame (it prerenders), then the fleet comes alive in view. */
function seed(): Status[] {
  const cells = Array.from({ length: TOTAL }, (_, i): Status => {
    const h = ((i * 2654435761) % 1000) / 10;
    return h < 6 ? 0 : h < 66 ? 1 : 2;
  });
  cells[at(FAILURES[0])] = 3;
  return cells;
}

/* Running sessions carry the light; finished ones recede to a quiet green so the
   eye goes to activity, and to the one red cell. */
const RUNNING_SHADES = ["bg-signal-glow/35", "bg-signal-glow/50", "bg-signal-glow/65", "bg-signal-glow/80", "bg-signal-glow"];
const cellClass = (s: Status, i: number) =>
  s === 0
    ? "bg-white/[0.06]"
    : s === 1
      ? RUNNING_SHADES[(i * 7 + (i >> 4)) % 5]
      : s === 2
        ? "bg-pass-glow/[0.17]"
        : "bg-fail-glow";

export function Scale() {
  return (
    <section id="scale" data-nav="dark" className="relative overflow-hidden bg-night py-24 text-[#f2efe8] md:py-36">
      {/* container-edge hairlines as in the hero, and the one signal bloom, behind the console */}
      <div aria-hidden className="pointer-events-none absolute inset-0 hidden md:block">
        <div className="mx-auto h-full max-w-[1200px] border-x border-white/[0.06]" />
      </div>
      <div
        aria-hidden
        className="pointer-events-none absolute top-[420px] left-1/2 h-[520px] w-[min(1000px,100%)] -translate-x-1/2 rounded-full bg-signal/[0.18] blur-[140px]"
      />

      <div className="container-page relative">
        <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:items-end lg:gap-10">
          <div>
            <Reveal>
              <Eyebrow className="text-white/45">Built for scale</Eyebrow>
            </Reveal>
            <Reveal delay={0.05}>
              <h2 className="mt-5 max-w-[15ch] text-balance text-[2.25rem] leading-[1.02] font-semibold tracking-[-0.045em] md:text-[3.5rem]">
                A thousand real users, in parallel, in minutes.
              </h2>
            </Reveal>
          </div>
          <Reveal delay={0.1}>
            <p className="max-w-[46ch] text-pretty text-[1.0625rem] leading-relaxed text-white/50">
              Every agent gets its own isolated browser or real device, a real screen, and a network exit in the
              country you choose. Spin up in under two seconds. Tear down without a trace.
            </p>
          </Reveal>
        </div>

        <Reveal delay={0.15}>
          <FleetConsole />
        </Reveal>

        <div className="mt-14 grid grid-cols-2 border-y border-white/[0.08] md:mt-16 md:grid-cols-4">
          {[
            ["< 2s", "cold start per session"],
            ["1,000+", "concurrent sessions per run"],
            ["30", "regions with real exit IPs"],
            ["40+", "browser, device and OS targets"],
          ].map(([n, l], i) => (
            <Reveal
              key={l}
              delay={0.05 * i}
              className={cn(
                "py-7 md:px-8",
                i % 2 === 1 && "border-l border-white/[0.08] pl-6",
                i >= 2 && "border-t border-white/[0.08] md:border-t-0",
                i === 2 && "md:border-l",
                i === 0 && "md:pl-0",
              )}
            >
              <div className="text-[2rem] font-semibold tracking-[-0.04em] tabular-nums md:text-[2.5rem]">{n}</div>
              <div className="mt-1 text-[13px] text-white/45">{l}</div>
            </Reveal>
          ))}
        </div>

        <Reliability />
      </div>
    </section>
  );
}

function FleetConsole() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-15%" });
  const [cells, setCells] = useState<Status[]>(seed);
  const [f, setF] = useState(0);
  const [bugs, setBugs] = useState(1);
  const [passed, setPassed] = useState(18240);
  const [secs, setSecs] = useState(151);
  const live = useRef({ cells, f });

  useEffect(() => {
    if (!inView) return;
    let k = 0;
    const id = setInterval(() => {
      k++;
      const s = live.current;
      let done = 0;
      const next = s.cells.map((c): Status => {
        if (c === 3) return 3;
        const r = Math.random();
        if (c === 0) return r < 0.3 ? 1 : 0;
        if (c === 1) {
          if (r < 0.045) {
            done++;
            return 2;
          }
          return 1;
        }
        return r < 0.035 ? 0 : 2;
      });
      // every ~5.6s a new bug surfaces somewhere in the fleet, and the old session recycles
      if (k % 16 === 0) {
        next[at(FAILURES[s.f])] = 0;
        s.f = (s.f + 1) % FAILURES.length;
        next[at(FAILURES[s.f])] = 3;
        setF(s.f);
        setBugs((b) => b + 1);
      }
      s.cells = next;
      setCells(next);
      setPassed((p) => p + done);
    }, 350);
    const clock = setInterval(() => setSecs((v) => v + 1), 1000);
    return () => {
      clearInterval(id);
      clearInterval(clock);
    };
  }, [inView]);

  const running = cells.reduce<number>((n, c) => n + (c === 1 ? 1 : 0), 0);
  const failure = FAILURES[f];

  return (
    <div
      ref={ref}
      className="mt-14 overflow-hidden rounded-2xl border border-white/[0.09] bg-night-2/85 shadow-[0_1px_0_rgba(255,255,255,.05)_inset,0_50px_120px_-50px_rgba(0,0,0,.9)] backdrop-blur-sm md:mt-20"
    >
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-white/[0.08] px-4 py-3 font-mono text-[11px] text-white/45 md:px-5">
        <span className="flex items-center gap-2 text-white/85">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-signal-glow/60" />
            <span className="relative inline-flex size-2 rounded-full bg-signal-glow" />
          </span>
          release/4.18 · full regression
        </span>
        <span className="hidden lg:inline">{TOTAL.toLocaleString("en-US")} sessions · 6 regions</span>
        <span className="flex items-center gap-4 tabular-nums sm:ml-auto md:gap-5">
          <Count tone="bg-signal-glow" n={running} label="running" />
          <Count tone="bg-pass-glow" n={passed} label="passed" />
          <Count tone="bg-fail-glow" n={bugs} label="bugs" />
          <span className="hidden text-white/70 sm:inline">
            {Math.floor(secs / 60)}m {String(secs % 60).padStart(2, "0")}s
          </span>
        </span>
      </div>

      <div className="grid lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="p-4 md:p-6">
          <div className="grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-3 md:gap-x-6 md:gap-y-7">
            {REGIONS.map((r, ri) => (
              <Rack
                key={r.code}
                code={r.code}
                city={r.city}
                cells={cells.slice(ri * PER_RACK, (ri + 1) * PER_RACK)}
                tag={failure.rack === ri ? { cell: failure.cell, id: sessionId(failure) } : null}
              />
            ))}
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/[0.06] pt-4 font-mono text-[10.5px] text-white/40">
            {[
              ["bg-white/[0.12]", "booting"],
              ["bg-signal-glow/80", "running"],
              ["bg-pass-glow/40", "passed"],
              ["bg-fail-glow", "bug"],
            ].map(([c, l]) => (
              <span key={l} className="flex items-center gap-1.5">
                <span className={cn("size-2 rounded-[2px]", c)} />
                {l}
              </span>
            ))}
            <span className="w-full text-white/30 sm:ml-auto sm:w-auto">cold start p50 1.4s · teardown 0.3s</span>
          </div>
        </div>
        <Focus failure={failure} />
      </div>
    </div>
  );
}

function Count({ tone, n, label }: { tone: string; n: number; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={cn("size-1.5 rounded-full", tone)} />
      <span className="text-white/85">{n.toLocaleString("en-US")}</span>
      <span className="hidden sm:inline">{label}</span>
    </span>
  );
}

function Rack({
  code,
  city,
  cells,
  tag,
}: {
  code: string;
  city: string;
  cells: Status[];
  tag: { cell: number; id: string } | null;
}) {
  const running = cells.reduce<number>((n, c) => n + (c === 1 ? 1 : 0), 0);
  return (
    <div className="min-w-0">
      <div className="mb-2.5 flex items-baseline justify-between gap-2 font-mono text-[10.5px]">
        <span className="truncate">
          <span className="text-white/85">{code}</span> <span className="text-white/35">{city}</span>
        </span>
        <span className="text-white/35 tabular-nums">{running}</span>
      </div>
      <div className="grid gap-[2px]" style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))` }}>
        {cells.map((s, i) => (
          <span
            key={i}
            className={cn("relative aspect-square rounded-[1.5px] transition-colors duration-700", cellClass(s, i))}
          >
            {tag?.cell === i && s === 3 && (
              <>
                <span className="absolute -inset-[3px] animate-ping rounded-[3px] border border-fail-glow/80 [animation-duration:1.6s]" />
                <motion.span
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, ease: EASE }}
                  className={cn(
                    "absolute bottom-[calc(100%+6px)] z-10 rounded bg-fail-glow px-1.5 py-px font-mono text-[9px] font-medium whitespace-nowrap text-night",
                    i % COLS < 4 ? "left-0" : i % COLS > 11 ? "right-0" : "left-1/2 -translate-x-1/2",
                  )}
                  style={{ boxShadow: "0 6px 20px -4px rgba(255,97,102,.6)" }}
                >
                  BUG · {tag.id}
                </motion.span>
              </>
            )}
          </span>
        ))}
      </div>
    </div>
  );
}

/* The session behind the red cell: the real app, the agent, and the filed bug. */
function Focus({ failure: f }: { failure: Failure }) {
  const id = sessionId(f);
  return (
    <div className="flex min-w-0 flex-col border-t border-white/[0.08] bg-night/50 p-4 md:p-6 lg:border-t-0 lg:border-l">
      <div className="flex items-center justify-between font-mono text-[10.5px] text-white/40">
        <span className="tracking-[0.06em] uppercase">Focused session</span>
        <span className="flex items-center gap-1.5 rounded-full bg-fail-glow/15 px-2 py-0.5 text-fail-glow">
          <span className="size-1.5 rounded-full bg-fail-glow" /> bug found
        </span>
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={id}
          initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={{ opacity: 0, y: -6, filter: "blur(4px)" }}
          transition={{ duration: 0.4, ease: EASE }}
          className="mt-4 flex flex-1 flex-col"
        >
          <div className="font-mono text-[14px] text-white">{id}</div>
          <dl className="mt-3 grid grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)_minmax(0,1fr)] gap-3 font-mono text-[10.5px]">
            {[
              ["device", f.device],
              ["locale", f.locale],
              ["exit", REGIONS[f.rack].city],
            ].map(([k, v]) => (
              <div key={k} className="min-w-0">
                <dt className="text-white/35">{k}</dt>
                <dd className="mt-0.5 truncate text-white/80">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-4 overflow-hidden rounded-lg border border-white/10 bg-white">
            <div className="relative">
              <Scaled width={1024} height={640}>
                <HelixScreen page={f.page} greeting={f.greeting} />
              </Scaled>
              {f.box && (
                <motion.div
                  initial={{ opacity: 0, scale: 1.04 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.35, duration: 0.35, ease: EASE }}
                  className="absolute rounded-[3px] border-[1.5px] border-dashed border-fail bg-fail/[0.04]"
                  style={f.box}
                />
              )}
              <motion.div
                className="absolute"
                initial={{ left: "62%", top: "78%" }}
                animate={f.cursor}
                transition={{ duration: 0.7, ease: [0.45, 0, 0.2, 1] }}
              >
                <Cursor label={`agent-${(at(f) % 900) + 100}`} />
              </motion.div>
            </div>
          </div>
          <div className="mt-4 rounded-lg border border-white/[0.08] bg-night-3/60 p-3.5">
            <div className="flex items-center gap-2 font-mono text-[10.5px] text-white/45">
              <Bug className="size-3.5 text-fail-glow" />
              {f.ticket}
              <span className="ml-auto truncate">{f.step}</span>
            </div>
            <div className="mt-1.5 text-[13.5px] leading-snug font-medium text-white">{f.title}</div>
            <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[10px] text-white/45">
              <span className="text-pass-glow">reproduced 3/3</span>
              <span>ticket filed</span>
              <span>test written</span>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/* ——— Built for reliability: the obstacles real SaaS throws at a user ——— */

const OBSTACLES = [
  { id: "otp", label: "Read 2FA code from the test inbox" },
  { id: "cookie", label: "Accepted cookie consent" },
  { id: "tour", label: "Skipped the product tour" },
  { id: "slow", label: "Waited out a 2.4s slow load" },
  { id: "modal", label: "Closed a feature-flagged ‘What's new’" },
] as const;

const CURSOR: Record<string, { left: string; top: string }> = {
  otp: { left: "62%", top: "64%" },
  cookie: { left: "86%", top: "90%" },
  tour: { left: "38%", top: "47%" },
  slow: { left: "60%", top: "55%" },
  modal: { left: "71%", top: "30%" },
  done: { left: "47%", top: "40%" },
};

function Reliability() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-20%" });
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!inView) return;
    const t = setInterval(() => setStep((s) => (s + 1) % (OBSTACLES.length + 2)), 1900);
    return () => clearInterval(t);
  }, [inView]);

  const current: string =
    step < OBSTACLES.length ? OBSTACLES[step].id : step === OBSTACLES.length ? "done" : "rest";
  const handled = (i: number) => step > i;

  return (
    <div ref={ref} className="mt-28 grid items-center gap-12 md:mt-40 lg:grid-cols-[0.9fr_1.2fr] lg:gap-20">
      <div>
        <Reveal>
          <Eyebrow className="text-white/45">Built for reliability</Eyebrow>
        </Reveal>
        <Reveal delay={0.05}>
          <h3 className="mt-5 max-w-[16ch] text-[2rem] leading-[1.05] font-semibold tracking-[-0.04em] md:text-[2.75rem]">
            Real-world friction in. Zero flaky tests out.
          </h3>
        </Reveal>
        <Reveal delay={0.1}>
          <p className="mt-5 max-w-[46ch] text-[1.0625rem] leading-relaxed text-white/50">
            2FA prompts, consent walls, product tours, slow loads, feature flags. Scripted tests break on every one
            of them. Feena&apos;s agents get through them the way a person would, and only report what&apos;s
            actually broken.
          </p>
        </Reveal>
        <div className="mt-8 space-y-3">
          {OBSTACLES.map((o, i) => (
            <div key={o.id} className="flex items-center gap-3 text-[14px]">
              <span
                className={cn(
                  "grid size-5 place-items-center rounded-full border transition-all duration-300",
                  handled(i)
                    ? "border-pass-glow/30 bg-pass-glow/15 text-pass-glow"
                    : current === o.id
                      ? "border-white/40 text-white"
                      : "border-white/15 text-transparent"
                )}
              >
                {current === o.id && !handled(i) ? <Loader2 className="size-3 animate-spin" /> : <Check className="size-3" strokeWidth={3} />}
              </span>
              <span className={cn("transition-colors duration-300", handled(i) ? "text-white/85" : current === o.id ? "text-white" : "text-white/35")}>
                {o.label}
              </span>
            </div>
          ))}
          <div className="flex items-center gap-3 border-t border-white/10 pt-3 text-[14px]">
            <span
              className={cn(
                "grid size-5 place-items-center rounded-full transition-all duration-300",
                step >= OBSTACLES.length ? "bg-pass-glow text-night" : "border border-white/15 text-transparent"
              )}
            >
              <Check className="size-3" strokeWidth={3} />
            </span>
            <span className={cn("font-medium transition-colors", step >= OBSTACLES.length ? "text-white" : "text-white/35")}>
              Upgrade journey completed · 0 false failures
            </span>
          </div>
        </div>
      </div>

      <Reveal delay={0.1}>
        <div className="overflow-hidden rounded-xl border border-white/10 bg-night-2 shadow-2xl">
          <div className="flex h-8 items-center gap-2 border-b border-white/[0.08] px-3">
            <div className="flex gap-1.5">
              {[0, 1, 2].map((i) => (
                <span key={i} className="size-2.5 rounded-full bg-white/15" />
              ))}
            </div>
            <span className="mx-auto font-mono text-[10.5px] text-white/40">app.helix.so/acme/settings/billing</span>
          </div>
          <div className="relative bg-white">
            <Scaled width={1024} height={640}>
              <HelixScreen page="billing" />
            </Scaled>

            {/* slow load skeleton */}
            <AnimatePresence>
              {current === "slow" && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-y-0 right-0 left-[18%] space-y-3 bg-white p-[3%] pt-[8%]"
                >
                  <div className="h-[5%] w-1/4 animate-pulse rounded bg-black/8" />
                  <div className="grid h-[24%] grid-cols-3 gap-3">
                    {[0, 1, 2].map((i) => (
                      <div key={i} className="animate-pulse rounded-lg bg-black/6" />
                    ))}
                  </div>
                  <div className="h-[40%] animate-pulse rounded-lg bg-black/5" />
                  <div className="absolute top-[3%] right-[3%] flex items-center gap-1.5 rounded-md bg-[#2a45ff] px-2 py-1 font-mono text-[10px] text-white">
                    <Loader2 className="size-3 animate-spin" /> waiting for network idle
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* 2FA */}
            <AnimatePresence>
              {current === "otp" && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 grid place-items-center bg-[#fafaf9]"
                >
                  <div className="w-[56%] rounded-xl border border-black/[0.08] bg-white p-[4%] text-center shadow-sm">
                    <div className="text-[14px] font-semibold text-[#18181b]">Two-factor authentication</div>
                    <div className="mt-1 text-[11px] text-[#71717a]">Enter the 6-digit code sent to maya@acme.com</div>
                    <div className="mt-4 flex justify-center gap-1.5">
                      {"482913".split("").map((d, i) => (
                        <motion.span
                          key={i}
                          className="grid size-8 place-items-center rounded-md border border-black/15 font-mono text-[14px] text-[#18181b]"
                          initial={{ color: "rgba(0,0,0,0)" }}
                          animate={{ color: "#18181b" }}
                          transition={{ delay: 0.5 + i * 0.12 }}
                        >
                          {d}
                        </motion.span>
                      ))}
                    </div>
                    <div className="mt-3 inline-flex items-center gap-1 rounded-full bg-[#2a45ff]/10 px-2 py-0.5 font-mono text-[9.5px] text-[#2a45ff]">
                      <Mail className="size-3" /> read from qa+maya@feena.inbox
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* product tour */}
            <AnimatePresence>
              {current === "tour" && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.3, ease: EASE }}
                  className="absolute top-[30%] left-[19%] w-[36%] rounded-lg bg-[#18181b] p-3 text-white shadow-xl"
                >
                  <span className="absolute top-3 -left-1.5 size-3 rotate-45 bg-[#18181b]" />
                  <div className="text-[12px] font-semibold">New: usage-based seats</div>
                  <div className="mt-1 text-[10.5px] leading-snug text-white/60">Take a 2-minute tour of the new billing page.</div>
                  <div className="mt-2.5 flex justify-between text-[10.5px]">
                    <span className="text-white/60">Skip tour</span>
                    <span className="rounded bg-white px-2 py-0.5 text-[#18181b]">Start</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* what's new modal */}
            <AnimatePresence>
              {current === "modal" && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 grid place-items-center bg-black/25">
                  <motion.div
                    initial={{ y: 10, scale: 0.96 }}
                    animate={{ y: 0, scale: 1 }}
                    className="relative w-[46%] rounded-xl bg-white p-4 shadow-2xl"
                  >
                    <span className="absolute top-2.5 right-3 text-[12px] text-[#a1a1aa]">✕</span>
                    <div className="h-16 rounded-md bg-[linear-gradient(135deg,#f3e8e2,#e9e4f5)]" />
                    <div className="mt-3 text-[13px] font-semibold text-[#18181b]">What&apos;s new in Helix</div>
                    <div className="mt-1 text-[10.5px] text-[#71717a]">Cycles now roll over automatically.</div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* cookie banner */}
            <AnimatePresence>
              {current === "cookie" && (
                <motion.div
                  initial={{ y: "100%" }}
                  animate={{ y: 0 }}
                  exit={{ y: "100%" }}
                  transition={{ duration: 0.4, ease: EASE }}
                  className="absolute inset-x-0 bottom-0 flex items-center gap-3 border-t border-black/[0.08] bg-white px-4 py-3"
                >
                  <div className="flex-1 text-[11px] leading-snug text-[#52525b]">We use cookies for analytics and to keep you signed in.</div>
                  <span className="rounded-md border border-black/10 px-2.5 py-1 text-[10.5px] text-[#18181b]">Manage</span>
                  <span className="rounded-md bg-[#18181b] px-2.5 py-1 text-[10.5px] text-white">Accept all</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* done */}
            <AnimatePresence>
              {current === "done" && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="absolute top-[3%] left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-[#1f8a5b] px-3 py-1 text-[11px] font-medium text-white shadow-lg"
                >
                  <Check className="size-3.5" strokeWidth={3} /> Upgraded to Business
                </motion.div>
              )}
            </AnimatePresence>

            <motion.div
              className="absolute z-10"
              initial={{ left: "50%", top: "70%" }}
              animate={CURSOR[current] ?? { left: "50%", top: "70%" }}
              transition={{ duration: 0.65, ease: [0.45, 0, 0.2, 1] }}
            >
              <Cursor label="agent-112" />
            </motion.div>
          </div>
        </div>
      </Reveal>
    </div>
  );
}
