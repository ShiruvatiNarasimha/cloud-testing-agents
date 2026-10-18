"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { GitBranch, Play, ShieldCheck, Timer, Webhook } from "lucide-react";
import { cn } from "@/lib/utils";
import { HelixMobile, HelixScreen, Scaled } from "./helix";
import { EASE, Reveal, SectionHeading, useLoop } from "./primitives";

export function Platform() {
  return (
    <section id="platform" className="py-24 md:py-36">
      <div className="container-page">
        <SectionHeading
          eyebrow="Platform"
          title="Infrastructure that tests like production runs."
          body="Real browsers, real devices, real networks, and every artifact you need to fix what breaks."
        />

        <div className="mt-14 grid gap-3 md:grid-cols-3">
          <Card className="md:col-span-2" media="h-[300px]" title="Every surface your users touch" body="Desktop, tablet, iOS and Android. Real devices, not emulators pretending.">
            <Devices />
          </Card>
          <Card media="h-[300px]" title="Run from anywhere" body="Traffic exits from 30 regions, so geo-pricing, data residency and localized flows test for real.">
            <Globe />
          </Card>
          <Card title="Observe everything" body="Video, console, network and DOM snapshots, synced to every step.">
            <Waterfall />
          </Card>
          <Card title="Trigger on anything" body="Pull requests, deploys, schedules, or a single API call.">
            <Triggers />
          </Card>
          <Card title="Secure by default" body="SOC 2 Type II. Isolated, ephemeral sessions. Your data never trains anything.">
            <Security />
          </Card>
          <Card className="md:col-span-3" media="h-[120px]" title="Fits the stack you already have" body="Bugs land where your team already works. Tests export as plain Playwright if you ever leave.">
            <Integrations />
          </Card>
        </div>
      </div>
    </section>
  );
}

function Card({
  title,
  body,
  children,
  className,
  media = "h-[230px]",
}: {
  title: string;
  body: string;
  children: React.ReactNode;
  className?: string;
  media?: string;
}) {
  return (
    <Reveal
      className={cn(
        "group flex flex-col overflow-hidden rounded-2xl border border-line bg-card transition-shadow duration-500 hover:shadow-[0_30px_60px_-40px_rgba(21,19,15,.35)]",
        className
      )}
    >
      <div className={cn("relative flex items-center justify-center overflow-hidden border-b border-line bg-paper-2/50", media)}>
        <div className="bg-dots absolute inset-0 opacity-40" />
        <div className="relative h-full w-full">{children}</div>
      </div>
      <div className="p-6">
        <h3 className="text-[16px] font-medium tracking-tight text-ink">{title}</h3>
        <p className="mt-1.5 text-[14px] leading-relaxed text-ink-3">{body}</p>
      </div>
    </Reveal>
  );
}

/* ——— Devices: the real app on every form factor ——— */

function Scan({ delay = 0 }: { delay?: number }) {
  return (
    <motion.div
      className="pointer-events-none absolute inset-x-0 z-10 h-10 bg-gradient-to-b from-transparent via-signal/15 to-transparent"
      initial={{ top: "-20%" }}
      animate={{ top: ["-20%", "110%"] }}
      transition={{ duration: 2.6, repeat: Infinity, repeatDelay: 1.2, delay, ease: "linear" }}
    />
  );
}

