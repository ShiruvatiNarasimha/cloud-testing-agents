"use client";

import { useEffect, useRef, useState } from "react";
import { Tabs } from "@base-ui/react/tabs";
import {
  AnimatePresence,
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  type AnimationPlaybackControls,
} from "motion/react";
import { Check, GitMerge, GitPullRequest, Hash, Loader2, Lock, Rocket, Route, ShieldAlert, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { HelixScreen, Scaled } from "./helix";
import { EASE, Eyebrow, Reveal, useClock, useLoop } from "./primitives";

const DURATION = 9000;
const JOURNEY = "billing/upgrade-plan";

/* One journey, followed from the PR that broke it to the 3 a.m. page that saved it. */
const stages = [
  {
    id: "pr",
    label: "Pull request",
    stamp: "Tue 10:42",
    when: "On every PR",
    Icon: GitPullRequest,
    title: "Catch it in review, not in production.",
    body: "Feena runs the journeys your diff touches against the preview deploy and posts what broke, with a replay, before a reviewer opens the PR.",
    stat: ["4m 12s", "median time to result"],
    Visual: PRVisual,
  },
  {
    id: "release",
    label: "Release",
    stamp: "Thu 16:05",
    when: "Before you ship",
    Icon: GitMerge,
    title: "Full regression in minutes, not days.",
    body: "Every browser, device and locale in parallel. The regression pass that took your team a week finishes before the release notes do.",
    stat: ["412", "journeys in parallel"],
    Visual: MatrixVisual,
  },
  {
    id: "deploy",
    label: "Deploy",
    stamp: "Thu 16:31",
    when: "The moment it's live",
    Icon: Rocket,
    title: "Know the release is good, in production.",
    body: "As soon as you deploy, agents walk your revenue-critical flows in every region and confirm they still work end to end.",
    stat: ["84s", "to verify 5 regions"],
    Visual: DeployVisual,
  },
  {
    id: "prod",
    label: "Production",
    stamp: "Sat 03:14",
    when: "Around the clock",
    Icon: ShieldAlert,
    title: "Find drift before your customers do.",
    body: "Third-party scripts change. Feature flags flip. Feena keeps exploring production 24/7 and pages you only when a failure reproduces.",
    stat: ["0", "false pages last quarter"],
    Visual: MonitorVisual,
  },
];

/* The journey's history. `at` is when an entry lands within its own stage (s). */
const RECORD: { s: number; at: number; t: string; text: string; tone: "pass" | "fail" }[] = [
  { s: 0, at: 2.9, t: "Tue 10:42", text: "Caught on PR #2291. Pro upgrade kept the 10-seat cap", tone: "fail" },
  { s: 0, at: 6.1, t: "Tue 11:20", text: "Fix merged. Saved as a regression test", tone: "pass" },
  { s: 1, at: 3.2, t: "Thu 16:12", text: "Passed on all 42 browser and locale configs", tone: "pass" },
  { s: 2, at: 2.5, t: "Thu 16:32", text: "Verified in 5 regions after deploy", tone: "pass" },
  { s: 3, at: 2.9, t: "Sat 03:14", text: "Checkout script drift in eu-west-1. Paged on-call", tone: "fail" },
];

export function Lifecycle() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-20%" });
  // panels remount on first sight, so the visual, record and timer start together
  const seen = useInView(ref, { margin: "-20%", once: true });
  const reduce = useReducedMotion();
  const progress = useMotionValue(0);
  const playback = useRef<AnimationPlaybackControls | null>(null);
  const pausedRef = useRef(paused);

  const go = (i: number) => {
    progress.jump(0);
    setIndex(i);
  };

  // each stage's progress bar is the timer: when it fills, the next stage starts
  useEffect(() => {
    if (!inView || reduce) return;
    const c = animate(progress, 1, {
      duration: ((1 - progress.get()) * DURATION) / 1000,
      ease: "linear",
      onComplete: () => {
        progress.jump(0);
        setIndex((i) => (i + 1) % stages.length);
      },
    });
    if (pausedRef.current) c.pause();
    playback.current = c;
    return () => c.stop();
  }, [index, inView, reduce, progress]);

  useEffect(() => {
    pausedRef.current = paused;
    if (paused) playback.current?.pause();
    else playback.current?.play();
  }, [paused]);

  return (
    <section className="border-t border-line py-24 md:py-36">
      <div className="container-page">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-16">
          <div>
            <Reveal>
              <Eyebrow>Across the lifecycle</Eyebrow>
            </Reveal>
            <Reveal delay={0.05}>
              <h2 className="mt-5 max-w-[16ch] text-balance text-[2.25rem] leading-[1.02] font-semibold tracking-[-0.04em] text-ink md:text-[3.25rem]">
                One set of agents for every stage of shipping.
              </h2>
            </Reveal>
          </div>
          <Reveal delay={0.1}>
            <p className="max-w-[42ch] text-pretty text-[1.0625rem] leading-relaxed text-ink-3">
              The agent that finds a bug on a Tuesday PR guards that flow on
              launch day and watches it at 3 a.m. Follow one journey through
              all four.
            </p>
          </Reveal>
        </div>

        <Reveal delay={0.1}>
          <div
            ref={ref}
            onPointerEnter={() => setPaused(true)}
            onPointerLeave={() => setPaused(false)}
            className="mt-14 md:mt-20"
          >
            <Tabs.Root value={stages[index].id} onValueChange={(v) => go(stages.findIndex((s) => s.id === v))}>
              {/* the timeline: one progress bar per stage, like a story */}
              <Tabs.List className="grid grid-cols-4 gap-2.5 md:gap-6">
                {stages.map((s, i) => {
                  const on = i === index;
                  return (
                    <Tabs.Tab
                      key={s.id}
                      value={s.id}
                      className="group min-w-0 cursor-pointer pb-1 text-left outline-none focus-visible:[&>span:first-child]:ring-2 focus-visible:[&>span:first-child]:ring-signal/40"
                    >
                      <span className="relative block h-[3px] overflow-hidden rounded-full bg-line-strong/60">
                        <motion.span
                          className={cn("absolute inset-0 origin-left rounded-full", on ? "bg-signal" : "bg-ink")}
                          style={{ scaleX: on ? (reduce ? 1 : progress) : i < index ? 1 : 0 }}
                        />
                      </span>
                      <span
                        className={cn(
                          "mt-4 flex items-center gap-1.5 font-mono text-[10.5px] tracking-[0.04em] uppercase transition-colors",
                          on ? "text-signal" : "text-ink-3",
                        )}
                      >
                        <s.Icon className="size-3.5 shrink-0" strokeWidth={1.8} />
                        <span className="hidden truncate sm:inline">{s.stamp}</span>
                      </span>
                      <span
                        className={cn(
                          "mt-1.5 block truncate text-[13px] font-medium tracking-tight transition-colors sm:text-[15px]",
                          on ? "text-ink" : "text-ink-3 group-hover:text-ink-2",
                        )}
                      >
                        {s.label}
                      </span>
                    </Tabs.Tab>
                  );
                })}
              </Tabs.List>

              {stages.map((s, i) => (
                <Tabs.Panel key={s.id} value={s.id} className="mt-8 outline-none md:mt-10">
                  {/* mobile reads copy → product → record; desktop pins the record under the copy */}
                  <div
                    key={String(seen)}
                    className="grid overflow-hidden rounded-2xl border border-line bg-card shadow-[0_40px_80px_-60px_rgba(21,19,15,.4)] lg:min-h-[600px] lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] lg:grid-rows-[auto_1fr]"
                  >
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.5, ease: EASE }}
                      className="p-7 md:p-10 lg:col-start-1 lg:row-start-1"
                    >
                      <div className="eyebrow text-signal">{s.when}</div>
                      <h3 className="mt-4 text-balance text-[1.75rem] leading-[1.08] font-semibold tracking-[-0.035em] text-ink md:text-[2.125rem]">
                        {s.title}
                      </h3>
                      <p className="mt-4 text-[15.5px] leading-relaxed text-pretty text-ink-3">{s.body}</p>
                      <div className="mt-6 flex items-baseline gap-2.5">
                        <span className="text-[1.75rem] leading-none font-semibold tracking-[-0.045em] text-ink tabular-nums">
                          {s.stat[0]}
                        </span>
                        <span className="text-[13px] text-ink-3">{s.stat[1]}</span>
                      </div>
                    </motion.div>

                    <div className="relative flex min-w-0 flex-col border-t border-line bg-paper-2/60 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:border-t-0 lg:border-l">
                      <div className="relative z-[1] flex h-11 shrink-0 items-center gap-2 border-b border-line bg-card/70 px-4 font-mono text-[11px]">
                        <Route className="size-3.5 text-ink-3" />
                        <span className="text-ink-3">journey</span>
                        <span className="truncate text-ink">{JOURNEY}</span>
                        <span className="ml-auto rounded-md bg-signal px-1.5 py-0.5 text-[10px] text-white">agent-07</span>
                      </div>
                      <div className="relative flex flex-1 items-center justify-center p-4 md:p-10">
                        <div className="bg-dots absolute inset-0 opacity-40" />
                        <div className="relative w-full min-w-0">
                          <s.Visual />
                        </div>
                      </div>
                    </div>

                    <JourneyRecord stage={i} />
                  </div>
                </Tabs.Panel>
              ))}
            </Tabs.Root>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* The same journey's history, filling in as it moves through the lifecycle. */
