"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Check, Loader2, Lock, Play, ShieldCheck } from "lucide-react";
import { EASE } from "@/components/site/primitives";
import { Button, buttonVariants } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";
import { BROWSERS, LOCALES, PERSONAS, PLANS, REGIONS, VIEWPORTS } from "@/lib/feena/catalog";
import { duration } from "@/lib/feena/format";
import { agentMinutes, planRun } from "@/lib/feena/plan";
import { newProjectDraft, projects as projectActions, runs as runActions, useNow, useWorkspaceData, type Session } from "@/lib/feena/store";
import { EmptyState } from "./bits";
import { Checkmark } from "./form";
import { estimate, personasFor } from "./launch-run";
import { AccessEditor, ConstraintsEditor, ScopeEditor, UrlStep, accessReady, type Draft } from "./project-editors";

const STEPS = [
  { key: "url", letter: "A", title: "Staging URL", body: "Where agents should go, and proof that you own it." },
  { key: "access", letter: "B", title: "Access", body: "How agents get past login, basic auth or a firewall." },
  { key: "scope", letter: "C", title: "What to test", body: "Scout the app, then pick the journeys that matter." },
  { key: "limits", letter: "D", title: "Testing constraints", body: "Paths, guardrails, load and budget. Agents never cross them." },
  { key: "review", letter: "E", title: "Review and launch", body: "Check everything, choose how many agents, and approve." },
] as const;

type Stored = { draft: Draft; step: number; verifiedAt?: number };

function storageKey(wsId: string) {
  return `feena:draft:${wsId}`;
}

function load(wsId: string): Stored {
  try {
    const raw = sessionStorage.getItem(storageKey(wsId));
    if (raw) return JSON.parse(raw) as Stored;
  } catch {}
  return { draft: newProjectDraft(), step: 0 };
}

