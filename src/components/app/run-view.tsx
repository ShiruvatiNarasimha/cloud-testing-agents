"use client";

import { memo, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Ban,
  Check,
  ChevronRight,
  Download,
  Globe,
  Loader2,
  Monitor,
  RotateCcw,
  Search,
  Smartphone,
  Square,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { CATEGORY_LABEL, PERSONAS, REGIONS, bugById } from "@/lib/feena/catalog";
import { allFindings } from "@/lib/feena/findings";
import { ago, clock, clockMs, dateTime } from "@/lib/feena/format";
import { agentState, currentStep, runSummary, type AgentState } from "@/lib/feena/plan";
import { runs as runActions, useNow, type Session } from "@/lib/feena/store";
import type { AgentPlan, Project, Run, RunPhase } from "@/lib/feena/types";
import { AGENT_TONE, AgentBadge, EmptyState, LiveDot, PhaseBadge, Segmented, SeverityBadge, Shot, Stat } from "./bits";
import { download } from "./evidence";

const PHASES: { key: RunPhase; label: string }[] = [
  { key: "queued", label: "Queued" },
  { key: "provisioning", label: "Provisioning browsers" },
  { key: "running", label: "Exploring" },
  { key: "confirming", label: "Confirming" },
  { key: "completed", label: "Report" },
];

export function RunView({ session, runId }: { session: Session; runId: string }) {
  const now = useNow();
  const router = useRouter();
  const run = session.db.runs.find((r) => r.id === runId);
  const project = session.db.projects.find((p) => p.id === run?.projectId);
  const [tab, setTab] = useState<"sessions" | "journeys" | "findings" | "logs">("sessions");
  const [cancelOpen, setCancelOpen] = useState(false);

  if (!run || !project || project.workspaceId !== session.ws.id) {
    return (
      <EmptyState
        icon={Search}
        title="Run not found"
        body="It may have been deleted with its project, or the link is from another workspace."
        action={
          <Link href="/app/runs" className={cn(buttonVariants({ variant: "outline" }), "h-9 bg-card px-3")}>
            All runs
          </Link>
        }
        className="mt-10"
      />
    );
  }

  const s = runSummary(run, now);
  const active = s.phase !== "completed" && s.phase !== "canceled";
  const region = REGIONS[run.region as keyof typeof REGIONS] ?? REGIONS["eu-west-1"];
  const findingIds = new Map(allFindings(session.db, now).map((f) => [f.key, f.id] as const));

  return (
    <div className="space-y-6">
      <div>
        <div className="mb-3 flex items-center gap-1.5 text-[12.5px] text-ink-3">
          <Link href="/app/runs" className="hover:text-ink">
            Runs
          </Link>
          <ChevronRight className="size-3" />
          <Link href={`/app/projects/${project.id}`} className="hover:text-ink">
            {project.host}
          </Link>
          <ChevronRight className="size-3" />
          <span className="text-ink-2">#{run.number}</span>
        </div>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-[24px] leading-tight font-semibold tracking-[-0.035em] text-ink">Run #{run.number}</h1>
              <PhaseBadge phase={s.phase} findings={s.findings} />
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-ink-3">
              <a href={project.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-mono text-[12px] text-ink-2 hover:text-ink">
                {run.host} <ArrowUpRight className="size-3" />
              </a>
              <span className="text-line-strong">/</span>
              <span>{run.triggerLabel ?? run.trigger}</span>
              <span className="text-line-strong">/</span>
              <span title={dateTime(run.createdAt)}>started {ago(run.createdAt, now)}</span>
              <span className="text-line-strong">/</span>
              <span className="inline-flex items-center gap-1">
                <Globe className="size-3" /> {region.label}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="mr-1 font-mono text-[13px] text-ink tabular-nums">{clock(s.duration)}</div>
            {active ? (
              <Button variant="outline" onClick={() => setCancelOpen(true)} className="h-9 gap-1.5 bg-card px-3">
                <Square className="size-3 fill-current" /> Cancel run
              </Button>
            ) : (
              <Button
                variant="outline"
                onClick={() => {
                  const id = runActions.launch(project.id, { agentCount: run.agentCount, journeys: run.journeys, triggerLabel: `re-run of #${run.number}` });
                  router.push(`/app/runs/${id}`);
                }}
                className="h-9 gap-1.5 bg-card px-3"
              >
                <RotateCcw className="size-3.5" /> Re-run
              </Button>
            )}
          </div>
        </div>
      </div>

      <PhaseTrack phase={s.phase} progress={s.progress} run={run} t={s.t} doneAt={s.plan.doneAt} exploreAt={s.plan.exploreAt} confirmAt={s.plan.confirmAt} provisionAt={s.plan.provisionAt} />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="Agents" value={run.agentCount} sub={active ? `${s.running} running · ${s.booting} waiting` : `${s.plan.agents.length} sessions`} />
        <Stat label="Passed" value={s.passed} tone={s.passed ? "pass" : undefined} sub="journeys completed" />
        <Stat label="Failed" value={s.failed} tone={s.failed ? "fail" : undefined} sub={`${s.observed} distinct bug${s.observed === 1 ? "" : "s"}`} />
        <Stat label="Blocked" value={s.blocked} tone={s.blocked ? "warn" : undefined} sub="need your input" />
        <Stat label="Findings" value={s.findings} tone={s.findings ? "fail" : undefined} sub="reproduced 3/3" />
        <Stat label="Agent-minutes" value={s.minutes.toFixed(1)} sub={`${s.steps.toLocaleString("en-US")} steps`} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: "sessions", label: "Sessions", count: run.agentCount },
            { value: "journeys", label: "Journeys", count: run.journeys.length },
            { value: "findings", label: "Findings", count: s.findings },
            { value: "logs", label: "Logs" },
          ]}
        />
        {s.phase === "canceled" && <span className="text-[12.5px] text-ink-3">Canceled {run.canceledAt ? ago(run.canceledAt, now) : ""}. Evidence up to that point is kept.</span>}
      </div>

      {tab === "sessions" && <Sessions run={run} project={project} t={s.t} />}
      {tab === "journeys" && <Journeys run={run} t={s.t} />}
      {tab === "findings" && <RunFindings run={run} t={s.t} phase={s.phase} findingIds={findingIds} />}
      {tab === "logs" && <Logs run={run} t={s.t} />}

      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>Cancel run #{run.number}?</DialogTitle>
            <DialogDescription>
              {s.running} agents stop now and their browsers are torn down. Findings already confirmed and all evidence so far are kept. You’re only billed for minutes used.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelOpen(false)} className="h-9 bg-card px-3">
              Keep running
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                runActions.cancel(run.id);
                setCancelOpen(false);
              }}
              className="h-9 px-3"
            >
              Cancel run
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function PhaseTrack({
  phase,
  progress,
  t,
  provisionAt,
  exploreAt,
  confirmAt,
  doneAt,
}: {
  phase: RunPhase;
  progress: number;
  run: Run;
  t: number;
  provisionAt: number;
  exploreAt: number;
  confirmAt: number;
  doneAt: number;
}) {
  const idx = phase === "canceled" ? -1 : PHASES.findIndex((p) => p.key === phase);
  const bounds = [0, provisionAt, exploreAt, confirmAt, doneAt];
  return (
    <div className="rounded-xl border border-line bg-card px-5 py-4">
      <div className="grid grid-cols-5 gap-3">
        {PHASES.map((p, i) => {
          const done = idx > i || phase === "completed";
          const on = idx === i && phase !== "completed";
          const span = i < 4 ? bounds[i + 1] - bounds[i] : 1;
          const fill = done ? 1 : on ? Math.min(1, Math.max(0, (t - bounds[i]) / span)) : 0;
          return (
            <div key={p.key} className="min-w-0">
              <div className="h-1 overflow-hidden rounded-full bg-paper-3">
                <div className={cn("h-full rounded-full transition-[width] duration-500", phase === "canceled" ? "bg-ink-3" : done ? "bg-ink" : "bg-signal")} style={{ width: `${(phase === "canceled" ? (t >= bounds[i] ? 1 : 0) : fill) * 100}%` }} />
              </div>
              <div className={cn("mt-2 flex items-center gap-1.5 truncate text-[12px]", on ? "font-medium text-signal" : done ? "text-ink" : "text-ink-3")}>
                {on ? <Loader2 className="size-3 shrink-0 animate-spin" /> : done ? <Check className="size-3 shrink-0" /> : null}
                <span className="truncate">{p.label}</span>
              </div>
            </div>
          );
        })}
      </div>
      <div className="sr-only">{Math.round(progress * 100)}% complete</div>
    </div>
  );
}