function Devices() {
  return (
    <div className="flex h-full items-end justify-center gap-4 px-6 pt-8 pb-5 lg:gap-6">
      {/* laptop */}
      <div className="w-[270px] shrink-0 max-sm:hidden">
        <div className="relative overflow-hidden rounded-t-[10px] border-[5px] border-b-0 border-[#1f1e1c] bg-white">
          <Scaled width={1024} height={640}>
            <HelixScreen page="dashboard" />
          </Scaled>
          <Scan />
        </div>
        <div className="h-2.5 rounded-b-md bg-gradient-to-b from-[#d9d4c9] to-[#bfb9ac]" />
        <div className="mx-auto mt-1.5 text-center font-mono text-[9.5px] text-ink-3">Chrome · macOS · 1440</div>
      </div>
      {/* tablet */}
      <div className="w-[164px] shrink-0">
        <div className="relative overflow-hidden rounded-[12px] border-[6px] border-[#1f1e1c] bg-white">
          <Scaled width={1024} height={640}>
            <HelixScreen page="projects" />
          </Scaled>
          <Scan delay={0.5} />
        </div>
        <div className="mt-1.5 text-center font-mono text-[9.5px] text-ink-3">iPad · Safari</div>
      </div>
      {/* phones */}
      {[
        { label: "iPhone 16", greeting: "Good morning, Maya" },
        { label: "Pixel 9", greeting: "おはようございます、Maya" },
      ].map((p, i) => (
        <div key={p.label} className={cn("w-[76px] shrink-0", i === 1 && "max-sm:hidden")}>
          <div className="relative overflow-hidden rounded-[16px] border-[4px] border-[#1f1e1c] bg-white">
            <span className="absolute top-1 left-1/2 z-10 h-1.5 w-6 -translate-x-1/2 rounded-full bg-[#1f1e1c]" />
            <Scaled width={390} height={780}>
              <HelixMobile greeting={p.greeting} />
            </Scaled>
            <Scan delay={1 + i * 0.4} />
          </div>
          <div className="mt-1.5 text-center font-mono text-[9.5px] text-ink-3">{p.label}</div>
        </div>
      ))}
    </div>
  );
}

/* ——— Globe: rotating dotted earth with live regions ——— */

const LAND: [number, number, number, number][] = [
  [-100, 45, 30, 18], [-86, 24, 11, 9], [-42, 72, 12, 8], [-150, 63, 13, 7], [-75, 55, 14, 10],
  [-60, -12, 16, 18], [-68, -38, 7, 13],
  [12, 50, 16, 9], [20, 63, 8, 7], [-4, 40, 6, 5],
  [20, 6, 19, 20], [15, 23, 24, 9], [27, -25, 9, 9],
  [90, 52, 46, 17], [78, 23, 11, 10], [104, 18, 10, 11], [45, 28, 11, 9], [138, 37, 3, 7], [118, 33, 12, 9],
  [134, -25, 16, 11], [115, -3, 13, 4], [172, -42, 3, 6],
];
const REGIONS: [string, number, number][] = [
  ["iad", -77, 39], ["pdx", -122, 45], ["gru", -46, -23], ["dub", -6, 53], ["fra", 8, 50],
  ["bom", 73, 19], ["nrt", 140, 36], ["syd", 151, -34], ["sin", 104, 1], ["jnb", 28, -26],
];

function isLand(lon: number, lat: number) {
  return LAND.some(([x, y, rx, ry]) => ((lon - x) / rx) ** 2 + ((lat - y) / ry) ** 2 <= 1);
}

