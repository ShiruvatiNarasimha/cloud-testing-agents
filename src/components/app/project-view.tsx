"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowUpRight, Calendar, Check, GitPullRequest, Loader2, Play, Rocket, Search, ShieldCheck, Trash2, Webhook } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { CATEGORY_LABEL } from "@/lib/feena/catalog";
import { ago, dateTime, duration } from "@/lib/feena/format";
import { agentState, runSummary } from "@/lib/feena/plan";
import { uid } from "@/lib/feena/rng";
import { projects as projectActions, runs as runActions, useFindings, useNow, useWorkspaceData, type Session } from "@/lib/feena/store";
import type { Project, Schedule } from "@/lib/feena/types";
import { CopyField, EmptyState, PhaseBadge, Segmented, SeverityBadge, Stat } from "./bits";
import { CodeView } from "./code-view";
import { Field, Select, TextInput } from "./form";
import { LaunchRunDialog } from "./launch-run";
import { AccessEditor, ConstraintsEditor, ScopeEditor, type Draft } from "./project-editors";

type Tab = "overview" | "journeys" | "access" | "limits" | "triggers" | "settings";

export function ProjectView({ session, projectId }: { session: Session; projectId: string }) {
  const params = useSearchParams();
  const router = useRouter();
  const project = session.db.projects.find((p) => p.id === projectId && p.workspaceId === session.ws.id);
  const tab = (params.get("tab") as Tab) || "overview";
  const [launch, setLaunch] = useState(false);
  const setTab = (t: Tab) => router.replace(`/app/projects/${projectId}${t === "overview" ? "" : `?tab=${t}`}`, { scroll: false });

  if (!project) {
    return (
      <EmptyState
        icon={Search}
        title="Project not found"
        body="It may have been deleted."
        action={
          <Link href="/app" className={cn(buttonVariants({ variant: "outline" }), "h-9 bg-card px-3")}>
            Back to overview
          </Link>
        }
        className="mt-10"
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-xl text-[20px] font-bold text-white" style={{ background: project.brand.color }}>
            {project.brand.name.charAt(0)}
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-[24px] leading-tight font-semibold tracking-[-0.035em] text-ink">{project.name}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-ink-3">
              <a href={project.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-mono text-[12px] text-ink-2 hover:text-ink">
                {project.url} <ArrowUpRight className="size-3" />
              </a>
              {project.verification.verifiedAt ? (
                <span className="inline-flex items-center gap-1 text-pass">
                  <ShieldCheck className="size-3.5" /> Verified
                </span>
              ) : (
                <span className="text-warn">Not verified</span>
              )}
              <span>{project.constraints.environment === "production" ? "Production, read-only" : "Staging"}</span>
            </div>
          </div>
        </div>
        <Button onClick={() => setLaunch(true)} className="h-9 gap-1.5 px-3.5">
          <Play className="size-3.5 fill-current" /> Run now
        </Button>
      </div>

      <div className="overflow-x-auto">
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: "overview", label: "Overview" },
            { value: "journeys", label: "Journeys", count: project.journeys.filter((j) => j.selected).length },
            { value: "access", label: "Access" },
            { value: "limits", label: "Limits" },
            { value: "triggers", label: "Schedules and triggers" },
            { value: "settings", label: "Settings" },
          ]}
        />
      </div>

      {tab === "overview" && <ProjectOverview session={session} project={project} />}
      {(tab === "journeys" || tab === "access" || tab === "limits") && <ProjectEditor key={tab} session={session} project={project} tab={tab} />}
      {tab === "triggers" && <Triggers session={session} project={project} />}
      {tab === "settings" && <ProjectSettings session={session} project={project} />}

      <LaunchRunDialog session={session} open={launch} onOpenChange={setLaunch} projectId={project.id} />
    </div>
  );
}

