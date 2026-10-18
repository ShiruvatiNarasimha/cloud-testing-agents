"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Bug,
  Check,
  ChevronRight,
  CircleCheck,
  ExternalLink,
  FlaskConical,
  Info,
  Link2,
  MessageSquare,
  RotateCcw,
  Search,
  Send,
  X,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { PERSONAS } from "@/lib/feena/catalog";
import { findingAgent, testSource, type Finding } from "@/lib/feena/findings";
import { ago, dateTime } from "@/lib/feena/format";
import { findings as findingActions, useFindings, useNow, useWorkspaceData, workspace as wsActions, type Session } from "@/lib/feena/store";
import type { FindingStatus, IntegrationId, Severity } from "@/lib/feena/types";
import { Avatar, EmptyState, FindingStatusBadge, PageHeader, Segmented, SeverityBadge } from "./bits";
import { CodeView } from "./code-view";
import { ConsolePanel, EvidencePlayer, NetworkPanel } from "./evidence";
import { Field, Select, TextArea, TextInput } from "./form";
import { ConnectDialog } from "./project-editors";

/* ——— list ——— */

type Tab = FindingStatus | "all";

export function FindingsList({ session }: { session: Session }) {
  const now = useNow();
  const findings = useFindings(session, now);
  const { projects } = useWorkspaceData(session);
  const [tab, setTab] = useState<Tab>("needs_review");
  const [sev, setSev] = useState<"all" | Severity>("all");
  const [project, setProject] = useState("all");
  const [q, setQ] = useState("");

  const count = (s: Tab) => findings.filter((f) => s === "all" || f.status === s).length;
  const list = findings.filter(
    (f) =>
      (tab === "all" || f.status === tab) &&
      (sev === "all" || f.severity === sev) &&
      (project === "all" || f.projectId === project) &&
      (!q || `${f.id} ${f.bug.title} ${f.bug.kind}`.toLowerCase().includes(q.toLowerCase())),
  );
  const projectOf = new Map(projects.map((p) => [p.id, p] as const));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Findings"
        description="Failures agents observed and reproduced from a clean session. They're observations until you review the evidence and confirm them."
      />
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: "needs_review", label: "Needs review", count: count("needs_review") },
            { value: "confirmed", label: "Confirmed", count: count("confirmed") },
            { value: "fixed", label: "Fixed", count: count("fixed") },
            { value: "dismissed", label: "Dismissed", count: count("dismissed") },
            { value: "all", label: "All", count: count("all") },
          ]}
          className="max-w-full overflow-x-auto"
        />
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-ink-3" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search findings"
              className="h-8 w-[200px] rounded-lg border border-line bg-card pr-2 pl-8 text-[12.5px] text-ink outline-none placeholder:text-ink-3 focus:border-signal"
            />
          </div>
          <select value={sev} onChange={(e) => setSev(e.target.value as typeof sev)} className="h-8 rounded-lg border border-line bg-card px-2.5 text-[12.5px] text-ink-2 outline-none focus:border-signal">
            <option value="all">All severities</option>
            {(["P0", "P1", "P2", "P3"] as const).map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          {projects.length > 1 && (
            <select value={project} onChange={(e) => setProject(e.target.value)} className="h-8 rounded-lg border border-line bg-card px-2.5 text-[12.5px] text-ink-2 outline-none focus:border-signal">
              <option value="all">All projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.host}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {list.length === 0 ? (
        <EmptyState
          icon={tab === "needs_review" ? CircleCheck : Bug}
          title={findings.length === 0 ? "No findings yet" : tab === "needs_review" ? "Inbox zero" : "Nothing here"}
          body={
            findings.length === 0
              ? "When an agent observes a failure and it reproduces from a clean session, it lands here with steps, a recording and logs."
              : tab === "needs_review"
                ? "Every finding has been reviewed. New ones arrive here as runs finish."
                : "No findings match these filters."
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-line bg-card">
          {list.map((f) => {
            const p = projectOf.get(f.projectId);
            const agents = f.occurrences.reduce((n, o) => n + o.agents.length, 0);
            return (
              <Link key={f.key} href={`/app/findings/${f.id}`} className="group flex flex-col gap-2 border-b border-line px-5 py-4 transition-colors last:border-0 hover:bg-paper-2/40 md:flex-row md:items-center md:gap-5">
                <div className="flex shrink-0 items-center gap-2 md:w-[112px]">
                  <SeverityBadge severity={f.severity} />
                  <span className="font-mono text-[11.5px] text-ink-3">{f.id}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[14px] font-medium tracking-tight text-ink">{f.bug.title}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-ink-3">
                    <span>{f.bug.kind}</span>
                    <span className="text-line-strong">/</span>
                    <span className="truncate">{p?.host}</span>
                    <span className="text-line-strong">/</span>
                    <span>
                      {f.occurrences.length} run{f.occurrences.length === 1 ? "" : "s"} · {agents} agent{agents === 1 ? "" : "s"}
                    </span>
                    {f.state.issue && (
                      <span className="inline-flex items-center gap-1 rounded bg-paper-2 px-1.5 py-px font-mono text-[10.5px] text-ink-2">
                        <Link2 className="size-3" /> {f.state.issue.key}
                      </span>
                    )}
                    {f.state.testId && (
                      <span className="inline-flex items-center gap-1 rounded bg-paper-2 px-1.5 py-px text-[10.5px] text-ink-2">
                        <FlaskConical className="size-3" /> test
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-4">
                  <FindingStatusBadge status={f.status} />
                  <span className="w-[64px] text-right font-mono text-[11px] text-ink-3">{ago(f.lastSeenAt, now)}</span>
                  <ChevronRight className="hidden size-4 text-ink-3 transition-transform group-hover:translate-x-0.5 md:block" />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ——— detail ——— */

const DISMISS = ["Expected behavior", "Duplicate of an existing issue", "Can't reproduce locally", "Test environment issue", "Won't fix"];

function issueRef(provider: "linear" | "github" | "jira", f: Finding, wsName: string) {
  const n = Number(f.id.split("-")[1]) - 1200;
  if (provider === "linear") return `${wsName.slice(0, 3).toUpperCase()}-${520 + n}`;
  if (provider === "github") return `#${2310 + n}`;
  return `QA-${140 + n}`;
}

export function FindingDetail({ session, findingId }: { session: Session; findingId: string }) {
  const now = useNow();
  const router = useRouter();
  const findings = useFindings(session, now);
  const f = findings.find((x) => x.id === findingId);
  const [dismiss, setDismiss] = useState(false);
  const [reason, setReason] = useState(DISMISS[0]);
  const [issue, setIssue] = useState<"linear" | "github" | "jira" | null>(null);
  const [connect, setConnect] = useState<IntegrationId | null>(null);
  const [comment, setComment] = useState("");
  const [tab, setTab] = useState<"network" | "console">("network");
  const [stepIdx, setStepIdx] = useState<number | null>(null);
  const [showTest, setShowTest] = useState(false);

  const ctx = useMemo(() => (f ? findingAgent(session.db, f) : null), [session.db, f]);
  const project = session.db.projects.find((p) => p.id === f?.projectId);

  if (!f || !ctx || !project) {
    return (
      <EmptyState
        icon={Search}
        title="Finding not found"
        body="It may belong to a deleted project or another workspace."
        action={
          <Link href="/app/findings" className={cn(buttonVariants({ variant: "outline" }), "h-9 bg-card px-3")}>
            All findings
          </Link>
        }
        className="mt-10"
      />
    );
  }

  const { run, agent } = ctx;
  const failIdx = agent.steps.findIndex((s) => s.status === "fail");
  const index = stepIdx ?? failIdx;
  const code = testSource(project, f, run, agent);
  const test = session.db.tests.find((t) => t.id === f.state.testId);
  const ints = session.ws.integrations;
  const people = session.ws.members.filter((m) => m.status === "active");
  const steps = agent.steps.slice(0, failIdx + 1);
  const link = typeof window !== "undefined" ? `${window.location.origin}/app/findings/${f.id}` : `/app/findings/${f.id}`;

  const markdown = [
    `**${f.id} · ${f.bug.title}**`,
    "",
    f.bug.summary,
    "",
    "**Steps to reproduce**",
    ...steps.map((s, i) => `${i + 1}. ${s.action}${s.detail ? ` (${s.detail})` : ""}`),
    "",
    `**Expected:** ${f.bug.expected}`,
    `**Actual:** ${f.bug.actual}`,
    "",
    `Environment: ${agent.browser}, ${agent.viewport}, ${agent.locale} on ${run.host}`,
    `Evidence (recording, console, network): ${link}`,
  ].join("\n");

  const status = f.status;
  const createIssue = (provider: "linear" | "github" | "jira") => {
    const map = { linear: "linear", github: "github", jira: "jira" } as const;
    if (!ints[map[provider]]?.connected) {
      setConnect(map[provider]);
      return;
    }
    setIssue(provider);
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="mb-3 flex items-center gap-1.5 text-[12.5px] text-ink-3">
          <Link href="/app/findings" className="hover:text-ink">
            Findings
          </Link>
          <ChevronRight className="size-3" />
          <span className="font-mono text-ink-2">{f.id}</span>
        </div>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <FindingStatusBadge status={status} />
              <DropdownMenu>
                <DropdownMenuTrigger className="rounded outline-none focus-visible:ring-2 focus-visible:ring-signal/30" aria-label="Change severity">
                  <SeverityBadge severity={f.severity} className="cursor-pointer" />
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-[180px]">
                  {(["P0", "P1", "P2", "P3"] as const).map((s) => (
                    <DropdownMenuItem key={s} onClick={() => findingActions.setSeverity(f.key, s)}>
                      <SeverityBadge severity={s} />
                      <span className="text-[12.5px]">{{ P0: "Critical", P1: "High", P2: "Medium", P3: "Low" }[s]}</span>
                      {f.severity === s && <Check className="ml-auto" />}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              <span className="rounded-md border border-line bg-card px-2 py-0.5 text-[11.5px] text-ink-2">{f.bug.kind}</span>
              <span className="font-mono text-[11.5px] text-ink-3">{f.id}</span>
            </div>
            <h1 className="mt-3 max-w-[40ch] text-[24px] leading-[1.15] font-semibold tracking-[-0.035em] text-balance text-ink">{f.bug.title}</h1>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {status === "needs_review" && (
              <>
                <Button variant="outline" onClick={() => setDismiss(true)} className="h-9 gap-1.5 bg-card px-3">
                  <X className="size-3.5" /> Dismiss
                </Button>
                <Button onClick={() => findingActions.setStatus(f.key, "confirmed")} className="h-9 gap-1.5 px-3.5">
                  <Check className="size-3.5" /> Confirm bug
                </Button>
              </>
            )}
            {status === "confirmed" && (
              <>
                <Button variant="outline" onClick={() => setDismiss(true)} className="h-9 bg-card px-3">
                  Dismiss
                </Button>
                <Button
                  onClick={() => {
                    findingActions.setStatus(f.key, "fixed");
                    toast.add({ title: "Marked as fixed", description: "The next run won't expect this bug, and its regression test should start passing.", type: "success" });
                  }}
                  className="h-9 gap-1.5 px-3.5"
                >
                  <CircleCheck className="size-3.5" /> Mark as fixed
                </Button>
              </>
            )}
            {(status === "fixed" || status === "dismissed") && (
              <Button variant="outline" onClick={() => findingActions.setStatus(f.key, "needs_review")} className="h-9 gap-1.5 bg-card px-3">
                <RotateCcw className="size-3.5" /> Reopen
              </Button>
            )}
          </div>
        </div>
      </div>

      {status === "needs_review" && (
        <div className="flex items-start gap-2.5 rounded-xl border border-signal/20 bg-signal-soft/50 px-4 py-3 text-[13px] leading-relaxed text-ink-2">
          <Info className="mt-0.5 size-4 shrink-0 text-signal" />
          <span>
            This is an agent observation. It reproduced 3 of 3 times from a clean session, but review the recording and logs before treating it as a confirmed bug.
          </span>
        </div>
      )}
      {status === "dismissed" && f.state.dismissReason && (
        <div className="rounded-xl border border-line bg-paper-2/50 px-4 py-3 text-[13px] text-ink-2">Dismissed: {f.state.dismissReason}</div>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-6">
          <section className="rounded-xl border border-line bg-card p-5">
            <h2 className="text-[14px] font-medium text-ink">What happened</h2>
            <p className="mt-2 text-[14px] leading-relaxed text-ink-2 text-pretty">{f.bug.summary}</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-pass/20 bg-pass/[0.04] p-3.5">
                <div className="eyebrow text-pass">Expected</div>
                <p className="mt-1.5 text-[13px] leading-relaxed text-ink-2">{f.bug.expected}</p>
              </div>
              <div className="rounded-lg border border-fail/20 bg-fail/[0.04] p-3.5">
                <div className="eyebrow text-fail">Actual</div>
                <p className="mt-1.5 text-[13px] leading-relaxed text-ink-2">{f.bug.actual}</p>
              </div>
            </div>
          </section>

          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[14px] font-medium text-ink">Recording</h2>
              <Link href={`/app/runs/${run.id}/agents/${agent.id}`} className="inline-flex items-center gap-1 text-[12.5px] text-ink-3 hover:text-ink">
                Full session <ArrowUpRight className="size-3.5" />
              </Link>
            </div>
            <EvidencePlayer agent={agent} brand={project.brand} host={run.host} index={index} onIndex={setStepIdx} />
          </section>

          <section className="rounded-xl border border-line bg-card">
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
              <h2 className="text-[14px] font-medium text-ink">Steps to reproduce</h2>
              <Button
                variant="ghost"
                onClick={() => {
                  navigator.clipboard?.writeText(markdown);
                  toast.add({ title: "Copied as Markdown", type: "success" });
                }}
                className="h-7 px-2 text-[12px] text-ink-3"
              >
                Copy as Markdown
              </Button>
            </div>
            <ol className="divide-y divide-line">
              {steps.map((s, i) => (
                <li key={s.i}>
                  <button onClick={() => setStepIdx(s.i)} className={cn("flex w-full items-start gap-3 px-5 py-3 text-left transition-colors hover:bg-paper-2/40", index === s.i && "bg-signal-soft/40")}>
                    <span className={cn("mt-px grid size-5 shrink-0 place-items-center rounded-full font-mono text-[10px]", s.status === "fail" ? "bg-fail text-white" : "bg-ink text-paper")}>{i + 1}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13.5px] text-ink">{s.action}</span>
                      {s.detail && <span className="mt-0.5 block font-mono text-[11.5px] text-ink-3">{s.detail}</span>}
                      {s.status === "fail" && s.assertion && <span className="mt-1 block text-[12px] text-fail">Expected: {s.assertion}</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </section>

          <section className={cn("overflow-hidden rounded-xl border", tab === "console" ? "border-[#2a2824] bg-night" : "border-line bg-card")}>
            <div className={cn("flex items-center gap-2 overflow-x-auto border-b px-3 py-2", tab === "console" ? "border-white/[0.07]" : "border-line")}>
              <Segmented
                value={tab}
                onChange={setTab}
                options={[
                  { value: "network", label: "Network" },
                  { value: "console", label: "Console", count: agent.console.filter((c) => c.level === "error").length || undefined },
                ]}
                className={tab === "console" ? "border-white/10 bg-white/[0.04] [&>button]:text-white/50 [&>button[aria-selected=true]]:bg-white/10 [&>button[aria-selected=true]]:text-white" : undefined}
              />
            </div>
            {tab === "network" ? <NetworkPanel agent={agent} run={run} onlyFlagged /> : <ConsolePanel agent={agent} />}
          </section>

          <section className="rounded-xl border border-line bg-card">
            <div className="border-b border-line px-5 py-3.5">
              <h2 className="text-[14px] font-medium text-ink">Reproduction</h2>
              <p className="mt-0.5 text-[12.5px] text-ink-3">Replayed from a fresh browser with no cookies or cache before it was reported.</p>
            </div>
            <div className="grid gap-3 p-5 sm:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="rounded-lg border border-fail/25 bg-fail/[0.04] px-3.5 py-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] text-ink-3">replay {i + 1}</span>
                    <span className="font-mono text-[10.5px] text-fail">reproduced</span>
                  </div>
                  <div className="mt-1.5 text-[12.5px] text-ink-2">
                    {agent.browser.split(" ")[0]} · {agent.viewport} · {(4.2 + i * 0.6 + (agent.index % 3) * 0.3).toFixed(1)}s
                  </div>
                </div>
              ))}
            </div>
            <div className="border-t border-line">
              {f.occurrences
                .slice()
                .reverse()
                .map((o) => (
                  <Link key={o.runId} href={`/app/runs/${o.runId}`} className="flex items-center gap-3 border-b border-line/70 px-5 py-2.5 text-[12.5px] transition-colors last:border-0 hover:bg-paper-2/40">
                    <span className="font-mono text-ink">Run #{o.runNumber}</span>
                    <span className="text-ink-3">
                      {o.agents.length} agent{o.agents.length === 1 ? "" : "s"} · {o.agents.slice(0, 4).join(", ")}
                      {o.agents.length > 4 ? "…" : ""}
                    </span>
                    <span className="ml-auto font-mono text-[11px] text-ink-3">{dateTime(o.at)}</span>
                  </Link>
                ))}
            </div>
          </section>

          <section className="rounded-xl border border-line bg-card">
            <div className="flex flex-col gap-3 border-b border-line px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="flex items-center gap-2 text-[14px] font-medium text-ink">
                  Regression test
                  {test && (
                    <span className={cn("rounded-full px-2 py-px text-[11px]", test.runs[test.runs.length - 1]?.result === "pass" ? "bg-pass/10 text-pass" : "bg-fail/10 text-fail")}>
                      {test.runs[test.runs.length - 1]?.result === "pass" ? "passing" : "failing until fixed"}
                    </span>
                  )}
                </h2>
                <p className="mt-0.5 text-[12.5px] text-ink-3">Plain Playwright, generated from the failing steps. Review it before it joins your suite.</p>
              </div>
              {test ? (
                <Link href="/app/tests" className={cn(buttonVariants({ variant: "outline" }), "h-8 bg-card px-3 text-[12.5px]")}>
                  View in suite
                </Link>
              ) : showTest ? (
                <Button
                  onClick={() => {
                    findingActions.saveTest(f);
                    toast.add({ title: "Saved to regression suite", description: `${f.bug.test.name}`, type: "success" });
                  }}
                  className="h-8 gap-1.5 px-3 text-[12.5px]"
                >
                  <FlaskConical className="size-3.5" /> Save to suite
                </Button>
              ) : (
                <Button onClick={() => setShowTest(true)} className="h-8 gap-1.5 px-3 text-[12.5px]">
                  <FlaskConical className="size-3.5" /> Generate Playwright test
                </Button>
              )}
            </div>
            {(showTest || test) && (
              <div className="p-4">
                <CodeView code={code} file={`tests/feena/${f.bug.id}.spec.ts`} />
              </div>
            )}
          </section>

          <section className="rounded-xl border border-line bg-card">
            <div className="border-b border-line px-5 py-3.5">
              <h2 className="text-[14px] font-medium text-ink">Activity</h2>
            </div>
            <ol className="space-y-4 px-5 py-4">
              <li className="flex gap-3 text-[13px]">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-ink text-[10px] font-semibold text-paper">F</span>
                <span className="text-ink-2">
                  <span className="font-medium text-ink">Feena</span> reported this from run #{f.occurrences[0].runNumber} after 3/3 clean replays
                  <span className="ml-2 font-mono text-[11px] text-ink-3">{ago(f.firstSeenAt, now)}</span>
                </span>
              </li>
              {[
                ...f.state.history.map((h) => ({ at: h.at, kind: "h" as const, actor: h.actor, text: h.text })),
                ...f.state.comments.map((c) => ({ at: c.at, kind: "c" as const, actor: c.author, text: c.text })),
                ...f.occurrences.slice(1).map((o) => ({ at: o.at, kind: "h" as const, actor: "Feena", text: `saw this again in run #${o.runNumber}` })),
              ]
                .sort((a, b) => a.at - b.at)
                .map((e, i) => (
                  <li key={i} className="flex gap-3 text-[13px]">
                    <Avatar name={e.actor} className="size-6 text-[9px]" />
                    {e.kind === "c" ? (
                      <div className="min-w-0 flex-1 rounded-lg border border-line bg-paper/50 px-3.5 py-2.5">
                        <div className="text-[12px]">
                          <span className="font-medium text-ink">{e.actor}</span>
                          <span className="ml-2 font-mono text-[11px] text-ink-3">{ago(e.at, now)}</span>
                        </div>
                        <p className="mt-1 leading-relaxed whitespace-pre-wrap text-ink-2">{e.text}</p>
                      </div>
                    ) : (
                      <span className="text-ink-2">
                        <span className="font-medium text-ink">{e.actor}</span> {e.text}
                        <span className="ml-2 font-mono text-[11px] text-ink-3">{ago(e.at, now)}</span>
                      </span>
                    )}
                  </li>
                ))}
            </ol>
            <form
              className="flex items-end gap-2 border-t border-line px-5 py-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (!comment.trim()) return;
                findingActions.comment(f.key, comment.trim());
                setComment("");
              }}
            >
              <TextArea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Leave a comment for your team…"
                className="min-h-[44px] text-[13.5px]"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) e.currentTarget.form?.requestSubmit();
                }}
              />
              <Button type="submit" disabled={!comment.trim()} className="h-10 shrink-0 gap-1.5 px-3">
                <MessageSquare className="size-3.5" /> Comment
              </Button>
            </form>
          </section>
        </div>

        <aside className="min-w-0 space-y-4">
          <div className="rounded-xl border border-line bg-card">
            <div className="border-b border-line px-4 py-3 text-[13px] font-medium text-ink">Details</div>
            <dl className="divide-y divide-line text-[12.5px]">
              {(
                [
                  ["Project", <Link key="p" href={`/app/projects/${project.id}`} className="font-mono text-[11.5px] hover:underline">{project.host}</Link>],
                  ["Journey", agent.journey.name],
                  ["Found by", <Link key="a" href={`/app/runs/${run.id}/agents/${agent.id}`} className="font-mono text-[11.5px] hover:underline">{agent.id} · run #{run.number}</Link>],
                  ["Persona", PERSONAS[agent.persona].label],
                  ["Browser", `${agent.browser} · ${agent.viewport}`],
                  ["Locale", agent.locale],
                  ["First seen", dateTime(f.firstSeenAt)],
                  ["Last seen", ago(f.lastSeenAt, now)],
                  ["Occurrences", `${f.occurrences.length} run${f.occurrences.length === 1 ? "" : "s"}`],
                ] as [string, React.ReactNode][]
              ).map(([k, v]) => (
                <div key={k} className="flex items-start justify-between gap-4 px-4 py-2.5">
                  <dt className="shrink-0 text-ink-3">{k}</dt>
                  <dd className="min-w-0 text-right text-ink">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="rounded-xl border border-line bg-card p-4">
            <Field label="Assignee">
              <Select value={f.state.assignee ?? ""} onChange={(e) => e.target.value && findingActions.assign(f.key, e.target.value)} className="h-9 text-[13px]">
                <option value="">Unassigned</option>
                {people.map((m) => (
                  <option key={m.id} value={m.name}>
                    {m.name}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <div className="rounded-xl border border-line bg-card p-4">
            <div className="text-[13px] font-medium text-ink">Issue tracker</div>
            {f.state.issue ? (
              <a href={f.state.issue.url} target="_blank" rel="noreferrer" className="mt-3 flex items-center gap-2.5 rounded-lg border border-line bg-paper/50 px-3 py-2.5 transition-colors hover:border-line-strong">
                <ProviderMark id={f.state.issue.provider} />
                <span className="min-w-0 flex-1">
                  <span className="block font-mono text-[12px] text-ink">{f.state.issue.key}</span>
                  <span className="block truncate text-[11.5px] text-ink-3">{f.bug.title}</span>
                </span>
                <ExternalLink className="size-3.5 text-ink-3" />
              </a>
            ) : (
              <div className="mt-3 space-y-1.5">
                {(["linear", "github", "jira"] as const).map((p) => (
                  <button key={p} onClick={() => createIssue(p)} className="flex w-full items-center gap-2.5 rounded-lg border border-line bg-paper/40 px-3 py-2 text-left text-[12.5px] text-ink-2 transition-colors hover:border-line-strong hover:text-ink">
                    <ProviderMark id={p} />
                    Create {p === "linear" ? "Linear issue" : p === "github" ? "GitHub issue" : "Jira ticket"}
                    {!ints[p]?.connected && <span className="ml-auto text-[11px] text-ink-3">Connect</span>}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-line bg-card p-4">
            <div className="text-[13px] font-medium text-ink">Share</div>
            <div className="mt-3 flex flex-col gap-1.5">
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(link);
                  toast.add({ title: "Link copied", type: "success" });
                }}
                className="flex items-center gap-2.5 rounded-lg border border-line bg-paper/40 px-3 py-2 text-left text-[12.5px] text-ink-2 hover:border-line-strong hover:text-ink"
              >
                <Link2 className="size-3.5" /> Copy link
              </button>
              <button
                onClick={() => {
                  if (!ints.slack?.connected) return setConnect("slack");
                  toast.add({ title: `Sent to ${ints.slack.account}`, description: `${f.id} with recording and steps`, type: "success" });
                }}
                className="flex items-center gap-2.5 rounded-lg border border-line bg-paper/40 px-3 py-2 text-left text-[12.5px] text-ink-2 hover:border-line-strong hover:text-ink"
              >
                <Send className="size-3.5" /> Send to Slack
                {!ints.slack?.connected && <span className="ml-auto text-[11px] text-ink-3">Connect</span>}
              </button>
            </div>
          </div>
        </aside>
      </div>

      <Dialog open={dismiss} onOpenChange={setDismiss}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>Dismiss {f.id}?</DialogTitle>
            <DialogDescription>Dismissed findings stay searchable. If agents see the same failure again, it’s attached here instead of opening a new finding.</DialogDescription>
          </DialogHeader>
          <Field label="Reason">
            <Select value={reason} onChange={(e) => setReason(e.target.value)}>
              {DISMISS.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </Select>
          </Field>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDismiss(false)} className="h-9 bg-card px-3">
              Cancel
            </Button>
            <Button
              onClick={() => {
                findingActions.setStatus(f.key, "dismissed", reason);
                setDismiss(false);
                router.push("/app/findings");
              }}
              className="h-9 px-3"
            >
              Dismiss finding
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <IssueDialog
        provider={issue}
        onOpenChange={(v) => !v && setIssue(null)}
        title={`${f.bug.title}`}
        body={markdown}
        refKey={issue ? issueRef(issue, f, session.ws.name) : ""}
        account={issue ? ints[issue]?.account : undefined}
        onCreate={(key) => {
          findingActions.linkIssue(f.key, issue!, key);
          toast.add({ title: `Created ${key}`, description: f.bug.title, type: "success" });
        }}
      />
      {connect && (
        <ConnectDialog
          open
          onOpenChange={(v) => !v && setConnect(null)}
          name={{ linear: "Linear", github: "GitHub", jira: "Jira", slack: "Slack", greptile: "Greptile", pagerduty: "PagerDuty" }[connect]}
          account={{ linear: `${session.ws.name} · ${session.ws.name.slice(0, 3).toUpperCase()}`, github: `${session.ws.slug}/web`, jira: `${session.ws.slug}.atlassian.net`, slack: "#qa-alerts", greptile: `${session.ws.slug}/web`, pagerduty: "QA on-call" }[connect]}
          scopes={connect === "slack" ? ["Post messages to one channel"] : ["Create and update issues", "Read projects and teams"]}
          onConnect={(acct) => wsActions.connect(connect, acct)}
        />
      )}
    </div>
  );
}

export function ProviderMark({ id }: { id: string }) {
  const m: Record<string, [string, string]> = {
    linear: ["#5e6ad2", "L"],
    github: ["#1f2328", "G"],
    jira: ["#0c66e4", "J"],
    slack: ["#4a154b", "S"],
    greptile: ["#1b1a18", "G"],
    pagerduty: ["#06ac38", "P"],
  };
  const [bg, ch] = m[id] ?? ["#75706a", "?"];
  return (
    <span className="grid size-5 shrink-0 place-items-center rounded-[5px] text-[10px] font-bold text-white" style={{ background: bg, color: id === "greptile" ? "#c4f25a" : "white" }}>
      {ch}
    </span>
  );
}

function IssueDialog({
  provider,
  onOpenChange,
  title,
  body,
  refKey,
  account,
  onCreate,
}: {
  provider: "linear" | "github" | "jira" | null;
  onOpenChange: (v: boolean) => void;
  title: string;
  body: string;
  refKey: string;
  account?: string;
  onCreate: (key: string) => void;
}) {
  const [t, setT] = useState(title);
  const [b, setB] = useState(body);
  const [busy, setBusy] = useState(false);
  const name = provider === "linear" ? "Linear" : provider === "github" ? "GitHub" : "Jira";
  return (
    <Dialog open={provider !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {provider && <ProviderMark id={provider} />} New {name} {provider === "jira" ? "ticket" : "issue"}
          </DialogTitle>
          <DialogDescription>In {account}. Steps, expected and actual results, and a link to the evidence are included.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <Field label="Title">
            <TextInput value={t} onChange={(e) => setT(e.target.value)} />
          </Field>
          <Field label="Description">
            <TextArea value={b} onChange={(e) => setB(e.target.value)} className="min-h-[220px] font-mono text-[12px]" />
          </Field>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} className="h-9 bg-card px-3">
            Cancel
          </Button>
          <Button
            disabled={busy || !t.trim()}
            onClick={async () => {
              setBusy(true);
              await new Promise((r) => setTimeout(r, 800));
              onCreate(refKey);
              setBusy(false);
              onOpenChange(false);
            }}
            className="h-9 px-3"
          >
            {busy ? "Creating…" : `Create ${refKey}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