function Globe() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const inView = useInView(wrap);
  const [active, setActive] = useState("fra");
  const activeRef = useRef(active);
  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    if (!inView) return;
    const t = setInterval(() => setActive(REGIONS[Math.floor(Math.random() * REGIONS.length)][0]), 1400);
    return () => clearInterval(t);
  }, [inView]);

  useEffect(() => {
    const c = canvas.current;
    if (!c || !inView) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const dots: [number, number][] = [];
    for (let lat = -60; lat <= 80; lat += 2.5)
      for (let lon = -180; lon < 180; lon += 2.5 / Math.max(0.35, Math.cos((lat * Math.PI) / 180)))
        if (isLand(lon, lat)) dots.push([lon, lat]);

    const tilt = (18 * Math.PI) / 180;
    let raf = 0;
    const start = performance.now();
    const draw = (now: number) => {
      const dpr = window.devicePixelRatio || 1;
      const w = c.clientWidth;
      const h = c.clientHeight;
      if (c.width !== w * dpr) {
        c.width = w * dpr;
        c.height = h * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const R = Math.min(w, h) * 0.42;
      const cx = w / 2;
      const cy = h / 2 + 6;
      const rot = ((now - start) / 1000) * 12;

      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(251,249,244,1)";
      ctx.fill();
      ctx.strokeStyle = "rgba(21,19,15,.12)";
      ctx.stroke();

      const project = (lon: number, lat: number) => {
        const l = ((lon + rot) * Math.PI) / 180;
        const p = (lat * Math.PI) / 180;
        const x = Math.cos(p) * Math.sin(l);
        const y0 = Math.sin(p);
        const z0 = Math.cos(p) * Math.cos(l);
        const y = y0 * Math.cos(tilt) - z0 * Math.sin(tilt);
        const z = y0 * Math.sin(tilt) + z0 * Math.cos(tilt);
        return { x: cx + R * x, y: cy - R * y, z };
      };

      for (const [lon, lat] of dots) {
        const p = project(lon, lat);
        if (p.z <= 0) continue;
        ctx.fillStyle = `rgba(21,19,15,${0.12 + p.z * 0.5})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }

      const pulse = ((now - start) % 1600) / 1600;
      for (const [code, lon, lat] of REGIONS) {
        const p = project(lon, lat);
        if (p.z <= 0.05) continue;
        const on = code === activeRef.current;
        ctx.fillStyle = `rgba(42,69,255,${on ? 0.25 * (1 - pulse) : 0.12})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, on ? 4 + pulse * 14 : 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#2a45ff";
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        ctx.fill();
        if (on && p.z > 0.3) {
          ctx.font = "10px var(--font-geist-mono), ui-monospace, monospace";
          ctx.fillStyle = "rgba(21,19,15,.9)";
          ctx.fillText(code, p.x + 6, p.y - 5);
        }
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [inView]);

  return (
    <div ref={wrap} className="relative h-full w-full">
      <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
      <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-line bg-card px-2.5 py-1 font-mono text-[10px] text-ink-2 shadow-sm">
        <span className="size-1.5 rounded-full bg-pass" />
        exit IP · {active}
      </div>
    </div>
  );
}

/* ——— Observability: a looping devtools waterfall ——— */

const NET = [
  { n: "billing", s: 0, w: 18, c: "bg-ink/70", code: "200" },
  { n: "app.js", s: 14, w: 26, c: "bg-signal/70", code: "200" },
  { n: "styles.css", s: 16, w: 12, c: "bg-signal/40", code: "200" },
  { n: "/api/plans", s: 42, w: 14, c: "bg-ink/50", code: "200" },
  { n: "/api/seats", s: 58, w: 12, c: "bg-ink/50", code: "200" },
  { n: "/api/upgrade", s: 72, w: 22, c: "bg-fail", code: "409" },
];

function Waterfall() {
  const n = useLoop(6500);
  return (
    <div key={n} className="flex h-full items-center justify-center px-6">
      <div className="w-full max-w-[290px] overflow-hidden rounded-lg border border-line bg-card shadow-sm">
        <div className="flex gap-3 border-b border-line px-3 py-1.5 font-mono text-[10px] text-ink-3">
          <span className="text-ink">Network</span>
          <span>Console</span>
          <span>DOM</span>
          <span className="ml-auto">step 4/6</span>
        </div>
        <div className="space-y-1.5 p-3">
          {NET.map((r, i) => (
            <div key={r.n} className="flex items-center gap-2">
              <span className={cn("w-[68px] truncate font-mono text-[10px]", r.code === "409" ? "text-fail" : "text-ink-3")}>{r.n}</span>
              <div className="relative h-2 flex-1">
                <motion.span
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ delay: 0.2 + i * 0.25, duration: 0.45, ease: EASE }}
                  style={{ left: `${r.s}%`, width: `${r.w}%` }}
                  className={cn("absolute inset-y-0 origin-left rounded-full", r.c)}
                />
              </div>
              <span className={cn("w-6 text-right font-mono text-[9.5px]", r.code === "409" ? "text-fail" : "text-ink-3")}>{r.code}</span>
            </div>
          ))}
        </div>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.8 }}
          className="border-t border-line bg-fail/5 px-3 py-1.5 font-mono text-[10px] text-fail"
        >
          409 Conflict · seat count changed during checkout
        </motion.div>
      </div>
    </div>
  );
}

