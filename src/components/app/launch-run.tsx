"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, Globe, Play, Plus, ShieldCheck } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CATEGORY_LABEL, PERSONA_ORDER, PERSONAS, PLANS, REGIONS } from "@/lib/feena/catalog";
import { duration } from "@/lib/feena/format";
import { agentMinutes, planRun } from "@/lib/feena/plan";
import { runs as runActions, useNow, useWorkspaceData, type Session } from "@/lib/feena/store";
import type { Constraints, Journey, Project, Run } from "@/lib/feena/types";
import { Checkmark, Select } from "./form";

/* Runs a throwaway plan to quote duration and agent-minutes before launch. */
export function estimate(project: Project, journeys: Journey[], agents: number, region: string) {
  const fake: Run = {
    id: `estimate:${project.id}:${agents}:${journeys.map((j) => j.id).join(",")}:${JSON.stringify(project.constraints)}`,
    number: 0,
    projectId: project.id,
    host: project.host,
    createdAt: 0,
    createdBy: "",
    trigger: "manual",
    seed: "estimate",
    agentCount: agents,
    journeys,
    constraints: project.constraints,
    authMode: project.access.mode,
    accounts: project.access.accounts.map((a) => a.username),
    captchaBypass: Boolean(project.access.captchaBypass),
    fixed: [],
    region,
  };
  const plan = planRun(fake);
  return { ms: plan.doneAt, minutes: agentMinutes(plan, plan.doneAt) };
}

export function personasFor(c: Constraints) {
  return PERSONA_ORDER.filter(
    (p) => (p !== "mobile" || c.viewports.includes("mobile")) && (p !== "locale" || c.locales.length > 1) && (p !== "slow" || c.network !== "none"),
  );
}

