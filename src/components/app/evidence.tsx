"use client";

import { memo, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertTriangle,
  Ban,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Pause,
  Play,
  Radio,
  VideoOff,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { BROWSERS, PERSONAS, REGIONS } from "@/lib/feena/catalog";
import { clockMs, dateTime } from "@/lib/feena/format";
import type { AgentPlan, NetworkCall, Run, ScreenSpec, TargetPage } from "@/lib/feena/types";
import { CopyButton, Segmented, Shot } from "./bits";
import type { Brand } from "./target-screen";

export const PAGE_ROUTE: Record<TargetPage, string> = {
  landing: "/",
  login: "/login",
  signup: "/signup",
  onboarding: "/onboarding",
  dashboard: "/acme",
  projects: "/acme/projects",
  issue: "/acme/issue/HLX-482",
  members: "/settings/members",
  billing: "/settings/billing",
  checkout: "/settings/billing/checkout",
  settings: "/settings/workspace",
  search: "/search",
};

export function download(name: string, content: string, mime = "text/plain") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function harFor(agent: AgentPlan, run: Run) {
  const start = run.createdAt + agent.startAt;
  return JSON.stringify(
    {
      log: {
        version: "1.2",
        creator: { name: "Feena", version: "2026.10.2" },
        browser: { name: agent.browser.split(" ")[0], version: agent.browser.split(" ")[1] },
        pages: [{ startedDateTime: new Date(start).toISOString(), id: agent.sessionId, title: agent.journey.name, pageTimings: {} }],
        entries: agent.network.map((n) => ({
          pageref: agent.sessionId,
          startedDateTime: new Date(start + n.at).toISOString(),
          time: n.ms,
          request: {
            method: n.method,
            url: `https://${run.host}${n.url}`,
            httpVersion: "HTTP/2",
            headers: [
              { name: "x-feena-run", value: run.id },
              { name: "x-feena-agent", value: agent.id },
            ],
            queryString: [],
            cookies: [],
            headersSize: -1,
            bodySize: -1,
          },
          response: { status: n.status, statusText: n.status >= 500 ? "Internal Server Error" : n.status >= 400 ? "Unprocessable Entity" : "OK", httpVersion: "HTTP/2", headers: [], cookies: [], content: { size: 0, mimeType: n.type === "document" ? "text/html" : "application/json" }, redirectURL: "", headersSize: -1, bodySize: -1 },
          cache: {},
          timings: { send: 1, wait: Math.max(1, n.ms - 6), receive: 5 },
          _feenaNote: n.note,
        })),
      },
    },
    null,
    2,
  );
}

export function consoleText(agent: AgentPlan) {
  return agent.console.map((c) => `[${clockMs(c.at)}] ${c.level.toUpperCase().padEnd(5)} ${c.source ? `${c.source}: ` : ""}${c.text}`).join("\n");
}

/* ——— Player ——— */

export function EvidencePlayer({
  agent,
  brand,
  host,
  index,
  onIndex,
  liveIndex,
  className,
}: {
  agent: AgentPlan;
  brand: Brand;
  host: string;
  index: number;
  onIndex: (i: number) => void;
  liveIndex?: number | null; // set while the agent is still running
  className?: string;
}) {
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<"1" | "2" | "4">("2");
  const steps = agent.steps;
  const step = steps[Math.max(0, Math.min(index, steps.length - 1))];
  const maxIndex = liveIndex ?? steps.length - 1;
  const total = steps[steps.length - 1].at + steps[steps.length - 1].dur;
  const live = liveIndex !== undefined && liveIndex !== null;

  useEffect(() => {
    if (!playing) return;
    if (index >= maxIndex) {
      const t = setTimeout(() => setPlaying(false), 0);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => onIndex(index + 1), step.dur / Number(speed));
    return () => clearTimeout(t);
  }, [playing, index, maxIndex, step.dur, speed, onIndex]);

  const failIdx = steps.findIndex((s) => s.status === "fail" || s.status === "blocked");
  const route = PAGE_ROUTE[step.screen.page];
  const recording = !agent.missingEvidence;

  return (
    <div className={cn("overflow-hidden rounded-xl border border-line-strong/80 bg-card shadow-[0_30px_60px_-40px_rgba(21,19,15,.35)]", className)}>
      <div className="flex h-10 items-center gap-3 border-b border-line bg-paper-2/60 px-3">
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded bg-ink px-1.5 py-0.5 font-mono text-[10px] text-paper">headless</span>
        <div className="flex h-6 min-w-0 flex-1 items-center rounded-md bg-card px-2.5 font-mono text-[11px] text-ink-3">
          <span className="truncate">
            https://{host}
            <span className="text-ink">{route}</span>
          </span>
        </div>
        <span className="hidden shrink-0 font-mono text-[10.5px] text-ink-3 sm:inline">
          {agent.viewport} · {agent.browser.split(" ")[0]}
        </span>
      </div>
      <div className={cn("relative bg-paper-2/40", step.screen.mobile && "flex h-[min(56vw,520px)] justify-center p-3")}>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div key={step.i} initial={{ opacity: 0.4 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className={cn(step.screen.mobile && "h-full")}>
            <ScreenMemo spec={step.screen} brand={brand} />
          </motion.div>
        </AnimatePresence>
        {live && index === maxIndex && (
          <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-md bg-fail px-2 py-1 font-mono text-[10px] font-medium text-white shadow">
            <span className="size-1.5 animate-pulse rounded-full bg-white" /> LIVE
          </span>
        )}
        {(step.status === "fail" || step.status === "blocked") && (
          <span className={cn("absolute top-3 right-3 rounded-md px-2 py-1 font-mono text-[10px] font-medium text-white shadow", step.status === "fail" ? "bg-fail" : "bg-warn")}>
            {step.status === "fail" ? "ASSERTION FAILED" : "BLOCKED"}
          </span>
        )}
      </div>
      <div className="border-t border-line px-3 py-2.5">
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              if (index >= maxIndex) onIndex(0);
              setPlaying((p) => !p);
            }}
            className="grid size-8 shrink-0 place-items-center rounded-md bg-ink text-paper transition-colors hover:bg-ink/85"
            aria-label={playing ? "Pause" : "Play"}
          >
            {playing ? <Pause className="size-3.5 fill-current" /> : <Play className="size-3.5 fill-current" />}
          </button>
          <button onClick={() => onIndex(Math.max(0, index - 1))} className="grid size-8 shrink-0 place-items-center rounded-md text-ink-2 hover:bg-paper-2" aria-label="Previous step">
            <ChevronLeft className="size-4" />
          </button>
          <button onClick={() => onIndex(Math.min(maxIndex, index + 1))} className="grid size-8 shrink-0 place-items-center rounded-md text-ink-2 hover:bg-paper-2" aria-label="Next step">
            <ChevronRight className="size-4" />
          </button>
          <div className="relative mx-1 h-8 min-w-0 flex-1">
            <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-paper-3" />
            <div className="absolute top-1/2 left-0 h-1 -translate-y-1/2 rounded-full bg-ink transition-[width] duration-300" style={{ width: `${((step.at + step.dur) / total) * 100}%` }} />
            {live && <div className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-signal/30" style={{ left: `${((steps[maxIndex].at + steps[maxIndex].dur) / total) * 100}%`, right: 0 }} />}
            {steps.map((s) => (
              <button
                key={s.i}
                disabled={s.i > maxIndex}
                onClick={() => onIndex(s.i)}
                className="group absolute top-1/2 -translate-x-1/2 -translate-y-1/2 p-1.5 disabled:cursor-not-allowed"
                style={{ left: `${(s.at / total) * 100}%` }}
                aria-label={`Step ${s.i + 1}: ${s.action}`}
              >
                <span
                  className={cn(
                    "block size-2 rounded-full border transition-transform group-hover:scale-150",
                    s.status === "fail" ? "border-fail bg-fail" : s.status === "blocked" ? "border-warn bg-warn" : s.i <= index ? "border-ink bg-ink" : s.i <= maxIndex ? "border-ink-3 bg-card" : "border-line-strong bg-paper-2",
                    s.i === index && "ring-3 ring-signal/30",
                  )}
                />
              </button>
            ))}
          </div>
          <span className="hidden shrink-0 font-mono text-[11px] text-ink-3 tabular-nums sm:inline">
            {clockMs(step.at)} / {clockMs(total)}
          </span>
          <Segmented
            value={speed}
            onChange={setSpeed}
            options={[
              { value: "1", label: "1×" },
              { value: "2", label: "2×" },
              { value: "4", label: "4×" },
            ]}
            className="hidden h-7 md:inline-flex [&>button]:px-1.5 [&>button]:text-[11px]"
          />
          {live && index !== maxIndex && (
            <button onClick={() => onIndex(maxIndex)} className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md bg-fail/10 px-2 font-mono text-[10.5px] font-medium text-fail">
              <Radio className="size-3" /> LIVE
            </button>
          )}
        </div>
        <div className="mt-1.5 flex items-center justify-between gap-3 text-[12px]">
          <span className="min-w-0 truncate text-ink-2">
            <span className="font-mono text-ink-3">Step {step.i + 1}/{steps.length}</span> · {step.action}
          </span>
          <span className="inline-flex shrink-0 items-center gap-1.5 text-ink-3">
            {recording ? (
              <>
                <span className="size-1.5 rounded-full bg-fail" /> Recording
              </>
            ) : (
              <>
                <VideoOff className="size-3.5" /> Screenshots only
              </>
            )}
            {failIdx >= 0 && index !== failIdx && (
              <button onClick={() => onIndex(failIdx)} className="ml-2 font-medium text-fail hover:underline">
                Jump to failure
              </button>
            )}
          </span>
        </div>
      </div>
    </div>
  );
}

const ScreenMemo = memo(function ScreenMemo({ spec, brand }: { spec: ScreenSpec; brand: Brand }) {
  return <Shot spec={spec} brand={brand} className={spec.mobile ? "h-full" : undefined} />;
});

/* ——— Steps ——— */

export function StepList({ agent, index, onIndex, liveIndex }: { agent: AgentPlan; index: number; onIndex: (i: number) => void; liveIndex?: number | null }) {
  const max = liveIndex ?? agent.steps.length - 1;
  return (
    <ol className="divide-y divide-line">
      {agent.steps.map((s) => {
        const future = s.i > max;
        const running = liveIndex !== undefined && liveIndex !== null && s.i === liveIndex;
        return (
          <li key={s.i}>
            <button
              disabled={future}
              onClick={() => onIndex(s.i)}
              className={cn(
                "flex w-full gap-3 px-4 py-3 text-left transition-colors disabled:cursor-default",
                s.i === index ? "bg-signal-soft/50" : "hover:bg-paper-2/50",
                future && "opacity-40",
              )}
            >
              <span
                className={cn(
                  "mt-px grid size-5 shrink-0 place-items-center rounded-full border font-mono text-[10px]",
                  s.status === "fail" && !future
                    ? "border-fail bg-fail text-white"
                    : s.status === "blocked" && !future
                      ? "border-warn bg-warn text-white"
                      : running
                        ? "border-signal text-signal"
                        : !future
                          ? "border-ink bg-ink text-paper"
                          : "border-line-strong text-ink-3",
                )}
              >
                {s.status === "fail" && !future ? <X className="size-3" strokeWidth={3} /> : s.status === "blocked" && !future ? <Ban className="size-3" /> : s.i + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-3">
                  <span className={cn("text-[13px] leading-snug", s.i === index ? "font-medium text-ink" : "text-ink-2")}>{s.action}</span>
                  <span className="shrink-0 font-mono text-[10.5px] text-ink-3">{clockMs(s.at)}</span>
                </span>
                {s.detail && <span className="mt-0.5 block truncate font-mono text-[11px] text-ink-3">{s.detail}</span>}
                {s.assertion && !future && !running && (
                  <span className={cn("mt-1 inline-flex items-center gap-1 text-[11.5px]", s.status === "fail" ? "text-fail" : s.status === "blocked" ? "text-warn" : "text-pass")}>
                    {s.status === "fail" ? <X className="size-3" /> : s.status === "blocked" ? <Ban className="size-3" /> : <Check className="size-3" />}
                    {s.status === "fail" ? "Expected: " : ""}
                    {s.assertion}
                  </span>
                )}
                {running && <span className="mt-1 inline-flex items-center gap-1 text-[11.5px] text-signal">Running…</span>}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

/* ——— Console / network / env ——— */

export function ConsolePanel({ agent, upTo }: { agent: AgentPlan; upTo?: number }) {
  const [level, setLevel] = useState<"all" | "error" | "warn">("all");
  const lines = agent.console.filter((c) => (upTo === undefined || c.at <= upTo) && (level === "all" || c.level === level || (level === "warn" && c.level === "error")));
  return (
    <div>
      <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-2">
        <Segmented
          value={level}
          onChange={setLevel}
          options={[
            { value: "all", label: "All", count: agent.console.filter((c) => upTo === undefined || c.at <= upTo).length },
            { value: "warn", label: "Warnings" },
            { value: "error", label: "Errors", count: agent.console.filter((c) => c.level === "error" && (upTo === undefined || c.at <= upTo)).length },
          ]}
          className="h-7 border-white/10 bg-white/[0.04] [&>button]:text-[11.5px] [&>button[aria-selected=true]]:bg-white/10 [&>button[aria-selected=true]]:text-white [&>button]:text-white/50"
        />
        <button onClick={() => download(`${agent.id}-console.log`, consoleText(agent))} className="inline-flex items-center gap-1.5 text-[11.5px] text-white/50 hover:text-white">
          <Download className="size-3.5" /> .log
        </button>
      </div>
      <div className="max-h-[320px] min-h-[160px] overflow-auto px-4 py-3 font-mono text-[11.5px] leading-[1.75]">
        {lines.length === 0 && <div className="text-white/35">No console output yet.</div>}
        {lines.map((c, i) => (
          <div key={i} className={cn("flex gap-3 whitespace-pre-wrap", c.level === "error" ? "text-fail-glow" : c.level === "warn" ? "text-[#f0b46a]" : c.source === "feena" ? "text-signal-glow" : "text-white/65")}>
            <span className="shrink-0 text-white/30">{clockMs(c.at)}</span>
            <span className="min-w-0 break-words">
              {c.source && c.source !== "feena" && <span className="text-white/35">{c.source}: </span>}
              {c.text}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function NetworkPanel({ agent, run, upTo, onlyFlagged }: { agent: AgentPlan; run: Run; upTo?: number; onlyFlagged?: boolean }) {
  const [filter, setFilter] = useState<"all" | "fetch" | "flagged">(onlyFlagged ? "flagged" : "all");
  const calls = agent.network.filter((n) => (upTo === undefined || n.at <= upTo) && (filter === "all" || (filter === "fetch" ? n.type === "fetch" : n.flagged)));
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div>
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2">
        <Segmented
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "All" },
            { value: "fetch", label: "Fetch/XHR" },
            { value: "flagged", label: "Flagged", count: agent.network.filter((n) => n.flagged).length },
          ]}
          className="h-7 [&>button]:text-[11.5px]"
        />
        <button onClick={() => download(`${agent.id}-${run.id}.har`, harFor(agent, run), "application/json")} className="inline-flex items-center gap-1.5 text-[11.5px] text-ink-3 hover:text-ink">
          <Download className="size-3.5" /> HAR
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[620px] text-[12px]">
          <thead>
            <tr className="border-b border-line text-left text-[11px] text-ink-3">
              <th className="w-[64px] px-4 py-2 font-medium">Time</th>
              <th className="w-[64px] px-2 py-2 font-medium">Method</th>
              <th className="px-2 py-2 font-medium">URL</th>
              <th className="w-[60px] px-2 py-2 font-medium">Status</th>
              <th className="w-[64px] px-2 py-2 text-right font-medium">Time</th>
              <th className="w-[72px] px-4 py-2 text-right font-medium">Size</th>
            </tr>
          </thead>
          <tbody className="font-mono">
            {calls.map((n, i) => (
              <NetRow key={i} n={n} open={open === i} onToggle={() => setOpen(open === i ? null : i)} run={run} agent={agent} />
            ))}
            {calls.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center font-sans text-ink-3">
                  No requests.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function NetRow({ n, open, onToggle, run, agent }: { n: NetworkCall; open: boolean; onToggle: () => void; run: Run; agent: AgentPlan }) {
  return (
    <>
      <tr onClick={onToggle} className={cn("cursor-pointer border-b border-line/70 transition-colors hover:bg-paper-2/50", n.flagged && "bg-fail/[0.04]")}>
        <td className="px-4 py-2 text-ink-3">{clockMs(n.at)}</td>
        <td className="px-2 py-2 text-ink-2">{n.method}</td>
        <td className="max-w-0 px-2 py-2">
          <div className="flex items-center gap-2">
            {n.flagged && <span className="size-1.5 shrink-0 rounded-full bg-fail" />}
            <span className="truncate text-ink">{n.url}</span>
            {n.note && <span className="hidden shrink-0 truncate font-sans text-[11px] text-fail lg:inline">{n.note}</span>}
          </div>
        </td>
        <td className={cn("px-2 py-2", n.status >= 500 ? "text-fail" : n.status >= 400 ? "text-warn" : "text-pass")}>{n.status}</td>
        <td className={cn("px-2 py-2 text-right whitespace-nowrap", n.ms > 1500 ? "text-warn" : "text-ink-3")}>{n.ms}ms</td>
        <td className="px-4 py-2 text-right whitespace-nowrap text-ink-3">{n.size}</td>
      </tr>
      {open && (
        <tr className="border-b border-line/70 bg-paper-2/40">
          <td colSpan={6} className="px-4 py-3 font-sans">
            <div className="grid gap-x-8 gap-y-1.5 text-[12px] sm:grid-cols-2">
              <KV k="Request URL" v={`https://${run.host}${n.url}`} />
              <KV k="Type" v={n.type} />
              <KV k="x-feena-run" v={run.id} />
              <KV k="x-feena-agent" v={agent.id} />
              {n.note && <KV k="Feena note" v={n.note} tone="fail" />}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

function KV({ k, v, tone }: { k: string; v: string; tone?: "fail" }) {
  return (
    <div className="flex min-w-0 gap-3">
      <span className="w-[96px] shrink-0 text-ink-3">{k}</span>
      <span className={cn("min-w-0 truncate font-mono text-[11.5px]", tone === "fail" ? "text-fail" : "text-ink")}>{v}</span>
    </div>
  );
}

export function EnvPanel({ agent, run }: { agent: AgentPlan; run: Run }) {
  const region = REGIONS[run.region as keyof typeof REGIONS] ?? REGIONS["eu-west-1"];
  const browserKey = (Object.keys(BROWSERS) as (keyof typeof BROWSERS)[]).find((k) => agent.browser.startsWith(BROWSERS[k].label)) ?? "chromium";
  const ua = `Mozilla/5.0 (${agent.viewport.startsWith("390") ? "iPhone; CPU iPhone OS 18_2 like Mac OS X" : "X11; Linux x86_64"}) AppleWebKit/537.36 (KHTML, like Gecko) ${BROWSERS[browserKey].ua}`;
  const rows: [string, string][] = [
    ["Session", agent.sessionId],
    ["Browser", `${agent.browser} · headless, no display attached`],
    ["User agent", ua],
    ["Viewport", agent.viewport],
    ["Locale", agent.locale],
    ["Persona", `${PERSONAS[agent.persona].label} · ${PERSONAS[agent.persona].body}`],
    ["Region", `${region.label} · ${agent.region}`],
    ["Egress IP", region.ips[agent.index % region.ips.length]],
    ["Signed in as", agent.account ?? "No account (public pages)"],
    ["Started", dateTime(run.createdAt + agent.startAt)],
    ["Headers", `x-feena-run: ${run.id} · x-feena-agent: ${agent.id}`],
  ];
  return (
    <dl className="divide-y divide-line">
      {rows.map(([k, v]) => (
        <div key={k} className="grid gap-1 px-4 py-2.5 text-[12.5px] sm:grid-cols-[130px_1fr_auto] sm:gap-4">
          <dt className="text-ink-3">{k}</dt>
          <dd className="min-w-0 font-mono text-[11.5px] break-all text-ink">{v}</dd>
          <CopyButton value={v} className="hidden size-6 justify-center px-0 sm:inline-flex" />
        </div>
      ))}
    </dl>
  );
}

export function ScreenshotGrid({ agent, brand, index, onIndex, max }: { agent: AgentPlan; brand: Brand; index: number; onIndex: (i: number) => void; max: number }) {
  const shots = useMemo(() => agent.steps.filter((s) => s.i <= max), [agent, max]);
  return (
    <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 lg:grid-cols-4">
      {shots.map((s) => (
        <button key={s.i} onClick={() => onIndex(s.i)} className="group min-w-0 text-left">
          <div
            className={cn(
              "overflow-hidden rounded-md border transition-[border-color,box-shadow]",
              s.i === index ? "border-signal ring-2 ring-signal/20" : s.status === "fail" ? "border-fail/60" : "border-line-strong group-hover:border-ink-3",
              s.screen.mobile && "h-[150px]",
            )}
          >
            <ScreenMemo spec={s.screen} brand={brand} />
          </div>
          <div className="mt-1.5 flex items-center gap-1.5">
            <span className={cn("font-mono text-[10.5px]", s.status === "fail" ? "text-fail" : "text-ink-3")}>{String(s.i + 1).padStart(2, "0")}</span>
            <span className="truncate text-[11.5px] text-ink-2">{s.action}</span>
          </div>
        </button>
      ))}
    </div>
  );
}

export function BlockedNote({ agent }: { agent: AgentPlan }) {
  if (agent.outcome !== "blocked" && !agent.missingEvidence) return null;
  return (
    <div className="space-y-2">
      {agent.outcome === "blocked" && (
        <div className="flex items-start gap-2.5 rounded-lg border border-warn/30 bg-warn/[0.06] px-3.5 py-3 text-[13px] leading-relaxed text-ink-2">
          <Ban className="mt-0.5 size-4 shrink-0 text-warn" />
          <span>
            <span className="font-medium text-ink">Blocked, not failed.</span> {agent.blockReason}
          </span>
        </div>
      )}
      {agent.missingEvidence && (
        <div className="flex items-start gap-2.5 rounded-lg border border-line bg-paper-2/50 px-3.5 py-3 text-[13px] leading-relaxed text-ink-2">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-ink-3" />
          <span>
            <span className="font-medium text-ink">Missing evidence.</span> {agent.missingEvidence}
          </span>
        </div>
      )}
    </div>
  );
}