/* ——— Triggers ——— */

const RUNS = [
  { Icon: GitBranch, text: "PR #2291 opened", sub: "18 journeys" },
  { Icon: Play, text: "Deploy v4.18 to prod", sub: "20 journeys · 5 regions" },
  { Icon: Timer, text: "Nightly · 03:00 UTC", sub: "412 journeys" },
  { Icon: Webhook, text: "POST /v1/runs", sub: "suite: billing" },
];

function Triggers() {
  const n = useLoop(1800);
  const r = RUNS[n % RUNS.length];
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 px-6">
      <div className="w-full max-w-[260px] overflow-hidden rounded-lg border border-[#2a2824] bg-[#171613] font-mono text-[10.5px] leading-[1.7]">
        <div className="border-b border-white/8 px-3 py-1.5 text-white/40">.github/workflows/feena.yml</div>
        <div className="px-3 py-2">
          <div className="text-[#c4a7ff]">on:</div>
          <div className="text-white/70">&nbsp;&nbsp;pull_request:</div>
          <div className="text-white/70">&nbsp;&nbsp;deployment_status:</div>
          <div className="text-white/70">
            &nbsp;&nbsp;schedule: <span className="text-[#9fd8a8]">&quot;0 3 * * *&quot;</span>
          </div>
          <div className="text-white/45">
            - uses: <span className="text-white/80">feena/run@v2</span>
          </div>
        </div>
      </div>
      <div className="relative h-11 w-full max-w-[260px]">
        <AnimatePresence mode="popLayout">
          <motion.div
            key={n}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.35, ease: EASE }}
            className="absolute inset-0 flex items-center gap-2.5 rounded-lg border border-line bg-card px-3 shadow-sm"
          >
            <r.Icon className="size-3.5 text-signal" />
            <div className="min-w-0">
              <div className="truncate text-[11.5px] font-medium text-ink">{r.text}</div>
              <div className="font-mono text-[9.5px] text-ink-3">{r.sub}</div>
            </div>
            <span className="ml-auto rounded-full bg-signal-soft px-1.5 py-px font-mono text-[9px] text-signal">run started</span>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

function Security() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4">
      <div className="relative grid size-16 place-items-center rounded-2xl border border-line bg-card shadow-[0_10px_30px_-15px_rgba(21,19,15,.3)]">
        <motion.span
          className="absolute inset-0 rounded-2xl border border-pass/40"
          animate={{ scale: [1, 1.35], opacity: [0.8, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeOut" }}
        />
        <ShieldCheck className="size-7 text-ink" strokeWidth={1.5} />
      </div>
      <div className="flex flex-wrap justify-center gap-1.5 px-6">
        {["SOC 2 Type II", "GDPR", "SSO / SAML", "Data residency", "Ephemeral VMs"].map((t) => (
          <span key={t} className="rounded-md border border-line bg-card px-2 py-1 font-mono text-[10px] text-ink-2">
            {t}
          </span>
        ))}
      </div>
    </div>
  );
}

const tools = ["GitHub", "GitLab", "Linear", "Jira", "Slack", "PagerDuty", "Vercel", "Netlify", "CircleCI", "Buildkite", "Sentry", "Datadog", "Playwright", "Microsoft Teams"];

function Integrations() {
  return (
    <div className="mask-fade-x flex h-full items-center overflow-hidden">
      <div className="flex w-max animate-marquee gap-2 [--marquee-duration:40s] group-hover:[animation-play-state:paused]">
        {[...tools, ...tools].map((t, i) => (
          <span key={i} className="rounded-lg border border-line bg-card px-4 py-2.5 text-[13.5px] font-medium tracking-tight whitespace-nowrap text-ink-2">
            {t}
          </span>
        ))}
      </div>
    </div>
  );
}
