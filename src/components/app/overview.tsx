"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronRight, Globe, KeyRound, ListChecks, Play, ShieldCheck, Sliders } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PLANS } from "@/lib/feena/catalog";
import { ago, duration } from "@/lib/feena/format";
import { agentMinutes, agentState, isActive, planRun, runSummary } from "@/lib/feena/plan";
import { useFindings, useNow, useWorkspaceData, type Session } from "@/lib/feena/store";
import type { Run } from "@/lib/feena/types";
import { FindingStatusBadge, LiveDot, PageHeader, PhaseBadge, SeverityBadge, Stat } from "./bits";

export function Overview({ session }: { session: Session }) {
  const now = useNow();
  const { projects, runs, tests } = useWorkspaceData(session);
  const findings = useFindings(session, now);
  const hour = new Date(now).getHours();
  const greet = hour < 5 ? "Working late" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const first = session.user.name.split(" ")[0];

  if (!projects.length) return <FirstRun session={session} greet={`${greet}, ${first}`} />;

  const live = runs.filter((r) => isActive(runSummary(r, now).phase));
  const week = runs.filter((r) => r.createdAt > now - 7 * 86400000);
  const review = findings.filter((f) => f.status === "needs_review");
  const open = findings.filter((f) => f.status === "confirmed");
  const passing = tests.filter((t) => t.runs[t.runs.length - 1]?.result === "pass").length;
  const monthStart = new Date(new Date(now).getFullYear(), new Date(now).getMonth(), 1).getTime();
  const minutes = runs.filter((r) => r.createdAt >= monthStart).reduce((m, r) => m + agentMinutes(planRun(r), Math.min(now, r.canceledAt ?? Infinity) - r.createdAt), 0);
  const plan = PLANS[session.ws.plan];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${greet}, ${first}`}
        description={
          review.length
            ? `${review.length} finding${review.length === 1 ? "" : "s"} waiting for review across ${projects.length} app${projects.length === 1 ? "" : "s"}.`
            : "Nothing waiting for review. Agents will report here as runs finish."
        }
      />

      {live.map((r) => (
        <LiveRun key={r.id} run={r} now={now} />
      ))}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label="Runs this week" value={week.length} sub={`${week.reduce((n, r) => n + r.agentCount, 0).toLocaleString("en-US")} agent sessions`} />
        <Stat label="Needs review" value={review.length} tone={review.length ? "signal" : undefined} sub="observations to check" />
        <Stat label="Open bugs" value={open.length} tone={open.length ? "fail" : undefined} sub={`${open.filter((f) => f.severity === "P0" || f.severity === "P1").length} high severity`} />
        <Stat label="Regression tests" value={tests.length} sub={`${passing} passing · ${tests.length - passing} failing`} />
        <Stat label="Agent-minutes" value={Math.round(minutes).toLocaleString("en-US")} sub={`of ${plan.minutes.toLocaleString("en-US")} this month`} className="col-span-2 lg:col-span-1" />
      </div>

      <RunChart runs={runs.slice(0, 20).reverse()} now={now} />

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="min-w-0 rounded-xl border border-line bg-card">
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
            <h2 className="text-[14px] font-medium text-ink">Needs review</h2>
            <Link href="/app/findings" className="inline-flex items-center gap-1 text-[12.5px] text-ink-3 hover:text-ink">
              All findings <ChevronRight className="size-3.5" />
            </Link>
          </div>
          {review.length === 0 ? (
            <div className="px-5 py-10 text-center text-[13px] text-ink-3">You’re caught up.</div>
          ) : (
            review.slice(0, 6).map((f) => (
              <Link key={f.key} href={`/app/findings/${f.id}`} className="flex items-center gap-3 border-b border-line/70 px-5 py-3 transition-colors last:border-0 hover:bg-paper-2/40">
                <SeverityBadge severity={f.severity} />
                <span className="min-w-0 flex-1 truncate text-[13.5px] text-ink">{f.bug.title}</span>
                <span className="shrink-0 font-mono text-[11px] text-ink-3">{ago(f.firstSeenAt, now)}</span>
              </Link>
            ))
          )}
        </section>

        <section className="min-w-0 rounded-xl border border-line bg-card">
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
            <h2 className="text-[14px] font-medium text-ink">Recent runs</h2>
            <Link href="/app/runs" className="inline-flex items-center gap-1 text-[12.5px] text-ink-3 hover:text-ink">
              All runs <ChevronRight className="size-3.5" />
            </Link>
          </div>
          {runs.slice(0, 6).map((r) => {
            const s = runSummary(r, now);
            return (
              <Link key={r.id} href={`/app/runs/${r.id}`} className="flex items-center gap-3 border-b border-line/70 px-5 py-3 transition-colors last:border-0 hover:bg-paper-2/40">
                <span className="w-[44px] shrink-0 font-mono text-[12px] text-ink">#{r.number}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] text-ink-2">{r.triggerLabel ?? r.trigger}</span>
                  <span className="block truncate font-mono text-[11px] text-ink-3">
                    {r.host} · {r.agentCount} agents
                  </span>
                </span>
                <PhaseBadge phase={s.phase} findings={s.findings} />
                <span className="hidden w-[60px] shrink-0 text-right font-mono text-[11px] text-ink-3 sm:block">{ago(r.createdAt, now)}</span>
              </Link>
            );
          })}
        </section>
      </div>

      {open.length > 0 && (
        <section className="rounded-xl border border-line bg-card">
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
            <h2 className="text-[14px] font-medium text-ink">Confirmed and still open</h2>
            <span className="text-[12px] text-ink-3">Regression tests fail until these are fixed</span>
          </div>
          {open.slice(0, 6).map((f) => (
            <Link key={f.key} href={`/app/findings/${f.id}`} className="flex items-center gap-3 border-b border-line/70 px-5 py-3 transition-colors last:border-0 hover:bg-paper-2/40">
              <SeverityBadge severity={f.severity} />
              <span className="font-mono text-[11.5px] text-ink-3">{f.id}</span>
              <span className="min-w-0 flex-1 truncate text-[13.5px] text-ink">{f.bug.title}</span>
              {f.state.issue && <span className="hidden font-mono text-[11px] text-ink-3 sm:inline">{f.state.issue.key}</span>}
              {f.state.assignee && <span className="hidden text-[12px] text-ink-3 md:inline">{f.state.assignee}</span>}
              <FindingStatusBadge status={f.status} />
            </Link>
          ))}
        </section>
      )}
    </div>
  );
}

function LiveRun({ run, now }: { run: Run; now: number }) {
  const s = runSummary(run, now);
  return (
    <Link href={`/app/runs/${run.id}`} className="group block overflow-hidden rounded-xl border border-signal/25 bg-card transition-shadow hover:shadow-[0_20px_40px_-30px_rgba(42,69,255,.5)]">
      <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <LiveDot />
          <div className="min-w-0">
            <div className="text-[14px] font-medium text-ink">
              Run #{run.number} is {s.phase === "provisioning" ? "starting browsers" : s.phase === "confirming" ? "confirming findings" : s.phase === "queued" ? "queued" : "exploring"}
            </div>
            <div className="mt-0.5 truncate text-[12.5px] text-ink-3">
              {run.host} · {s.running} of {run.agentCount} agents running · {s.observed} failure{s.observed === 1 ? "" : "s"} observed · {duration(s.t)}
            </div>
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 text-[13px] font-medium text-signal">
          Watch live <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
      <div className="h-1 bg-signal-soft">
        <div className="h-full bg-signal transition-[width] duration-500" style={{ width: `${s.progress * 100}%` }} />
      </div>
    </Link>
  );
}

/* Agent outcomes per run, stacked. Status colors: pass / fail / blocked. */
function RunChart({ runs, now }: { runs: Run[]; now: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const data = useMemo(
    () =>
      runs.map((r) => {
        const s = runSummary(r, now);
        return { run: r, pass: s.passed, fail: s.failed, blocked: s.blocked, total: r.agentCount, findings: s.findings, phase: s.phase };
      }),
    [runs, now],
  );
  if (!data.length) return null;
  const max = Math.max(...data.map((d) => d.total), 1);
  const H = 160;
  const h = hover !== null ? data[hover] : null;
  return (
    <section className="rounded-xl border border-line bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
        <div>
          <h2 className="text-[14px] font-medium text-ink">Agent outcomes by run</h2>
          <p className="mt-0.5 text-[12.5px] text-ink-3">Last {data.length} runs, oldest first</p>
        </div>
        <div className="flex items-center gap-4 text-[12px] text-ink-2">
          {[
            ["bg-pass", "Passed"],
            ["bg-fail", "Failed"],
            ["bg-warn", "Blocked"],
          ].map(([c, l]) => (
            <span key={l} className="inline-flex items-center gap-1.5">
              <span className={cn("size-2.5 rounded-[3px]", c)} /> {l}
            </span>
          ))}
        </div>
      </div>
      <div className="relative px-5 pt-5 pb-4">
        <div className="relative" style={{ height: H }} onMouseLeave={() => setHover(null)}>
          {[0.5, 1].map((g) => (
            <div key={g} className="absolute inset-x-0 border-t border-dashed border-line" style={{ bottom: g * H }}>
              <span className="absolute -top-2 -left-0 bg-card pr-1 font-mono text-[10px] text-ink-3">{Math.round(max * g)}</span>
            </div>
          ))}
          <div className="absolute inset-x-0 bottom-0 border-t border-line-strong" />
          <div className="absolute inset-0 flex items-end gap-1.5 pl-7 sm:gap-2.5">
            {data.map((d, i) => (
              <Link
                key={d.run.id}
                href={`/app/runs/${d.run.id}`}
                onMouseEnter={() => setHover(i)}
                onFocus={() => setHover(i)}
                className="group relative flex h-full flex-1 flex-col justify-end"
                aria-label={`Run ${d.run.number}: ${d.pass} passed, ${d.fail} failed, ${d.blocked} blocked`}
              >
                <div className={cn("mx-auto flex w-full max-w-[22px] flex-col gap-[2px] transition-opacity", hover !== null && hover !== i && "opacity-40")}>
                  {d.blocked > 0 && <div className="rounded-t-[4px] bg-warn" style={{ height: (d.blocked / max) * (H - 8) }} />}
                  {d.fail > 0 && <div className={cn("bg-fail", !d.blocked && "rounded-t-[4px]")} style={{ height: (d.fail / max) * (H - 8) }} />}
                  <div className={cn("bg-pass", !d.blocked && !d.fail && "rounded-t-[4px]", d.phase !== "completed" && "opacity-50")} style={{ height: Math.max(2, (d.pass / max) * (H - 8)) }} />
                </div>
              </Link>
            ))}
          </div>
          {h && hover !== null && (
            <div
              className="pointer-events-none absolute -top-2 z-10 w-[190px] -translate-x-1/2 -translate-y-full rounded-lg border border-line bg-card px-3 py-2.5 text-[12px] shadow-[0_12px_32px_-16px_rgba(21,19,15,.4)]"
              style={{ left: `calc(28px + ${((hover + 0.5) / data.length) * 100}% - ${((hover + 0.5) / data.length) * 28}px)` }}
            >
              <div className="font-medium text-ink">
                Run #{h.run.number} <span className="font-normal text-ink-3">· {ago(h.run.createdAt, now)}</span>
              </div>
              <div className="mt-1 truncate text-ink-3">{h.run.triggerLabel}</div>
              <div className="mt-2 space-y-0.5 font-mono text-[11px]">
                <div className="flex justify-between text-ink-2">
                  <span>passed</span>
                  <span>{h.pass}</span>
                </div>
                <div className="flex justify-between text-ink-2">
                  <span>failed</span>
                  <span>{h.fail}</span>
                </div>
                <div className="flex justify-between text-ink-2">
                  <span>blocked</span>
                  <span>{h.blocked}</span>
                </div>
                <div className="flex justify-between border-t border-line pt-1 text-ink">
                  <span>findings</span>
                  <span>{h.findings}</span>
                </div>
              </div>
            </div>
          )}
        </div>
        <div className="mt-2 flex gap-1.5 pl-7 sm:gap-2.5">
          {data.map((d) => (
            <span key={d.run.id} className="flex-1 truncate text-center font-mono text-[10px] text-ink-3">
              {d.run.number}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

function FirstRun({ session, greet }: { session: Session; greet: string }) {
  const items = [
    { icon: Globe, t: "A staging URL", b: "Public, and yours. Feena verifies ownership with a meta tag, DNS record or file." },
    { icon: KeyRound, t: "A way in", b: "Test accounts, basic auth or a bypass header if staging is protected." },
    { icon: ListChecks, t: "What to test", b: "Feena scouts the app and suggests journeys. Add your own goals in plain English." },
    { icon: Sliders, t: "Limits", b: "Paths, guardrails, load and budget. Agents stop instead of crossing them." },
  ];
  return (
    <div className="space-y-8">
      <PageHeader title={greet} description={`Welcome to ${session.ws.name}. Let's point Feena at your staging app and get your first bugs.`} />
      <div className="overflow-hidden rounded-2xl border border-line bg-card">
        <div className="grid gap-0 lg:grid-cols-[1.1fr_1fr]">
          <div className="p-7 md:p-9">
            <div className="eyebrow flex items-center gap-2 text-ink-3">
              <span className="size-1.5 rounded-full bg-signal" /> About 4 minutes
            </div>
            <h2 className="mt-4 max-w-[22ch] text-[26px] leading-[1.1] font-semibold tracking-[-0.04em] text-ink">Add your first staging app</h2>
            <p className="mt-3 max-w-[48ch] text-[14.5px] leading-relaxed text-ink-3">
              Agents run in headless browsers in the cloud. You won’t see windows open on your machine. You’ll watch live screens, logs and evidence here.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href="/app/projects/new" className={cn(buttonVariants(), "h-10 gap-1.5 px-4 text-[14px]")}>
                <Play className="size-3.5 fill-current" /> Add a staging app
              </Link>
              <span className="inline-flex items-center gap-1.5 text-[12.5px] text-ink-3">
                <ShieldCheck className="size-3.5" /> Nothing runs until you approve it
              </span>
            </div>
          </div>
          <div className="border-t border-line bg-paper-2/40 p-7 md:p-9 lg:border-t-0 lg:border-l">
            <div className="eyebrow text-ink-3">What you’ll need</div>
            <ul className="mt-5 space-y-5">
              {items.map(({ icon: I, t, b }) => (
                <li key={t} className="flex gap-3.5">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-line bg-card text-ink-2">
                    <I className="size-4" />
                  </span>
                  <span>
                    <span className="block text-[13.5px] font-medium text-ink">{t}</span>
                    <span className="mt-0.5 block text-[12.5px] leading-relaxed text-ink-3">{b}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ——— Runs list ——— */

export function RunsList({ session }: { session: Session }) {
  const now = useNow();
  const { runs, projects } = useWorkspaceData(session);
  const [project, setProject] = useState("all");
  const [status, setStatus] = useState<"all" | "active" | "findings" | "clean" | "canceled">("all");
  const list = runs.filter((r) => {
    if (project !== "all" && r.projectId !== project) return false;
    if (status === "all") return true;
    const s = runSummary(r, now);
    if (status === "active") return isActive(s.phase);
    if (status === "canceled") return s.phase === "canceled";
    if (status === "findings") return s.phase === "completed" && s.findings > 0;
    return s.phase === "completed" && s.findings === 0;
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Runs" description="Every run, its agents and its evidence. Runs started by schedules, deploys and pull requests show up here too." />
      <div className="flex flex-wrap items-center gap-2">
        <select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className="h-8 rounded-lg border border-line bg-card px-2.5 text-[12.5px] text-ink-2 outline-none focus:border-signal">
          <option value="all">All statuses</option>
          <option value="active">In progress</option>
          <option value="findings">With findings</option>
          <option value="clean">Passed</option>
          <option value="canceled">Canceled</option>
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
        <span className="ml-auto text-[12.5px] text-ink-3">{list.length} runs</span>
      </div>
      <div className="overflow-hidden rounded-xl border border-line bg-card">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-[13px]">
            <thead>
              <tr className="border-b border-line bg-paper-2/40 text-left text-[11.5px] text-ink-3">
                <th className="px-5 py-2.5 font-medium">Run</th>
                <th className="px-3 py-2.5 font-medium">Trigger</th>
                <th className="px-3 py-2.5 font-medium">Agents</th>
                <th className="w-[180px] px-3 py-2.5 font-medium">Outcomes</th>
                <th className="px-3 py-2.5 font-medium">Status</th>
                <th className="px-3 py-2.5 text-right font-medium">Duration</th>
                <th className="px-5 py-2.5 text-right font-medium">Started</th>
              </tr>
            </thead>
            <tbody>
              {list.map((r) => {
                const s = runSummary(r, now);
                const total = r.agentCount || 1;
                const t = s.t;
                const running = s.plan.agents.filter((a) => agentState(a, r, t) === "running").length;
                return (
                  <tr key={r.id} className="border-b border-line/70 last:border-0 hover:bg-paper-2/40">
                    <td className="px-5 py-3">
                      <Link href={`/app/runs/${r.id}`} className="block">
                        <span className="font-mono text-[12.5px] font-medium text-ink">#{r.number}</span>
                        <span className="mt-0.5 block font-mono text-[11px] text-ink-3">{r.host}</span>
                      </Link>
                    </td>
                    <td className="max-w-[240px] px-3 py-3">
                      <div className="truncate text-ink-2">{r.triggerLabel ?? r.trigger}</div>
                      <div className="mt-0.5 text-[11.5px] text-ink-3 capitalize">{r.trigger === "pr" ? "Pull request" : r.trigger}</div>
                    </td>
                    <td className="px-3 py-3 font-mono text-[12px] text-ink-2">{r.agentCount}</td>
                    <td className="px-3 py-3">
                      <div className="flex h-1.5 gap-[2px] overflow-hidden rounded-full bg-paper-3">
                        <div className="bg-pass" style={{ width: `${(s.passed / total) * 100}%` }} />
                        <div className="bg-fail" style={{ width: `${(s.failed / total) * 100}%` }} />
                        <div className="bg-warn" style={{ width: `${(s.blocked / total) * 100}%` }} />
                        <div className="bg-signal/50" style={{ width: `${(running / total) * 100}%` }} />
                      </div>
                      <div className="mt-1.5 font-mono text-[10.5px] text-ink-3">
                        {s.passed}/{s.failed}/{s.blocked} · {s.findings} finding{s.findings === 1 ? "" : "s"}
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <PhaseBadge phase={s.phase} findings={s.findings} />
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-[12px] text-ink-3">{duration(s.duration)}</td>
                    <td className="px-5 py-3 text-right font-mono text-[11.5px] text-ink-3">{ago(r.createdAt, now)}</td>
                  </tr>
                );
              })}
              {!list.length && (
                <tr>
                  <td colSpan={7} className="px-5 py-14 text-center text-ink-3">
                    No runs match.{" "}
                    <Link href="/app/projects/new" className="text-ink underline underline-offset-4">
                      Add a staging app
                    </Link>{" "}
                    to start one.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