/* ——— Sessions ——— */

type Filter = "all" | "running" | "fail" | "blocked" | "pass";

function Sessions({ run, project, t }: { run: Run; project: Project; t: number }) {
  const s = runSummary(run, run.createdAt + t);
  const [filter, setFilter] = useState<Filter>("all");
  const [journey, setJourney] = useState("all");
  const [limit, setLimit] = useState(24);

  const states = s.plan.agents.map((a) => agentState(a, run, t));
  const list = s.plan.agents.filter((a, i) => (filter === "all" || states[i] === filter) && (journey === "all" || a.journey.id === journey));
  const counts = (k: AgentState) => states.filter((x) => x === k).length;

  if (s.phase === "queued") {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line-strong py-20 text-center">
        <Loader2 className="size-5 animate-spin text-signal" />
        <div className="mt-4 text-[14px] font-medium text-ink">Reserving {run.agentCount} browser slots</div>
        <p className="mt-1 text-[13px] text-ink-3">Capacity is checked against your plan and the region’s pool before anything starts.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Fleet run={run} agents={s.plan.agents} states={states} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          className="max-w-full overflow-x-auto"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "All", count: s.plan.agents.length },
            { value: "running", label: "Running", count: counts("running") },
            { value: "fail", label: "Failed", count: counts("fail") },
            { value: "blocked", label: "Blocked", count: counts("blocked") },
            { value: "pass", label: "Passed", count: counts("pass") },
          ]}
        />
        <select
          value={journey}
          onChange={(e) => setJourney(e.target.value)}
          className="h-8 rounded-lg border border-line bg-card px-2.5 text-[12.5px] text-ink-2 outline-none focus:border-signal"
        >
          <option value="all">All journeys</option>
          {run.journeys.map((j) => (
            <option key={j.id} value={j.id}>
              {j.name}
            </option>
          ))}
        </select>
      </div>
      {list.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line-strong py-14 text-center text-[13px] text-ink-3">No sessions match this filter.</div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {list.slice(0, limit).map((a) => {
            const st = agentState(a, run, t);
            return <AgentTile key={a.id} agent={a} state={st} step={st === "booting" ? -1 : currentStep(a, t)} runId={run.id} brand={project.brand} host={run.host} />;
          })}
        </div>
      )}
      {list.length > limit && (
        <div className="flex justify-center">
          <Button variant="outline" onClick={() => setLimit((l) => l + 24)} className="h-9 bg-card px-4">
            Show {Math.min(24, list.length - limit)} more of {list.length - limit}
          </Button>
        </div>
      )}
    </div>
  );
}