export function NewProject({ session }: { session: Session }) {
  const router = useRouter();
  const { projects } = useWorkspaceData(session);
  const plan = PLANS[session.ws.plan];
  const [state, setState] = useState<Stored>(() => load(session.ws.id));
  const [launching, setLaunching] = useState(false);
  const { draft, step, verifiedAt } = state;

  useEffect(() => {
    try {
      sessionStorage.setItem(storageKey(session.ws.id), JSON.stringify(state));
    } catch {}
  }, [state, session.ws.id]);

  const setDraft = (fn: (d: Draft) => Draft) => setState((s) => ({ ...s, draft: fn(s.draft) }));
  const setStep = (n: number) => {
    setState((s) => ({ ...s, step: n }));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const done = [
    Boolean(verifiedAt),
    accessReady(draft),
    draft.journeys.some((j) => j.selected),
    true,
    false,
  ];
  const canContinue = done[step];
  const first = projects.length === 0;

  if (projects.length >= plan.projects) {
    return (
      <div className="mx-auto max-w-[640px] pt-10">
        <EmptyState
          icon={Lock}
          title={`The ${plan.name} plan includes ${plan.projects} staging app${plan.projects === 1 ? "" : "s"}`}
          body="Upgrade to Team to test up to 10 apps, run 100 agents at once and use Greptile review hints."
          action={
            <Link href="/app/settings?tab=billing" className={cn(buttonVariants(), "h-9 px-3.5")}>
              Compare plans
            </Link>
          }
        />
      </div>
    );
  }

  async function launch(agents: number) {
    setLaunching(true);
    await new Promise((r) => setTimeout(r, 650));
    const id = projectActions.create({ ...draft, agentCount: agents, verification: { ...draft.verification, verifiedAt } });
    const runId = runActions.launch(id, { agentCount: agents });
    try {
      sessionStorage.removeItem(storageKey(session.ws.id));
    } catch {}
    router.push(`/app/runs/${runId}`);
  }

  return (
    <div>
      <div className="mb-8">
        {first && (
          <div className="eyebrow mb-3 flex items-center gap-2 text-ink-3">
            <span className="size-1.5 rounded-full bg-signal" /> Step 2 of 2 · Your first app
          </div>
        )}
        <h1 className="text-[26px] leading-tight font-semibold tracking-[-0.04em] text-ink">{first ? "Point Feena at your staging app" : "Add a staging app"}</h1>
        <p className="mt-1.5 max-w-[60ch] text-[14.5px] text-ink-3">
          Five short steps. Nothing runs until you approve the journeys, agent count and limits on the last one.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[232px_minmax(0,1fr)] lg:gap-12">
        <ol className="flex gap-1 overflow-x-auto pb-1 lg:sticky lg:top-24 lg:h-fit lg:flex-col lg:gap-0 lg:overflow-visible">
          {STEPS.map((s, i) => {
            const reachable = i <= step || done.slice(0, i).every(Boolean);
            const complete = i < step && done[i];
            return (
              <li key={s.key} className="shrink-0 lg:shrink">
                <button
                  disabled={!reachable}
                  onClick={() => setStep(i)}
                  className={cn(
                    "group flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors disabled:cursor-not-allowed lg:items-start lg:py-3",
                    i === step ? "bg-card ring-1 ring-line" : "hover:bg-paper-2/60",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-6 shrink-0 place-items-center rounded-full border font-mono text-[10.5px] transition-colors",
                      complete ? "border-ink bg-ink text-paper" : i === step ? "border-signal bg-signal text-white" : "border-line-strong text-ink-3",
                    )}
                  >
                    {complete ? <Check className="size-3" strokeWidth={3} /> : s.letter}
                  </span>
                  <span className="min-w-0">
                    <span className={cn("block text-[13.5px] whitespace-nowrap", i === step ? "font-medium text-ink" : reachable ? "text-ink-2" : "text-ink-3")}>{s.title}</span>
                    <span className="mt-0.5 hidden text-[12px] leading-snug text-ink-3 lg:block">{s.body}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        <div className="min-w-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.3, ease: EASE }}
            >
              <div className="mb-6">
                <div className="font-mono text-[11.5px] text-signal">
                  {STEPS[step].letter} · {step + 1} of {STEPS.length}
                </div>
                <h2 className="mt-1.5 text-[20px] font-semibold tracking-[-0.03em] text-ink">{STEPS[step].title}</h2>
                <p className="mt-1 text-[13.5px] text-ink-3">{STEPS[step].body}</p>
              </div>

              {step === 0 && <UrlStep draft={draft} setDraft={setDraft} verified={Boolean(verifiedAt)} setVerified={(v) => setState((s) => ({ ...s, verifiedAt: v }))} />}
              {step === 1 && <AccessEditor draft={draft} setDraft={setDraft} ws={session.ws} />}
              {step === 2 && <ScopeEditor draft={draft} setDraft={setDraft} ws={session.ws} />}
              {step === 3 && <ConstraintsEditor draft={draft} setDraft={setDraft} plan={session.ws.plan} />}
              {step === 4 && <Review session={session} draft={draft} verifiedAt={verifiedAt} onEdit={setStep} onLaunch={launch} launching={launching} />}
            </motion.div>
          </AnimatePresence>

          {step < 4 && (
            <div className="mt-10 flex items-center justify-between border-t border-line pt-5">
              <Button variant="ghost" onClick={() => setStep(step - 1)} disabled={step === 0} className="h-9 gap-1.5 px-3">
                <ArrowLeft className="size-4" /> Back
              </Button>
              <div className="flex items-center gap-4">
                {!canContinue && (
                  <span className="hidden text-[12.5px] text-ink-3 sm:inline">
                    {step === 0 ? "Verify the URL to continue" : step === 1 ? "Add a test account to continue" : "Scout the app and pick a journey"}
                  </span>
                )}
                <Button onClick={() => setStep(step + 1)} disabled={!canContinue} className="h-9 gap-1.5 px-4">
                  Continue <ArrowRight className="size-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({ label, children, onEdit }: { label: string; children: React.ReactNode; onEdit: () => void }) {
  return (
    <div className="grid gap-2 border-b border-line px-5 py-4 last:border-0 sm:grid-cols-[150px_1fr_auto] sm:gap-6">
      <div className="text-[12.5px] font-medium text-ink-3">{label}</div>
      <div className="min-w-0 text-[13.5px] text-ink">{children}</div>
      <button onClick={onEdit} className="w-fit text-[12.5px] text-ink-3 underline-offset-4 hover:text-ink hover:underline">
        Edit
      </button>
    </div>
  );
}

function Review({
  session,
  draft,
  verifiedAt,
  onEdit,
  onLaunch,
  launching,
}: {
  session: Session;
  draft: Draft;
  verifiedAt?: number;
  onEdit: (n: number) => void;
  onLaunch: (agents: number) => void;
  launching: boolean;
}) {
  const now = useNow();
  const { runs } = useWorkspaceData(session);
  const plan = PLANS[session.ws.plan];
  const journeys = draft.journeys.filter((j) => j.selected);
  const [agents, setAgents] = useState(() => Math.min(plan.maxAgents, Math.max(4, journeys.length * 3)));
  const [approved, setApproved] = useState(false);
  const c = draft.constraints;
  const a = draft.access;

  const fakeProject = useMemo(
    () => ({ ...draft, id: "draft", workspaceId: session.ws.id, createdAt: 0, createdBy: "", schedules: [], setupComplete: false }),
    [draft, session.ws.id],
  );
  const est = useMemo(() => estimate(fakeProject, journeys, agents, session.ws.region), [fakeProject, journeys, agents, session.ws.region]);
  const monthStart = new Date(new Date(now).getFullYear(), new Date(now).getMonth(), 1).getTime();
  const used = runs.filter((r) => r.createdAt >= monthStart).reduce((m, r) => m + agentMinutes(planRun(r), Math.min(now, r.canceledAt ?? Infinity) - r.createdAt), 0);
  const left = Math.max(0, plan.minutes - used);
  const personas = personasFor(c);

  const modeLabel = { none: "No sign-in", form: "Email and password", basic: "HTTP basic auth", sso: "SSO bypass", magic: "Magic link via Feena inbox" }[a.mode];

  return (
    <div className="space-y-6">
      <div className="overflow-hidden rounded-xl border border-line bg-card">
        <Row label="Staging URL" onEdit={() => onEdit(0)}>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[13px]">{draft.url}</span>
            {verifiedAt && (
              <span className="inline-flex items-center gap-1 rounded-full bg-pass/10 px-2 py-px text-[11px] text-pass">
                <ShieldCheck className="size-3" /> Verified
              </span>
            )}
          </div>
        </Row>
        <Row label="Access" onEdit={() => onEdit(1)}>
          <div>{modeLabel}</div>
          {a.accounts.length > 0 && a.mode !== "none" && (
            <div className="mt-1 text-[12.5px] text-ink-3">
              {a.accounts.filter((x) => x.username).map((x) => `${x.role} (${x.username})`).join(" · ")}
            </div>
          )}
          <div className="mt-1 text-[12.5px] text-ink-3">
            {[a.headers.filter((h) => h.key).length ? `${a.headers.filter((h) => h.key).length} custom header` : null, a.captchaBypass ? "CAPTCHA bypass" : null, a.testOk ? "Sign-in tested" : "Sign-in not tested"]
              .filter(Boolean)
              .join(" · ")}
          </div>
        </Row>
        <Row label={`Journeys · ${journeys.length}`} onEdit={() => onEdit(2)}>
          <ul className="space-y-1">
            {journeys.map((j) => (
              <li key={j.id} className="flex items-center gap-2">
                <span className="size-1 rounded-full bg-ink-3" /> {j.name}
                <span className="font-mono text-[11px] text-ink-3">{j.route}</span>
              </li>
            ))}
          </ul>
        </Row>
        <Row label="Constraints" onEdit={() => onEdit(3)}>
          <div>
            {c.environment === "production" ? "Production, read-only" : "Staging"} · {c.maxRps} req/s · stop after {c.maxMinutes} min · budget {c.budgetMinutes} agent-min
          </div>
          <div className="mt-1 text-[12.5px] text-ink-3">
            {[c.noDelete && "No deletes", c.noEmail && "Email to Feena inbox", c.payments === "sandbox" ? "Sandbox payments" : "Payments never submitted", c.protectOwner && "Owner protected", c.cleanup && "Cleanup after run"]
              .filter(Boolean)
              .join(" · ")}
          </div>
          <div className="mt-1 text-[12.5px] text-ink-3">
            {c.browsers.map((b) => BROWSERS[b].label).join(", ")} · {c.viewports.map((v) => VIEWPORTS[v].label).join(", ")} · {c.locales.map((l) => LOCALES.find((x) => x.id === l)?.id).join(", ")}
          </div>
          <div className="mt-1 font-mono text-[11.5px] text-ink-3">block: {c.blockPaths.join("  ") || "none"}</div>
        </Row>
      </div>

      <div className="rounded-xl border border-line bg-card p-5">
        <div className="flex items-baseline justify-between">
          <div>
            <div className="text-[14px] font-medium text-ink">Agents</div>
            <div className="mt-0.5 text-[12.5px] text-ink-3">Each runs one journey in its own headless browser, with its own persona.</div>
          </div>
          <div className="font-mono text-[22px] font-semibold text-ink tabular-nums">{agents}</div>
        </div>
        <div className="mt-5">
          <Slider value={agents} min={1} max={plan.maxAgents} onValueChange={(v) => setAgents(Array.isArray(v) ? v[0] : (v as number))} />
          <div className="mt-2 flex justify-between font-mono text-[10.5px] text-ink-3">
            <span>1</span>
            <span>{plan.maxAgents} on {plan.name}</span>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-1.5">
          {personas.slice(0, Math.max(1, Math.ceil(agents / Math.max(1, journeys.length)))).map((p) => (
            <span key={p} className="rounded-full border border-line bg-paper/60 px-2 py-0.5 text-[11.5px] text-ink-2">
              {PERSONAS[p].label}
            </span>
          ))}
        </div>
        <div className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-4">
          {[
            ["Est. duration", `~${duration(est.ms)}`],
            ["Agent-minutes", `~${est.minutes.toFixed(1)}`],
            ["Left this month", Math.round(left).toLocaleString("en-US")],
            ["Capacity", `${plan.maxAgents} in ${REGIONS[session.ws.region].label}`],
          ].map(([k, v]) => (
            <div key={k} className="bg-paper-2/40 px-4 py-3">
              <div className="eyebrow text-ink-3">{k}</div>
              <div className="mt-1 truncate text-[15px] font-semibold tracking-tight text-ink tabular-nums">{v}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-line bg-card p-5">
        <Checkmark
          checked={approved}
          onChange={setApproved}
          label={
            <span className="text-[13.5px] leading-relaxed text-ink-2">
              I own <span className="font-mono text-[12.5px] text-ink">{draft.host}</span>, and I approve {agents} agents to run these {journeys.length} journeys within the limits above.
            </span>
          }
          className="items-start [&>span:first-child]:mt-0.5"
        />
        <div className="mt-5 flex flex-col-reverse items-stretch justify-between gap-3 sm:flex-row sm:items-center">
          <Button variant="ghost" onClick={() => onEdit(3)} className="h-9 gap-1.5 px-3">
            <ArrowLeft className="size-4" /> Back
          </Button>
          <Button onClick={() => onLaunch(agents)} disabled={!approved || launching || est.minutes > left} className="h-10 gap-2 px-5 text-[14px]">
            {launching ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-3.5 fill-current" />}
            {launching ? "Reserving browsers…" : `Approve and launch ${agents} agents`}
          </Button>
        </div>
      </div>
    </div>
  );
}