export function LaunchRunDialog({
  session,
  open,
  onOpenChange,
  projectId,
}: {
  session: Session;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  projectId?: string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto p-0 sm:max-w-[600px]">
        {open && <LaunchForm session={session} projectId={projectId} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function LaunchForm({ session, projectId, onDone }: { session: Session; projectId?: string; onDone: () => void }) {
  const router = useRouter();
  const now = useNow();
  const { projects, runs } = useWorkspaceData(session);
  const plan = PLANS[session.ws.plan];
  const [pid, setPid] = useState(projectId ?? projects[projects.length - 1]?.id ?? "");
  const project = projects.find((p) => p.id === pid);
  const [picked, setPicked] = useState<Set<string>>(() => new Set(project?.journeys.filter((j) => j.selected).map((j) => j.id)));
  const [agents, setAgents] = useState(() => Math.min(project?.agentCount ?? 8, plan.maxAgents));

  const journeys = useMemo(() => project?.journeys.filter((j) => picked.has(j.id)) ?? [], [project, picked]);
  const est = useMemo(() => (project && journeys.length ? estimate(project, journeys, agents, session.ws.region) : null), [project, journeys, agents, session.ws.region]);

  const monthStart = new Date(new Date(now).getFullYear(), new Date(now).getMonth(), 1).getTime();
  const used = runs.filter((r) => r.createdAt >= monthStart).reduce((m, r) => m + agentMinutes(planRun(r), Math.min(now, r.canceledAt ?? Infinity) - r.createdAt), 0);
  const left = Math.max(0, plan.minutes - used);

  if (!project) {
    return (
      <div className="p-6">
        <DialogHeader>
          <DialogTitle>Start a run</DialogTitle>
          <DialogDescription>Add a staging app first. Feena needs a URL it can verify before agents can visit it.</DialogDescription>
        </DialogHeader>
        <Link href="/app/projects/new" onClick={onDone} className={cn(buttonVariants(), "mt-5 h-9 gap-1.5 px-3")}>
          <Plus className="size-4" /> Add a staging app
        </Link>
      </div>
    );
  }

  const personas = personasFor(project.constraints).slice(0, Math.max(1, Math.ceil(agents / Math.max(1, journeys.length))));
  const verified = Boolean(project.verification.verifiedAt);
  const over = est ? est.minutes > left : false;

  return (
    <>
      <div className="border-b border-line px-6 pt-6 pb-5">
        <DialogHeader>
          <DialogTitle className="text-[17px] tracking-tight">Start a run</DialogTitle>
          <DialogDescription>Agents run in isolated headless browsers in the cloud. You can watch them live and stop the run at any time.</DialogDescription>
        </DialogHeader>
        {projects.length > 1 && (
          <div className="mt-4">
            <Select
              value={pid}
              onChange={(e) => {
                const p = projects.find((x) => x.id === e.target.value);
                setPid(e.target.value);
                setPicked(new Set(p?.journeys.filter((j) => j.selected).map((j) => j.id)));
                setAgents(Math.min(p?.agentCount ?? 8, plan.maxAgents));
              }}
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.host}
                </option>
              ))}
            </Select>
          </div>
        )}
      </div>

      <div className="space-y-6 px-6 py-5">
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[13px] font-medium text-ink">Journeys</span>
            <button
              className="text-[12px] text-ink-3 hover:text-ink"
              onClick={() => setPicked(picked.size === project.journeys.length ? new Set() : new Set(project.journeys.map((j) => j.id)))}
            >
              {picked.size === project.journeys.length ? "Clear" : "Select all"}
            </button>
          </div>
          <div className="max-h-[220px] divide-y divide-line overflow-y-auto rounded-xl border border-line bg-card">
            {project.journeys.map((j) => (
              <div key={j.id} className="flex items-center gap-3 px-3.5 py-2.5">
                <Checkmark
                  checked={picked.has(j.id)}
                  onChange={(v) => {
                    const next = new Set(picked);
                    if (v) next.add(j.id);
                    else next.delete(j.id);
                    setPicked(next);
                  }}
                  label={<span className="text-[13.5px] text-ink">{j.name}</span>}
                  className="min-w-0 flex-1"
                />
                <span className="hidden font-mono text-[10.5px] text-ink-3 sm:inline">{j.route}</span>
                <span className="rounded bg-paper-2 px-1.5 py-px text-[10.5px] text-ink-3">{CATEGORY_LABEL[j.category]}</span>
              </div>
            ))}
            {!project.journeys.length && <div className="px-4 py-6 text-center text-[13px] text-ink-3">No journeys yet. Scout the app from the project page.</div>}
          </div>
        </div>

        <div>
          <div className="mb-3 flex items-center justify-between">
            <span className="text-[13px] font-medium text-ink">Agents</span>
            <span className="font-mono text-[13px] text-ink tabular-nums">
              {agents} <span className="text-ink-3">/ {plan.maxAgents}</span>
            </span>
          </div>
          <Slider value={agents} min={1} max={plan.maxAgents} onValueChange={(v) => setAgents(Array.isArray(v) ? v[0] : (v as number))} />
          <div className="mt-3 flex flex-wrap gap-1.5">
            {personas.map((p) => (
              <span key={p} className="rounded-full border border-line bg-card px-2 py-0.5 text-[11.5px] text-ink-2">
                {PERSONAS[p].label}
              </span>
            ))}
          </div>
          <p className="mt-2 text-[12.5px] text-ink-3">
            Agents are spread across journeys. The first on each journey follows the main path, the rest try missing inputs, double-clicks, the back button and more.
          </p>
        </div>

        <div className="grid grid-cols-3 divide-x divide-line rounded-xl border border-line bg-paper-2/40">
          {[
            ["Est. duration", est ? `~${duration(est.ms)}` : "—"],
            ["Agent-minutes", est ? `~${est.minutes.toFixed(1)}` : "—"],
            ["Left this month", Math.round(left).toLocaleString("en-US")],
          ].map(([k, v]) => (
            <div key={k} className="px-4 py-3">
              <div className="eyebrow text-ink-3">{k}</div>
              <div className="mt-1 text-[16px] font-semibold tracking-tight text-ink tabular-nums">{v}</div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px] text-ink-3">
          <span className="inline-flex items-center gap-1.5">
            <Globe className="size-3.5" /> {REGIONS[session.ws.region].label} · {project.host}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="size-3.5" />
            {project.constraints.environment === "production" ? "Production, read-only" : "Staging"} · payments {project.constraints.payments === "sandbox" ? "sandbox only" : "never submitted"} · {project.constraints.maxRps} req/s
          </span>
        </div>

        {!verified && (
          <div className="flex items-start gap-2.5 rounded-lg border border-warn/30 bg-warn/[0.06] px-3.5 py-3 text-[13px] text-ink-2">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warn" />
            <span>
              {project.host} isn’t verified yet. Feena only sends agents to URLs you’ve proven you own.{" "}
              <Link href={`/app/projects/${project.id}?tab=settings`} onClick={onDone} className="font-medium text-ink underline underline-offset-2">
                Verify now
              </Link>
            </span>
          </div>
        )}
        {over && (
          <div className="flex items-start gap-2.5 rounded-lg border border-warn/30 bg-warn/[0.06] px-3.5 py-3 text-[13px] text-ink-2">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warn" />
            This run needs more agent-minutes than you have left this month. Lower the agent count or upgrade your plan.
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-line bg-paper-2/30 px-6 py-4">
        <Link href={`/app/projects/${project.id}?tab=limits`} onClick={onDone} className="text-[12.5px] text-ink-3 hover:text-ink">
          Edit limits
        </Link>
        <Button
          disabled={!journeys.length || !verified || over}
          onClick={() => {
            const id = runActions.launch(project.id, { agentCount: agents, journeys });
            onDone();
            router.push(`/app/runs/${id}`);
          }}
          className="h-9 gap-1.5 px-3.5"
        >
          <Play className="size-3.5 fill-current" />
          Launch {agents} agent{agents === 1 ? "" : "s"}
        </Button>
      </div>
    </>
  );
}