function JourneyRecord({ stage }: { stage: number }) {
  return (
    <div className="p-7 max-lg:border-t max-lg:border-line md:p-10 lg:col-start-1 lg:row-start-2 lg:self-end lg:pt-0">
      <div className="lg:border-t lg:border-line lg:pt-6">
        <div className="flex items-center justify-between font-mono text-[10.5px] text-ink-3">
          <span className="tracking-[0.04em] uppercase">Journey record</span>
          <span>{JOURNEY}</span>
        </div>
        <ol className="relative mt-4 space-y-3">
          <span className="absolute top-1.5 bottom-1.5 left-[3.5px] w-px bg-line" />
          {RECORD.map((r) => {
            const past = r.s < stage;
            const live = r.s === stage;
            return (
              <motion.li
                key={r.t}
                initial={past ? false : { opacity: 0.32 }}
                animate={{ opacity: past || live ? 1 : 0.32 }}
                transition={{ duration: 0.5, delay: live ? r.at : 0, ease: EASE }}
                className="relative flex gap-3.5 text-[12.5px] leading-snug"
              >
                <motion.span
                  initial={past ? false : { backgroundColor: "#cfc7b6", scale: 1 }}
                  animate={{
                    backgroundColor: past || live ? (r.tone === "fail" ? "#e5484d" : "#1f8a5b") : "#cfc7b6",
                    scale: live ? [1, 1.6, 1] : 1,
                  }}
                  transition={{ duration: 0.5, delay: live ? r.at : 0, ease: EASE }}
                  className="relative mt-[5px] size-2 shrink-0 rounded-full ring-4 ring-card"
                />
                <span className="w-[68px] shrink-0 font-mono text-[10.5px] leading-[18px] text-ink-3">{r.t}</span>
                <span className="min-w-0 text-ink-2">{r.text}</span>
              </motion.li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

/* ——— Pull request: checks resolve, Feena blocks the merge, the fix goes green ——— */

function PRVisual() {
  const t = useClock(DURATION, 1000);
  const fixed = t >= 6.1;
  const checks = [
    { name: "ci / build", at: 0.6, ok: true, dur: "1m 02s" },
    { name: "ci / unit-tests", at: 1.2, ok: true, dur: "2m 31s" },
    { name: "feena / invite-journeys", at: 2.1, ok: true, dur: "3m 48s" },
    { name: "feena / billing-journeys", at: 2.9, ok: fixed, dur: "re-run · 3m 51s" },
  ];
  const blocked = t >= 2.9 && !fixed;
  return (
    <div className="mx-auto max-w-[520px] overflow-hidden rounded-xl border border-line bg-card shadow-[0_24px_48px_-28px_rgba(21,19,15,.4)]">
      <div className="border-b border-line px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="flex shrink-0 items-center gap-1 rounded-full bg-pass px-2 py-0.5 text-[10.5px] font-medium text-white">
            <GitPullRequest className="size-3" /> Open
          </span>
          <span className="truncate text-[13px] font-medium text-ink">Move seat billing to usage service</span>
          <span className="ml-auto shrink-0 font-mono text-[11px] text-ink-3">#2291</span>
        </div>
        <div className="mt-1.5 font-mono text-[10.5px] text-ink-3">daniel wants to merge 14 commits into main</div>
      </div>
      <div className="divide-y divide-line">
        {checks.map((c) => {
          const done = t >= c.at;
          return (
            <div key={c.name} className="flex items-center gap-2.5 px-4 py-2.5">
              <span className="grid size-4 shrink-0 place-items-center">
                {!done ? (
                  <Loader2 className="size-3.5 animate-spin text-warn" />
                ) : (
                  <motion.span
                    key={String(c.ok)}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className={cn(
                      "grid size-4 place-items-center rounded-full",
                      c.ok ? "bg-pass/15 text-pass" : "bg-fail/15 text-fail",
                    )}
                  >
                    {c.ok ? <Check className="size-2.5" strokeWidth={3} /> : <X className="size-2.5" strokeWidth={3} />}
                  </motion.span>
                )}
              </span>
              <span className="truncate font-mono text-[11.5px] text-ink-2">{c.name}</span>
              <span className={cn("ml-auto shrink-0 text-[11px]", done && !c.ok ? "text-fail" : "text-ink-3")}>
                {!done ? "in progress" : c.ok ? c.dur : "1 journey failed"}
              </span>
            </div>
          );
        })}
      </div>
      <AnimatePresence>
        {t >= 3.4 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            transition={{ duration: 0.5, ease: EASE }}
            className="overflow-hidden"
          >
            <div className="m-3 flex gap-3 rounded-lg border border-line bg-paper/60 p-3">
              <div className="hidden w-[132px] shrink-0 overflow-hidden rounded border border-line bg-white sm:block">
                <Scaled width={1024} height={640}>
                  <HelixScreen page="billing" />
                </Scaled>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] text-ink-3">
                  <span className="font-medium text-ink">feena</span> bot · {JOURNEY}
                </div>
                <p className="mt-1 text-[12.5px] leading-snug text-ink-2">
                  Upgrading Acme to Pro charges for Pro but keeps the 10-seat Starter cap.
                </p>
                <span className="mt-1 inline-block text-[11.5px] text-signal">Watch 0:06 replay →</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <div
        className={cn(
          "flex items-center gap-2 border-t border-line px-4 py-2.5 text-[12px] font-medium transition-colors duration-500",
          blocked ? "bg-fail/5 text-fail" : fixed ? "bg-pass/5 text-pass" : "text-ink-3",
        )}
      >
        {blocked ? (
          <Lock className="size-3.5" />
        ) : fixed ? (
          <Check className="size-3.5" strokeWidth={2.5} />
        ) : (
          <Loader2 className="size-3.5 animate-spin" />
        )}
        {blocked
          ? "Merging is blocked by feena / billing-journeys"
          : fixed
            ? "Fixed in a1f3c9e · journey added to the regression suite"
            : "Waiting for checks…"}
      </div>
    </div>
  );
}

/* ——— Release: browsers × locales filling in parallel ——— */

const ROWS = ["Chrome", "Safari", "Firefox", "Edge", "iOS", "Android"];
const COLS = ["en-US", "de-DE", "ja-JP", "pt-BR", "ar-SA", "fr-FR", "hi-IN"];
const FAILING = new Set(["Safari-ja-JP", "Android-ar-SA"]);

function MatrixVisual() {
  const n = useLoop(DURATION);
  const t = useClock(DURATION, 1000);
  const secs = Math.min(408, Math.round((t / 3) * 408));
  return (
    <div key={n} className="mx-auto max-w-[540px]">
      <div className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-line bg-card px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          {t < 3 ? (
            <Loader2 className="size-4 shrink-0 animate-spin text-signal" />
          ) : (
            <Check className="size-4 shrink-0 text-pass" strokeWidth={2.5} />
          )}
          <span className="truncate text-[12.5px] font-medium text-ink">release/4.18 · full regression</span>
        </div>
        <span className="shrink-0 font-mono text-[13px] font-medium text-ink tabular-nums">
          {Math.floor(secs / 60)}m {String(secs % 60).padStart(2, "0")}s
        </span>
      </div>
      <div className="grid grid-cols-[50px_repeat(7,minmax(0,1fr))] gap-1 sm:grid-cols-[58px_repeat(7,minmax(0,1fr))] sm:gap-1.5">
        <span />
        {COLS.map((c) => (
          <span key={c} className="truncate text-center font-mono text-[8.5px] text-ink-3 sm:text-[9px]">
            {c}
          </span>
        ))}
        {ROWS.map((r, ri) => (
          <MatrixRow key={r} r={r} ri={ri} />
        ))}
      </div>
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 3.2, duration: 0.5, ease: EASE }}
        className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-lg border border-line bg-card px-4 py-3 text-[12px]"
      >
        <span className="flex items-center gap-1.5 text-ink-2">
          <Check className="size-3.5 text-pass" strokeWidth={2.5} />
          <span className="font-mono text-[11px] text-ink">{JOURNEY}</span> 42/42
        </span>
        <span className="font-mono text-[10.5px] text-ink-3">2 locale bugs filed · was 4 days by hand</span>
      </motion.div>
    </div>
  );
}

function MatrixRow({ r, ri }: { r: string; ri: number }) {
  return (
    <>
      <span className="self-center truncate font-mono text-[10px] text-ink-2 sm:text-[10.5px]">{r}</span>
      {COLS.map((c, ci) => {
        const bad = FAILING.has(`${r}-${c}`);
        const d = 0.15 + (ri * 7 + ci) * 0.045 + (ci % 3) * 0.1;
        return (
          <span key={c} className="relative h-7 overflow-hidden rounded-md bg-paper-3 sm:h-8">
            <motion.span
              className="absolute inset-0 bg-signal/25"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              style={{ originX: 0 }}
              transition={{ delay: d, duration: 0.5, ease: "linear" }}
            />
            <motion.span
              className={cn("absolute inset-0 grid place-items-center", bad ? "bg-fail text-white" : "bg-ink text-paper")}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: d + 0.5, duration: 0.25 }}
            >
              {bad ? <X className="size-3" strokeWidth={3} /> : <Check className="size-3 opacity-70" strokeWidth={3} />}
            </motion.span>
          </span>
        );
      })}
    </>
  );
}

/* ——— Deploy: critical journeys checked region by region ——— */

const REGIONS = [
  { r: "us-east-1", city: "Virginia" },
  { r: "us-west-2", city: "Oregon" },
  { r: "eu-west-1", city: "Dublin" },
  { r: "ap-northeast-1", city: "Tokyo" },
  { r: "sa-east-1", city: "São Paulo" },
];
const CRITICAL = ["Sign-up", "SSO", "Invite", "Upgrade"];
const OURS = 3;
const COL = "grid grid-cols-[minmax(0,1fr)_repeat(4,44px)] sm:grid-cols-[minmax(0,1fr)_repeat(4,52px)]";

function DeployVisual() {
  const n = useLoop(DURATION);
  return (
    <div key={n} className="mx-auto max-w-[540px] overflow-hidden rounded-xl border border-line bg-card shadow-[0_24px_48px_-28px_rgba(21,19,15,.4)]">
      <div className="flex items-center gap-2 border-b border-line px-4 py-3">
        <Rocket className="size-4 shrink-0 text-signal" />
        <span className="truncate text-[13px] font-medium text-ink">helix-web v4.18.0 → production</span>
        <span className="ml-auto hidden shrink-0 font-mono text-[10.5px] text-ink-3 sm:inline">deployed 16:31:07</span>
      </div>
      <div className="relative px-4">
        {/* the journey we're following, highlighted down its column */}
        <span className="absolute top-0 right-4 bottom-0 w-[44px] bg-signal/[0.06] sm:w-[52px]" />
        <div className={cn(COL, "relative items-center pt-3 pb-1 font-mono text-[9.5px] text-ink-3")}>
          <span>region</span>
          {CRITICAL.map((j, ji) => (
            <span key={j} className={cn("text-center", ji === OURS && "text-signal")}>
              {j}
            </span>
          ))}
        </div>
        <div className="relative divide-y divide-line">
          {REGIONS.map((x, i) => (
            <div key={x.r} className={cn(COL, "items-center py-2.5")}>
              <span className="min-w-0">
                <span className="block truncate font-mono text-[11px] text-ink">{x.r}</span>
                <span className="text-[10.5px] text-ink-3">{x.city}</span>
              </span>
              {CRITICAL.map((j, ji) => {
                const d = 0.3 + i * 0.3 + ji * 0.18;
                return (
                  <span key={j} className="relative grid h-6 place-items-center">
                    <motion.span
                      className="absolute"
                      initial={{ opacity: 1 }}
                      animate={{ opacity: 0 }}
                      transition={{ delay: d, duration: 0.1 }}
                    >
                      <Loader2 className="size-3.5 animate-spin text-ink-3/60" />
                    </motion.span>
                    <motion.span
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: d, type: "spring", stiffness: 420, damping: 22 }}
                      className="grid size-5 place-items-center rounded-full bg-pass/15 text-pass"
                    >
                      <Check className="size-3" strokeWidth={3} />
                    </motion.span>
                  </span>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2.4 }}
        className="flex items-center justify-between gap-3 border-t border-line bg-pass/5 px-4 py-2.5 text-[12px]"
      >
        <span className="font-medium text-pass">20 of 20 critical journeys healthy</span>
        <span className="shrink-0 font-mono text-[10.5px] text-ink-3">finished in 84s</span>
      </motion.div>
    </div>
  );
}

/* ——— Production: the journey's success rate, until a third party breaks it ——— */

const BARS = 60;
const STEP = 300;
const INCIDENT = BARS + 7; // first failing sample lands ~2.1s in

function MonitorVisual() {
  const offset = Math.floor(useClock(DURATION, STEP));
  const down = offset + BARS - 1 >= INCIDENT;
  return (
    <div className="mx-auto max-w-[540px] space-y-3">
      <div className="rounded-xl border border-line bg-card p-4 shadow-[0_24px_48px_-28px_rgba(21,19,15,.4)]">
        <div className="flex items-center justify-between gap-3">
          <span className="flex min-w-0 items-center gap-2 text-[12.5px] font-medium text-ink">
            <span className="relative flex size-2 shrink-0">
              <span className={cn("absolute inline-flex size-full animate-ping rounded-full", down ? "bg-fail/60" : "bg-pass/60")} />
              <span className={cn("relative inline-flex size-2 rounded-full", down ? "bg-fail" : "bg-pass")} />
            </span>
            <span className="truncate">Production · upgrade-plan</span>
          </span>
          <span className="shrink-0 font-mono text-[10.5px] text-ink-3">every 60s · 30 regions</span>
        </div>
        <div className="mt-4 flex h-20 items-end gap-[2px] sm:gap-[3px]">
          {Array.from({ length: BARS }, (_, i) => {
            const k = i + offset;
            const bad = k >= INCIDENT;
            const h = bad ? 14 + ((k * 13) % 10) : 70 + ((k * 37) % 26);
            return (
              <span
                key={i}
                className={cn("flex-1 rounded-[2px] transition-[height] duration-300", bad ? "bg-fail" : "bg-ink/75")}
                style={{ height: `${h}%` }}
              />
            );
          })}
        </div>
        <div className="mt-2 flex justify-between font-mono text-[9.5px] text-ink-3">
          <span>02:14</span>
          <span>02:44</span>
          <span>now</span>
        </div>
      </div>

      <AnimatePresence>
        {offset + BARS - 1 >= INCIDENT + 2 && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: EASE }}
            className="rounded-xl border border-line bg-card p-4 shadow-[0_24px_48px_-28px_rgba(21,19,15,.4)]"
          >
            <div className="flex items-center gap-2 text-[11.5px] text-ink-3">
              <Hash className="size-3.5" />
              <span className="font-medium text-ink">billing-oncall</span>
              <span className="ml-auto font-mono text-[10px]">Sat 03:14</span>
            </div>
            <div className="mt-3 flex gap-3">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-ink text-[13px] font-semibold text-paper">f</span>
              <div className="min-w-0">
                <div className="text-[12.5px]">
                  <span className="font-semibold text-ink">Feena</span>{" "}
                  <span className="rounded bg-paper-2 px-1 font-mono text-[9.5px] text-ink-3">APP</span>
                </div>
                <p className="mt-1 text-[12.5px] leading-snug text-ink-2">
                  <span className="font-medium text-fail">Upgrade to Pro is failing in eu-west-1</span> since 03:12. The
                  payment provider&apos;s checkout script stopped loading after their 03:10 release. Reproduced on 3 clean
                  sessions.
                </p>
                <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px]">
                  <span className="rounded-md border border-line px-2 py-1 text-ink-2">Watch replay</span>
                  <span className="rounded-md border border-line px-2 py-1 text-ink-2">Open FEE-1298</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
