"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PERSONAS, bugById } from "@/lib/feena/catalog";
import { allFindings } from "@/lib/feena/findings";
import { clockMs, duration } from "@/lib/feena/format";
import { agentState, currentStep, planRun } from "@/lib/feena/plan";
import { useNow, type Session } from "@/lib/feena/store";
import { AgentBadge, EmptyState, Segmented, SeverityBadge } from "./bits";
import { BlockedNote, ConsolePanel, EnvPanel, EvidencePlayer, NetworkPanel, ScreenshotGrid, StepList } from "./evidence";

export function SessionView({ session, runId, agentId }: { session: Session; runId: string; agentId: string }) {
  const now = useNow();
  const run = session.db.runs.find((r) => r.id === runId);
  const project = session.db.projects.find((p) => p.id === run?.projectId);
  const plan = run ? planRun(run) : null;
  const agent = plan?.agents.find((a) => a.id === agentId);
  const [manual, setManual] = useState<number | null>(null);
  const [tab, setTab] = useState<"console" | "network" | "screenshots" | "env">("console");
  const onIndex = useCallback((i: number) => setManual(i), []);

  if (!run || !project || !plan || !agent || project.workspaceId !== session.ws.id) {
    return (
      <EmptyState
        icon={Search}
        title="Session not found"
        body="This agent session doesn't exist in this run."
        action={
          <Link href={run ? `/app/runs/${run.id}` : "/app/runs"} className={cn(buttonVariants({ variant: "outline" }), "h-9 bg-card px-3")}>
            Back to run
          </Link>
        }
        className="mt-10"
      />
    );
  }

  const t = Math.min(now, run.canceledAt ?? Infinity) - run.createdAt;
  const state = agentState(agent, run, t);
  const live = state === "running";
  const liveIndex = state === "booting" ? 0 : live ? currentStep(agent, t) : state === "canceled" ? Math.max(0, currentStep(agent, t)) : null;
  const failIdx = agent.steps.findIndex((s) => s.status === "fail" || s.status === "blocked");
  const fallback = live ? liveIndex! : failIdx >= 0 ? failIdx : agent.steps.length - 1;
  const index = Math.min(manual ?? fallback, liveIndex ?? agent.steps.length - 1);
  const upTo = live || state === "canceled" ? t - agent.startAt : undefined;
  const pos = plan.agents.indexOf(agent);
  const prev = plan.agents[pos - 1];
  const next = plan.agents[pos + 1];
  const bug = agent.bugId ? bugById(agent.bugId) : undefined;
  const confirmed = plan.findings.find((f) => f.bugId === agent.bugId);
  const findingId = bug && confirmed && confirmed.confirmedAt <= t ? allFindings(session.db, now).find((f) => f.key === `${run.projectId}:${bug.id}`)?.id : undefined;

  const header = (
    <div>
      <div className="mb-3 flex items-center gap-1.5 text-[12.5px] text-ink-3">
        <Link href="/app/runs" className="hover:text-ink">
          Runs
        </Link>
        <ChevronRight className="size-3" />
        <Link href={`/app/runs/${run.id}`} className="hover:text-ink">
          #{run.number}
        </Link>
        <ChevronRight className="size-3" />
        <span className="font-mono text-ink-2">{agent.id}</span>
      </div>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-[22px] leading-tight font-semibold tracking-[-0.035em] text-ink">{agent.journey.name}</h1>
            <AgentBadge state={state} />
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {[PERSONAS[agent.persona].label, agent.browser, agent.viewport, agent.locale, agent.account ?? "signed out"].map((x) => (
              <span key={x} className="rounded-md border border-line bg-card px-2 py-0.5 font-mono text-[11px] text-ink-2">
                {x}
              </span>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <Link
            href={prev ? `/app/runs/${run.id}/agents/${prev.id}` : "#"}
            aria-disabled={!prev}
            className={cn(buttonVariants({ variant: "outline" }), "h-9 gap-1 bg-card px-2.5", !prev && "pointer-events-none opacity-40")}
          >
            <ChevronLeft className="size-4" /> {prev?.id ?? "Prev"}
          </Link>
          <Link
            href={next ? `/app/runs/${run.id}/agents/${next.id}` : "#"}
            aria-disabled={!next}
            className={cn(buttonVariants({ variant: "outline" }), "h-9 gap-1 bg-card px-2.5", !next && "pointer-events-none opacity-40")}
          >
            {next?.id ?? "Next"} <ChevronRight className="size-4" />
          </Link>
        </div>
      </div>
    </div>
  );

  if (state === "booting") {
    return (
      <div className="space-y-6">
        {header}
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line-strong py-24 text-center">
          <span className="font-mono text-[12px] text-ink-3">{agent.sessionId}</span>
          <div className="mt-3 text-[15px] font-medium text-ink">Waiting for a browser</div>
          <p className="mt-1 text-[13px] text-ink-3">This agent starts in {Math.max(1, Math.ceil((agent.startAt - t) / 1000))}s. Its screen appears here the moment it does.</p>
        </div>
      </div>
    );
  }


  return (
    <div className="space-y-6">
      {header}
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-5">
          <EvidencePlayer agent={agent} brand={project.brand} host={run.host} index={index} onIndex={onIndex} liveIndex={live ? liveIndex : state === "canceled" ? liveIndex : null} />
          <BlockedNote agent={agent} />
          <div className={cn("overflow-hidden rounded-xl border", tab === "console" ? "border-[#2a2824] bg-night" : "border-line bg-card")}>
            <div className={cn("flex items-center gap-2 overflow-x-auto border-b px-3 py-2", tab === "console" ? "border-white/[0.07]" : "border-line")}>
              <Segmented
                value={tab}
                onChange={setTab}
                options={[
                  { value: "console", label: "Console" },
                  { value: "network", label: "Network", count: agent.network.filter((n) => upTo === undefined || n.at <= upTo).length },
                  { value: "screenshots", label: "Screenshots", count: (liveIndex ?? agent.steps.length - 1) + 1 },
                  { value: "env", label: "Environment" },
                ]}
                className={tab === "console" ? "border-white/10 bg-white/[0.04] [&>button]:text-white/50 [&>button[aria-selected=true]]:bg-white/10 [&>button[aria-selected=true]]:text-white" : undefined}
              />
            </div>
            {tab === "console" && <ConsolePanel agent={agent} upTo={upTo} />}
            {tab === "network" && <NetworkPanel agent={agent} run={run} upTo={upTo} />}
            {tab === "screenshots" && <ScreenshotGrid agent={agent} brand={project.brand} index={index} onIndex={onIndex} max={liveIndex ?? agent.steps.length - 1} />}
            {tab === "env" && <EnvPanel agent={agent} run={run} />}
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          {bug && (
            <div className="rounded-xl border border-fail/30 bg-card p-4">
              <div className="flex items-center gap-2">
                <SeverityBadge severity={bug.severity} />
                <span className="text-[11.5px] text-ink-3">{bug.kind}</span>
                {findingId && <span className="ml-auto font-mono text-[11.5px] text-ink-3">{findingId}</span>}
              </div>
              <div className="mt-2 text-[14px] leading-snug font-medium tracking-tight text-ink">{bug.title}</div>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-3">{bug.actual}</p>
              {findingId ? (
                <Link href={`/app/findings/${findingId}`} className={cn(buttonVariants(), "mt-3 h-8 w-full gap-1.5 text-[12.5px]")}>
                  Review finding <ArrowRight className="size-3.5" />
                </Link>
              ) : (
                <div className="mt-3 rounded-md bg-paper-2/60 px-3 py-2 text-[12px] text-ink-3">Replaying from a clean session before reporting…</div>
              )}
            </div>
          )}
          <div className="overflow-hidden rounded-xl border border-line bg-card">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <span className="text-[13.5px] font-medium text-ink">Steps</span>
              <span className="font-mono text-[11px] text-ink-3">
                {live ? clockMs(t - agent.startAt) : duration(agent.endAt - agent.startAt)} · {agent.steps.length} steps
              </span>
            </div>
            <StepList agent={agent} index={index} onIndex={onIndex} liveIndex={live ? liveIndex : null} />
          </div>
          <div className="rounded-xl border border-line bg-card p-4 text-[12.5px]">
            <div className="text-[13px] font-medium text-ink">Journey goal</div>
            <p className="mt-1 leading-relaxed text-ink-3">{agent.journey.goal}</p>
            <div className="mt-3 text-[13px] font-medium text-ink">Persona</div>
            <p className="mt-1 leading-relaxed text-ink-3">{PERSONAS[agent.persona].body}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