function ProjectOverview({ session, project }: { session: Session; project: Project }) {
  const now = useNow();
  const { runs } = useWorkspaceData(session);
  const findings = useFindings(session, now).filter((f) => f.projectId === project.id);
  const mine = runs.filter((r) => r.projectId === project.id);
  const recent = mine.slice(0, 10).reverse();
  const last = mine.find((r) => runSummary(r, now).phase === "completed");
  const open = findings.filter((f) => f.status === "needs_review" || f.status === "confirmed");

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Runs" value={mine.length} sub={mine[0] ? `last ${ago(mine[0].createdAt, now)}` : "none yet"} />
        <Stat label="Open findings" value={open.length} tone={open.length ? "fail" : undefined} sub={`${findings.filter((f) => f.status === "fixed").length} fixed so far`} />
        <Stat label="Journeys" value={project.journeys.filter((j) => j.selected).length} sub={`of ${project.journeys.length} discovered`} />
        <Stat label="Last run" value={last ? duration(runSummary(last, now).duration) : "—"} sub={last ? `${last.agentCount} agents · #${last.number}` : "no completed runs"} />
      </div>

      <section className="rounded-xl border border-line bg-card">
        <div className="border-b border-line px-5 py-3.5">
          <h2 className="text-[14px] font-medium text-ink">Journey health</h2>
          <p className="mt-0.5 text-[12.5px] text-ink-3">Each square is one run. Red means at least one agent hit a bug on that journey.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-[13px]">
            <tbody>
              {project.journeys
                .filter((j) => j.selected)
                .map((j) => (
                  <tr key={j.id} className="border-b border-line/70 last:border-0">
                    <td className="w-[45%] px-5 py-3">
                      <div className="font-medium text-ink">{j.name}</div>
                      <div className="mt-0.5 text-[11.5px] text-ink-3">
                        <span className="font-mono">{j.route}</span> · {CATEGORY_LABEL[j.category]}
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-1">
                        {recent.map((r) => {
                          const s = runSummary(r, now);
                          const agents = s.plan.agents.filter((a) => a.journey.templateId === j.templateId && (j.templateId !== "custom" || a.journey.id === j.id));
                          const st = agents.map((a) => agentState(a, r, s.t));
                          const c = !agents.length
                            ? "bg-paper-3"
                            : st.includes("fail")
                              ? "bg-fail"
                              : st.includes("running") || st.includes("booting")
                                ? "bg-signal/50 animate-pulse"
                                : st.every((x) => x === "blocked")
                                  ? "bg-warn"
                                  : "bg-pass";
                          return <Link key={r.id} href={`/app/runs/${r.id}`} title={`Run #${r.number}`} className={cn("size-4 rounded-[3px] transition-transform hover:scale-125", c)} />;
                        })}
                        {!recent.length && <span className="text-[12px] text-ink-3">No runs yet</span>}
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="min-w-0 rounded-xl border border-line bg-card">
          <div className="border-b border-line px-5 py-3.5 text-[14px] font-medium text-ink">Open findings</div>
          {open.length === 0 && <div className="px-5 py-10 text-center text-[13px] text-ink-3">No open findings on this app.</div>}
          {open.slice(0, 8).map((f) => (
            <Link key={f.key} href={`/app/findings/${f.id}`} className="flex items-center gap-3 border-b border-line/70 px-5 py-3 transition-colors last:border-0 hover:bg-paper-2/40">
              <SeverityBadge severity={f.severity} />
              <span className="min-w-0 flex-1 truncate text-[13.5px] text-ink">{f.bug.title}</span>
              <span className="font-mono text-[11px] text-ink-3">{f.id}</span>
            </Link>
          ))}
        </section>
        <section className="min-w-0 rounded-xl border border-line bg-card">
          <div className="border-b border-line px-5 py-3.5 text-[14px] font-medium text-ink">Runs</div>
          {mine.slice(0, 8).map((r) => {
            const s = runSummary(r, now);
            return (
              <Link key={r.id} href={`/app/runs/${r.id}`} className="flex items-center gap-3 border-b border-line/70 px-5 py-3 transition-colors last:border-0 hover:bg-paper-2/40">
                <span className="w-[40px] font-mono text-[12px] text-ink">#{r.number}</span>
                <span className="min-w-0 flex-1 truncate text-[13px] text-ink-2">{r.triggerLabel}</span>
                <PhaseBadge phase={s.phase} findings={s.findings} />
                <span className="hidden w-[60px] text-right font-mono text-[11px] text-ink-3 sm:block">{ago(r.createdAt, now)}</span>
              </Link>
            );
          })}
        </section>
      </div>
    </div>
  );
}

function ProjectEditor({ session, project, tab }: { session: Session; project: Project; tab: "journeys" | "access" | "limits" }) {
  const initial = useMemo<Draft>(() => structuredClone({ ...project, scouted: true }), [project]);
  const [draft, setDraftState] = useState<Draft>(initial);
  const dirty = JSON.stringify(draft.journeys) !== JSON.stringify(project.journeys) || JSON.stringify(draft.access) !== JSON.stringify(project.access) || JSON.stringify(draft.constraints) !== JSON.stringify(project.constraints);
  const setDraft = (fn: (d: Draft) => Draft) => setDraftState((d) => fn(d));

  return (
    <div className="pb-20">
      {tab === "journeys" && (
        <div className="space-y-6">
          <ScopeEditor draft={draft} setDraft={setDraft} ws={session.ws} />
        </div>
      )}
      {tab === "access" && <AccessEditor draft={draft} setDraft={setDraft} ws={session.ws} />}
      {tab === "limits" && <ConstraintsEditor draft={draft} setDraft={setDraft} plan={session.ws.plan} />}

      <div
        className={cn(
          "fixed inset-x-0 bottom-4 z-30 mx-auto flex w-[min(560px,calc(100%-2rem))] items-center justify-between gap-3 rounded-xl border border-line bg-card/95 px-4 py-3 shadow-[0_20px_50px_-20px_rgba(21,19,15,.45)] backdrop-blur transition-all duration-300 lg:left-[248px]",
          dirty ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0",
        )}
      >
        <span className="text-[13px] text-ink-2">Unsaved changes. They apply to the next run.</span>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={() => setDraftState(initial)} className="h-8 px-3 text-[12.5px]">
            Discard
          </Button>
          <Button
            onClick={() => {
              projectActions.update(project.id, (p) => {
                p.journeys = draft.journeys;
                p.access = draft.access;
                p.constraints = draft.constraints;
                if (draft.scout) p.scout = draft.scout;
              });
              toast.add({ title: "Saved", description: "Changes apply from the next run.", type: "success" });
            }}
            className="h-8 px-3 text-[12.5px]"
          >
            Save changes
          </Button>
        </div>
      </div>
    </div>
  );
}

const CRONS = [
  { label: "Every hour", cron: "0 * * * *" },
  { label: "Nightly at 02:00 UTC", cron: "0 2 * * *" },
  { label: "Weekdays at 07:00 UTC", cron: "0 7 * * 1-5" },
  { label: "Weekly on Monday", cron: "0 6 * * 1" },
];

function Triggers({ session, project }: { session: Session; project: Project }) {
  const router = useRouter();
  const [add, setAdd] = useState(false);
  const [kind, setKind] = useState<Schedule["kind"]>("cron");
  const [cron, setCron] = useState(CRONS[1].cron);
  const [firing, setFiring] = useState(false);
  const hook = `https://api.feena.dev/v1/hooks/deploy/${project.id.replace("prj_", "")}`;
  const key = session.ws.apiKeys.find((k) => !k.revokedAt);
  const github = session.ws.integrations.github;

  const curl = `curl -X POST https://api.feena.dev/v1/runs \\
  -H "Authorization: Bearer ${key ? `${key.prefix}…` : "fk_live_…"}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "project": "${project.id}",
    "agents": ${project.agentCount},
    "label": "deploy · $GIT_SHA"
  }'`;

  const icon = (k: Schedule["kind"]) => (k === "cron" ? <Calendar className="size-4" /> : k === "deploy" ? <Rocket className="size-4" /> : <GitPullRequest className="size-4" />);

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-line bg-card">
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <div>
            <h2 className="text-[14px] font-medium text-ink">Schedules and triggers</h2>
            <p className="mt-0.5 text-[12.5px] text-ink-3">Runs use this project’s journeys, agent count ({project.agentCount}) and limits.</p>
          </div>
          <Button onClick={() => setAdd(true)} className="h-8 px-3 text-[12.5px]">
            Add trigger
          </Button>
        </div>
        {project.schedules.length === 0 && <div className="px-5 py-10 text-center text-[13px] text-ink-3">No triggers yet. Runs only start when you click “Run now”.</div>}
        {project.schedules.map((s) => (
          <div key={s.id} className="flex items-center gap-4 border-b border-line/70 px-5 py-3.5 last:border-0">
            <span className="grid size-8 place-items-center rounded-lg border border-line bg-paper/60 text-ink-2">{icon(s.kind)}</span>
            <div className="min-w-0 flex-1">
              <div className="text-[13.5px] font-medium text-ink">{s.label}</div>
              <div className="mt-0.5 font-mono text-[11px] text-ink-3">{s.kind === "cron" ? s.cron : s.kind === "deploy" ? "POST deploy hook" : "GitHub check run"} · added {dateTime(s.createdAt)}</div>
            </div>
            <Switch
              checked={s.enabled}
              onCheckedChange={(v) => projectActions.update(project.id, (p) => void (p.schedules.find((x) => x.id === s.id)!.enabled = v))}
              className="data-checked:bg-ink"
            />
            <button
              onClick={() => projectActions.update(project.id, (p) => void (p.schedules = p.schedules.filter((x) => x.id !== s.id)))}
              className="grid size-8 place-items-center rounded-md text-ink-3 hover:bg-paper-2 hover:text-fail"
              aria-label="Remove trigger"
            >
              <Trash2 className="size-4" />
            </button>
          </div>
        ))}
      </section>

      <section className="rounded-xl border border-line bg-card">
        <div className="flex flex-col gap-3 border-b border-line px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-[14px] font-medium text-ink">
              <Webhook className="size-4" /> Deploy hook
            </h2>
            <p className="mt-0.5 text-[12.5px] text-ink-3">Call it from Vercel, Netlify or your pipeline after staging deploys.</p>
          </div>
          <Button
            variant="outline"
            disabled={firing}
            onClick={async () => {
              setFiring(true);
              await new Promise((r) => setTimeout(r, 700));
              const id = runActions.launch(project.id, { trigger: "deploy", triggerLabel: "deploy hook · test" });
              setFiring(false);
              router.push(`/app/runs/${id}`);
            }}
            className="h-8 gap-1.5 bg-card px-3 text-[12.5px]"
          >
            {firing && <Loader2 className="size-3.5 animate-spin" />} Send test event
          </Button>
        </div>
        <div className="space-y-4 p-5">
          <CopyField value={hook} />
          <CodeView code={curl} language="bash" file="Trigger a run from CI" downloadable={false} maxHeight={240} />
          {!key && (
            <p className="text-[12.5px] text-ink-3">
              You need an API key for the REST call.{" "}
              <Link href="/app/settings?tab=api" className="text-ink underline underline-offset-4">
                Create one
              </Link>
            </p>
          )}
        </div>
      </section>

      <Dialog open={add} onOpenChange={setAdd}>
        <DialogContent className="sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle>Add a trigger</DialogTitle>
            <DialogDescription>Choose when Feena should start a run on {project.host}.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Segmented
              value={kind}
              onChange={setKind}
              options={[
                { value: "cron", label: "Schedule" },
                { value: "deploy", label: "After deploy" },
                { value: "pr", label: "Pull requests" },
              ]}
            />
            {kind === "cron" && (
              <Field label="When" hint={project.constraints.window === "night" ? "Limited to 22:00–06:00 UTC by this project's limits." : undefined}>
                <Select value={cron} onChange={(e) => setCron(e.target.value)}>
                  {CRONS.map((c) => (
                    <option key={c.cron} value={c.cron}>
                      {c.label} ({c.cron})
                    </option>
                  ))}
                </Select>
              </Field>
            )}
            {kind === "deploy" && <p className="text-[13px] leading-relaxed text-ink-2">Feena starts a run each time the deploy hook is called. Duplicate calls within 2 minutes are ignored.</p>}
            {kind === "pr" &&
              (github?.connected ? (
                <p className="text-[13px] leading-relaxed text-ink-2">
                  Feena posts a check run on pull requests in <span className="font-mono text-[12px]">{github.account}</span> once their preview deploy is ready, and blocks the merge if a critical journey fails.
                </p>
              ) : (
                <p className="text-[13px] leading-relaxed text-ink-2">
                  Connect GitHub first under{" "}
                  <Link href="/app/integrations" className="text-ink underline underline-offset-4">
                    Integrations
                  </Link>
                  .
                </p>
              ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAdd(false)} className="h-9 bg-card px-3">
              Cancel
            </Button>
            <Button
              disabled={kind === "pr" && !github?.connected}
              onClick={() => {
                const label = kind === "cron" ? CRONS.find((c) => c.cron === cron)!.label : kind === "deploy" ? "After each staging deploy" : `Pull requests on ${github?.account}`;
                projectActions.update(project.id, (p) => {
                  p.schedules.push({ id: uid("sch"), kind, label, cron: kind === "cron" ? cron : undefined, enabled: true, createdAt: Date.now() });
                });
                setAdd(false);
                toast.add({ title: "Trigger added", description: label, type: "success" });
              }}
              className="h-9 px-3"
            >
              Add trigger
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ProjectSettings({ session, project }: { session: Session; project: Project }) {
  const router = useRouter();
  const now = useNow();
  const [name, setName] = useState(project.name);
  const [agents, setAgents] = useState(project.agentCount);
  const [del, setDel] = useState(false);
  const [confirm, setConfirm] = useState("");
  const [verifying, setVerifying] = useState(false);
  const runCount = session.db.runs.filter((r) => r.projectId === project.id).length;

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-line bg-card p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Project name">
            <TextInput value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Default agents per run" hint="Used by schedules, deploy hooks and “Run now”.">
            <TextInput type="number" min={1} max={100} value={agents} onChange={(e) => setAgents(Math.max(1, Math.min(100, Number(e.target.value) || 1)))} />
          </Field>
        </div>
        <div className="mt-5 flex justify-end">
          <Button
            disabled={name === project.name && agents === project.agentCount}
            onClick={() => {
              projectActions.update(project.id, (p) => {
                p.name = name.trim() || p.name;
                p.agentCount = agents;
              });
              toast.add({ title: "Project updated", type: "success" });
            }}
            className="h-9 px-3.5"
          >
            Save
          </Button>
        </div>
      </section>

      <section className="rounded-xl border border-line bg-card p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[14px] font-medium text-ink">Ownership verification</h2>
            <p className="mt-0.5 text-[12.5px] text-ink-3">
              {project.verification.verifiedAt
                ? `Verified with ${project.verification.method === "dns" ? "a DNS TXT record" : project.verification.method === "meta" ? "a meta tag" : "a verification file"} ${ago(project.verification.verifiedAt, now)}. Feena re-checks before every run.`
                : "Not verified. Runs are blocked until it is."}
            </p>
          </div>
          <Button
            variant="outline"
            disabled={verifying}
            onClick={async () => {
              setVerifying(true);
              await new Promise((r) => setTimeout(r, 1400));
              projectActions.update(project.id, (p) => void (p.verification.verifiedAt = Date.now()));
              setVerifying(false);
              toast.add({ title: `${project.host} verified`, type: "success" });
            }}
            className="h-9 gap-1.5 bg-card px-3"
          >
            {verifying ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />} {project.verification.verifiedAt ? "Re-verify now" : "Verify now"}
          </Button>
        </div>
        <div className="mt-4">
          <CopyField value={`feena-site-verification=${project.verification.token}`} />
        </div>
      </section>

      <section className="rounded-xl border border-fail/25 bg-card p-5">
        <h2 className="text-[14px] font-medium text-ink">Delete project</h2>
        <p className="mt-0.5 text-[12.5px] text-ink-3">Removes {runCount} runs, their evidence, findings and regression tests. This can’t be undone.</p>
        <Button variant="destructive" onClick={() => setDel(true)} className="mt-4 h-9 gap-1.5 px-3">
          <Trash2 className="size-3.5" /> Delete {project.host}
        </Button>
      </section>

      <Dialog open={del} onOpenChange={setDel}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>Delete {project.name}?</DialogTitle>
            <DialogDescription>
              All {runCount} runs, recordings, findings and tests for this app are deleted. Type <span className="font-mono text-ink">{project.host}</span> to confirm.
            </DialogDescription>
          </DialogHeader>
          <TextInput value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder={project.host} mono autoFocus />
          <DialogFooter>
            <Button variant="outline" onClick={() => setDel(false)} className="h-9 bg-card px-3">
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={confirm !== project.host}
              onClick={() => {
                projectActions.remove(project.id);
                router.push("/app");
                toast.add({ title: `${project.host} deleted`, type: "info" });
              }}
              className="h-9 px-3"
            >
              Delete project
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