function Fleet({ run, agents, states }: { run: Run; agents: AgentPlan[]; states: AgentState[] }) {
  const router = useRouter();
  return (
    <div className="rounded-xl border border-line bg-card p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="text-[12.5px] font-medium text-ink">Fleet · {agents.length} isolated headless browsers</div>
        <div className="flex flex-wrap items-center gap-3 text-[11.5px] text-ink-3">
          {(["running", "pass", "fail", "blocked", "booting", ...(states.includes("canceled") ? ["canceled"] : [])] as AgentState[]).map((k) => (
            <span key={k} className="inline-flex items-center gap-1.5">
              <span className={cn("size-2 rounded-[2px]", AGENT_TONE[k].dot)} /> {AGENT_TONE[k].label}
            </span>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap gap-1">
        {agents.map((a, i) => (
          <button
            key={a.id}
            onClick={() => router.push(`/app/runs/${run.id}/agents/${a.id}`)}
            title={`${a.id} · ${a.journey.name} · ${PERSONAS[a.persona].label} · ${AGENT_TONE[states[i]].label}`}
            className={cn(
              "size-3.5 rounded-[3px] transition-transform hover:scale-125",
              AGENT_TONE[states[i]].dot,
              states[i] === "running" && "animate-pulse",
            )}
          />
        ))}
      </div>
    </div>
  );
}

const AgentTile = memo(function AgentTile({
  agent,
  state,
  step,
  runId,
  brand,
  host,
}: {
  agent: AgentPlan;
  state: AgentState;
  step: number;
  runId: string;
  brand: Project["brand"];
  host: string;
}) {
  const cur = step >= 0 ? agent.steps[step] : null;
  const tone = AGENT_TONE[state];
  const mobile = agent.viewport.startsWith("390");
  const done = step >= 0 ? (state === "running" ? step : agent.steps.length) : 0;
  return (
    <Link
      href={`/app/runs/${runId}/agents/${agent.id}`}
      className={cn("group flex min-w-0 flex-col overflow-hidden rounded-xl border bg-card transition-[border-color,box-shadow] hover:shadow-[0_16px_40px_-28px_rgba(21,19,15,.45)]", tone.ring, state === "fail" && "ring-2 ring-fail/10")}
    >
      <div className="flex items-center gap-2 border-b border-line bg-paper-2/50 px-3 py-2">
        <span className="font-mono text-[11px] font-medium text-ink">{agent.id}</span>
        <span className="truncate text-[11.5px] text-ink-3">{PERSONAS[agent.persona].label}</span>
        <span className="ml-auto flex shrink-0 items-center gap-1.5 text-ink-3">
          {mobile ? <Smartphone className="size-3" /> : <Monitor className="size-3" />}
          <span className="font-mono text-[10px]">{agent.browser.split(" ")[0]}</span>
        </span>
      </div>
      <div className="relative aspect-[1024/640] overflow-hidden bg-paper-2/40">
        {cur ? (
          <Shot spec={cur.screen} brand={brand} className={cn(cur.screen.mobile && "h-full")} />
        ) : (
          <div className="grid h-full place-items-center">
            <div className="flex flex-col items-center gap-2 text-[11.5px] text-ink-3">
              <Loader2 className="size-4 animate-spin" />
              {state === "canceled" ? "Canceled before start" : "Starting browser…"}
            </div>
          </div>
        )}
        {state === "running" && (
          <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded bg-fail px-1.5 py-0.5 font-mono text-[9px] font-medium text-white">
            <span className="size-1 animate-pulse rounded-full bg-white" /> LIVE
          </span>
        )}
        {(state === "fail" || state === "blocked") && (
          <span className={cn("absolute top-2 right-2 rounded px-1.5 py-0.5 font-mono text-[9px] font-medium text-white", state === "fail" ? "bg-fail" : "bg-warn")}>
            {state === "fail" ? "FAILED" : "BLOCKED"}
          </span>
        )}
        <span className="absolute bottom-2 left-2 max-w-[80%] truncate rounded bg-ink/75 px-1.5 py-0.5 font-mono text-[9.5px] text-white/90 backdrop-blur">{host}</span>
      </div>
      <div className="flex flex-1 flex-col gap-2 px-3 py-2.5">
        <div className="truncate text-[12.5px] font-medium text-ink">{agent.journey.name}</div>
        <div className="flex min-h-[18px] items-center gap-1.5 text-[11.5px] text-ink-3">
          {state === "running" ? (
            <>
              <Loader2 className="size-3 shrink-0 animate-spin text-signal" />
              <span className="truncate">{cur?.action}</span>
            </>
          ) : state === "fail" ? (
            <span className="truncate text-fail">{bugById(agent.bugId!)?.title}</span>
          ) : state === "blocked" ? (
            <span className="inline-flex min-w-0 items-center gap-1 text-warn">
              <Ban className="size-3 shrink-0" />
              <span className="truncate">{agent.blockReason}</span>
            </span>
          ) : state === "pass" ? (
            <span className="inline-flex items-center gap-1 text-pass">
              <Check className="size-3" /> {agent.steps.length} steps passed
            </span>
          ) : (
            <span>{state === "canceled" ? "Canceled" : "Waiting for a browser"}</span>
          )}
        </div>
        <div className="flex gap-0.5">
          {agent.steps.map((x) => (
            <span
              key={x.i}
              className={cn(
                "h-1 flex-1 rounded-full",
                x.i < done || (state !== "running" && x.i < done)
                  ? x.status === "fail"
                    ? "bg-fail"
                    : x.status === "blocked"
                      ? "bg-warn"
                      : "bg-ink"
                  : x.i === step && state === "running"
                    ? "bg-signal"
                    : "bg-paper-3",
              )}
            />
          ))}
        </div>
      </div>
    </Link>
  );
});

/* ——— Journeys ——— */

function Journeys({ run, t }: { run: Run; t: number }) {
  const s = runSummary(run, run.createdAt + t);
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-card">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-[13px]">
          <thead>
            <tr className="border-b border-line bg-paper-2/40 text-left text-[11.5px] text-ink-3">
              <th className="px-5 py-2.5 font-medium">Journey</th>
              <th className="px-3 py-2.5 font-medium">Agents</th>
              <th className="w-[220px] px-3 py-2.5 font-medium">Results</th>
              <th className="px-3 py-2.5 font-medium">Personas</th>
              <th className="px-5 py-2.5 text-right font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {run.journeys.map((j) => {
              const agents = s.plan.agents.filter((a) => a.journey.id === j.id);
              const st = agents.map((a) => agentState(a, run, t));
              const n = (k: AgentState) => st.filter((x) => x === k).length;
              const total = agents.length || 1;
              const status = n("fail") ? "fail" : n("running") || n("booting") ? "running" : n("blocked") === agents.length && agents.length ? "blocked" : agents.length ? "pass" : "none";
              return (
                <tr key={j.id} className="border-b border-line/70 last:border-0">
                  <td className="px-5 py-3">
                    <div className="font-medium text-ink">{j.name}</div>
                    <div className="mt-0.5 flex items-center gap-2 text-[11.5px] text-ink-3">
                      <span className="font-mono">{j.route}</span> · {CATEGORY_LABEL[j.category]}
                    </div>
                  </td>
                  <td className="px-3 py-3 font-mono text-ink-2">{agents.length}</td>
                  <td className="px-3 py-3">
                    <div className="flex h-1.5 overflow-hidden rounded-full bg-paper-3">
                      <div className="bg-pass" style={{ width: `${(n("pass") / total) * 100}%` }} />
                      <div className="bg-fail" style={{ width: `${(n("fail") / total) * 100}%` }} />
                      <div className="bg-warn" style={{ width: `${(n("blocked") / total) * 100}%` }} />
                      <div className="bg-signal/60" style={{ width: `${(n("running") / total) * 100}%` }} />
                    </div>
                    <div className="mt-1.5 font-mono text-[10.5px] text-ink-3">
                      {n("pass")} pass · {n("fail")} fail · {n("blocked")} blocked
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap gap-1">
                      {[...new Set(agents.map((a) => a.persona))].map((p) => (
                        <span key={p} className="rounded bg-paper-2 px-1.5 py-px text-[10.5px] text-ink-3">
                          {PERSONAS[p].short}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-5 py-3 text-right">
                    {status === "running" ? (
                      <AgentBadge state="running" />
                    ) : status === "fail" ? (
                      <AgentBadge state="fail" />
                    ) : status === "blocked" ? (
                      <AgentBadge state="blocked" />
                    ) : status === "pass" ? (
                      <AgentBadge state="pass" />
                    ) : (
                      <span className="text-[12px] text-ink-3">No agents</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ——— Findings in this run ——— */

function RunFindings({ run, t, phase, findingIds }: { run: Run; t: number; phase: RunPhase; findingIds: Map<string, string> }) {
  const s = runSummary(run, run.createdAt + t);
  const observed = s.plan.findings.filter((f) => f.at <= t);
  if (!observed.length) {
    return (
      <EmptyState
        icon={phase === "completed" ? Check : Search}
        title={phase === "completed" || phase === "canceled" ? "No findings in this run" : "Nothing observed yet"}
        body={
          phase === "completed"
            ? "Every agent finished its journey, or was blocked. Blocked sessions are listed under Sessions."
            : "Failures show up here the moment an agent observes one. Each is replayed from a clean session before it's reported."
        }
      />
    );
  }
  return (
    <div className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-card">
      {observed.map((f) => {
        const bug = bugById(f.bugId)!;
        const confirmed = f.confirmedAt <= t;
        const id = findingIds.get(`${run.projectId}:${f.bugId}`);
        const replays = confirmed ? 3 : Math.max(0, Math.min(3, Math.floor((t - (f.confirmedAt - 1600)) / 500)));
        const inner = (
          <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <SeverityBadge severity={bug.severity} />
                {confirmed && id && <span className="font-mono text-[11.5px] text-ink-3">{id}</span>}
                <span className="text-[11.5px] text-ink-3">{bug.kind}</span>
              </div>
              <div className="mt-1.5 text-[14px] font-medium tracking-tight text-ink">{bug.title}</div>
              <div className="mt-1 text-[12px] text-ink-3">
                First seen by {f.agentId} at {clockMs(f.at)}
                {f.agents.length > 1 && ` · also hit by ${f.agents.length - 1} more agent${f.agents.length > 2 ? "s" : ""}`}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <div className="flex gap-1">
                {[0, 1, 2].map((i) => (
                  <span key={i} className={cn("grid h-6 w-[74px] place-items-center rounded-md border font-mono text-[10px]", i < replays ? "border-fail/30 bg-fail/[0.07] text-fail" : "border-line text-ink-3")}>
                    {i < replays ? "reproduced" : confirmed ? "—" : <Loader2 className="size-3 animate-spin" />}
                  </span>
                ))}
              </div>
              {confirmed ? <ChevronRight className="size-4 text-ink-3" /> : <span className="w-4" />}
            </div>
          </div>
        );
        return confirmed && id ? (
          <Link key={f.key} href={`/app/findings/${id}`} className="block transition-colors hover:bg-paper-2/40">
            {inner}
          </Link>
        ) : (
          <div key={f.key}>{inner}</div>
        );
      })}
    </div>
  );
}

/* ——— Logs ——— */

type Line = { at: number; src: string; text: string; level: "info" | "warn" | "error" | "step" };

function Logs({ run, t }: { run: Run; t: number }) {
  const s = runSummary(run, run.createdAt + t);
  const [filter, setFilter] = useState<"all" | "system" | "problems">("all");
  const [q, setQ] = useState("");
  const [follow, setFollow] = useState(true);
  const ref = useRef<HTMLDivElement>(null);

  const all = useMemo(() => {
    const lines: Line[] = s.plan.system.map((l) => ({ at: l.at, src: "feena", text: l.text, level: l.level ?? "info" }));
    for (const a of s.plan.agents) {
      for (const st of a.steps) {
        lines.push({ at: a.startAt + st.at, src: a.id, text: `${st.action}${st.detail ? ` · ${st.detail}` : ""}`, level: st.status === "fail" ? "error" : st.status === "blocked" ? "warn" : "step" });
      }
    }
    return lines.sort((x, y) => x.at - y.at);
  }, [s.plan]);

  const lines = all.filter(
    (l) =>
      l.at <= t &&
      (filter === "all" || (filter === "system" ? l.src === "feena" : l.level === "error" || l.level === "warn")) &&
      (!q || `${l.src} ${l.text}`.toLowerCase().includes(q.toLowerCase())),
  );
  const shown = lines.slice(-600);

  useEffect(() => {
    if (follow && ref.current) ref.current.scrollTop = ref.current.scrollHeight;
  }, [shown.length, follow]);

  return (
    <div className="overflow-hidden rounded-xl border border-[#2a2824] bg-night">
      <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.07] px-3 py-2">
        <Segmented
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "All" },
            { value: "system", label: "System" },
            { value: "problems", label: "Problems" },
          ]}
          className="h-7 border-white/10 bg-white/[0.04] [&>button]:text-[11.5px] [&>button]:text-white/50 [&>button[aria-selected=true]]:bg-white/10 [&>button[aria-selected=true]]:text-white"
        />
        <div className="relative min-w-[160px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-white/35" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Filter logs"
            className="h-7 w-full rounded-md border border-white/10 bg-white/[0.04] pr-2 pl-8 font-mono text-[11.5px] text-white/85 outline-none placeholder:text-white/30 focus:border-signal-glow/60"
          />
        </div>
        <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11.5px] text-white/50">
          <input type="checkbox" checked={follow} onChange={(e) => setFollow(e.target.checked)} className="accent-[var(--signal-glow)]" /> Follow
        </label>
        <button
          onClick={() => download(`feena-run-${run.number}.log`, all.filter((l) => l.at <= t).map((l) => `${clockMs(l.at)}  ${l.src.padEnd(8)}  ${l.text}`).join("\n"))}
          className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-[11.5px] text-white/50 hover:bg-white/[0.06] hover:text-white"
        >
          <Download className="size-3.5" /> Download
        </button>
      </div>
      <div ref={ref} className="h-[520px] overflow-auto px-4 py-3 font-mono text-[11.5px] leading-[1.8]">
        {lines.length > shown.length && <div className="mb-2 text-white/30">… {lines.length - shown.length} earlier lines. Download for the full log.</div>}
        {shown.map((l, i) => (
          <div key={i} className="flex gap-3">
            <span className="shrink-0 text-white/25">{clockMs(l.at)}</span>
            <span className={cn("w-[64px] shrink-0 truncate", l.src === "feena" ? "text-signal-glow" : "text-white/40")}>{l.src}</span>
            <span className={cn("min-w-0 break-words", l.level === "error" ? "text-fail-glow" : l.level === "warn" ? "text-[#f0b46a]" : l.src === "feena" ? "text-white/80" : "text-white/55")}>{l.text}</span>
          </div>
        ))}
        {s.phase !== "completed" && s.phase !== "canceled" && (
          <div className="mt-1 flex items-center gap-2 text-white/40">
            <LiveDot className="size-1.5 [&>span]:size-1.5" /> streaming
          </div>
        )}
      </div>
    </div>
  );
}

