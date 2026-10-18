/* The run engine. A run is fully described by its record (seed, journeys,
   constraints); planRun expands it into agents, steps, logs and findings, and
   snapshot() reads that plan at any instant. Nothing here touches the clock,
   so a run survives reloads and shows the same evidence in every tab. */

import {
  BROWSERS,
  BUGS,
  JOURNEYS,
  PERSONA_ORDER,
  PERSONA_PROBES,
  PERSONAS,
  REGIONS,
  bugById,
  type BugTemplate,
} from "./catalog";
import { rng, seededId } from "./rng";
import type {
  AgentOutcome,
  AgentPlan,
  ConsoleLine,
  FindingPlan,
  Journey,
  NetworkCall,
  PersonaId,
  Run,
  RunPhase,
  RunPlan,
  ScreenSpec,
  Step,
} from "./types";

const cache = new Map<string, RunPlan>();

export function agentLabel(i: number) {
  return `agent-${String(i + 1).padStart(2, "0")}`;
}

function fill(text: string, vars: Record<string, string>) {
  return text.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? `{${k}}`);
}

function fillScreen(s: ScreenSpec, vars: Record<string, string>): ScreenSpec {
  if (!s.fields) return s;
  const fields: Record<string, string> = {};
  for (const [k, v] of Object.entries(s.fields)) fields[k] = fill(v, vars);
  return { ...s, fields };
}

/* A plain-English goal the customer typed becomes a generic exploratory journey. */
function customSteps(j: Journey) {
  return [
    { action: `Open ${j.route}`, screen: { page: "dashboard" as const, cursor: { x: 50, y: 30 } }, assertion: "Page responds 200" },
    { action: "Read the page and plan the goal", detail: `“${j.goal}”`, screen: { page: "dashboard" as const, cursor: { x: 60, y: 45 } } },
    { action: "Follow the most likely link", screen: { page: "projects" as const, cursor: { x: 40, y: 30 }, click: true } },
    { action: "Fill the form with plausible values", screen: { page: "projects" as const, modal: "new-project" as const, fields: { name: "Feena check" }, cursor: { x: 50, y: 44 } } },
    { action: "Submit and wait for the result", screen: { page: "projects" as const, modal: "new-project" as const, fields: { name: "Feena check" }, loading: true, cursor: { x: 61, y: 66 }, click: true } },
    { action: "Check the outcome matches the goal", screen: { page: "projects" as const, bug: "new-project-row", cursor: { x: 40, y: 28 } }, assertion: "Goal reached" },
  ];
}

export function planRun(run: Run): RunPlan {
  const key = run.id;
  const hit = cache.get(key);
  if (hit) return hit;

  const r = rng(run.seed);
  const c = run.constraints;
  const N = Math.max(1, run.agentCount);
  const journeys = run.journeys.length ? run.journeys : [];
  const region = REGIONS[run.region as keyof typeof REGIONS] ?? REGIONS["eu-west-1"];

  const personas = PERSONA_ORDER.filter(
    (p) =>
      (p !== "mobile" || c.viewports.includes("mobile")) &&
      (p !== "locale" || c.locales.length > 1) &&
      (p !== "slow" || c.network !== "none"),
  );

  const provisionAt = 1400;
  const exploreAt = provisionAt + 2800 + Math.min(N, 100) * 42;
  const stagger = Math.min(420, 9000 / N);

  const perJourney: Record<string, number> = {};
  const agents: AgentPlan[] = [];
  const system: RunPlan["system"] = [];

  for (let i = 0; i < N && journeys.length; i++) {
    const journey = journeys[i % journeys.length];
    const k = (perJourney[journey.id] = (perJourney[journey.id] ?? -1) + 1);
    const persona: PersonaId = personas[k % personas.length];
    const id = agentLabel(i);
    const short = `a${String(i + 1).padStart(2, "0")}`;
    const tpl = JOURNEYS.find((t) => t.id === journey.templateId);

    const browserKey =
      persona === "mobile" && c.browsers.includes("webkit")
        ? "webkit"
        : c.browsers[k % c.browsers.length] ?? "chromium";
    const browser = BROWSERS[browserKey];
    const others = c.locales.filter((l) => l !== "en-US");
    let locale = "en-US";
    if (persona === "locale" && others.length) {
      const want = tpl?.category === "search" ? "ja-JP" : "de-DE";
      locale = others.includes(want) ? want : others[k % others.length];
    }
    const viewport =
      persona === "mobile" ? "390 × 844" : c.viewports.includes("tablet") && k % 5 === 4 ? "834 × 1194" : "1440 × 900";
    const account = run.accounts.length && tpl?.needsAuth !== false ? run.accounts[k % run.accounts.length] : undefined;
    const vars = { agent: short, account: account ?? "qa@inbox.feena.dev", host: run.host };

    /* ——— decide what happens to this agent ——— */
    let outcome: AgentOutcome = "pass";
    let bug: BugTemplate | undefined;
    let blockReason: string | undefined;
    let blockAt = -1;

    const baseSteps = tpl ? tpl.steps : customSteps(journey);

    if (tpl?.needsAuth && run.authMode === "none") {
      outcome = "blocked";
      blockAt = 1;
      blockReason = `Redirected to /login. “${journey.name}” needs a signed-in user. Add a test account under Access.`;
    } else if (tpl?.id === "signup" && !run.captchaBypass && k >= 2) {
      outcome = "blocked";
      blockAt = 4;
      blockReason = "hCaptcha challenge after 3 signups from the same IP range. Add a CAPTCHA bypass key under Access, or allowlist Feena's egress IPs.";
    } else if (tpl?.id === "upgrade" && c.payments === "block" && persona !== "locale") {
      outcome = "blocked";
      blockAt = 4;
      blockReason = "Stopped by guardrail: the next action submits a payment and payments are set to “Never submit”.";
    } else {
      const candidates = BUGS.filter(
        (b) =>
          b.journey === journey.templateId &&
          b.personas.includes(persona) &&
          !run.fixed.includes(b.id) &&
          (b.id !== "currency" || locale === "de-DE") &&
          (b.id !== "ime-search" || locale === "ja-JP"),
      );
      for (const b of candidates) {
        if (r.chance(b.chance)) {
          bug = b;
          outcome = "fail";
          break;
        }
      }
    }

    /* ——— build the steps ——— */
    type StepT = (typeof baseSteps)[number] & { net?: Omit<NetworkCall, "at">[]; log?: string };
    let raw: (StepT & { status?: Step["status"] })[];
    if (bug) {
      raw = [
        ...(baseSteps.slice(0, bug.keep) as StepT[]),
        ...bug.fail.map((s, idx) => ({
          ...s,
          status: (idx === bug!.fail.length - 1 ? "fail" : "ok") as Step["status"],
          net: idx === bug!.fail.length - 1 ? bug!.network : undefined,
        })),
      ];
    } else if (outcome === "blocked") {
      raw = (baseSteps.slice(0, blockAt) as StepT[]).concat({
        action: blockReason!.startsWith("Stopped") ? "Guardrail stopped the agent" : blockReason!.startsWith("hCaptcha") ? "Submit hit a CAPTCHA challenge" : "Redirected to /login",
        screen: blockReason!.startsWith("hCaptcha")
          ? { page: "signup", modal: "captcha", cursor: { x: 50, y: 50 } }
          : blockReason!.startsWith("Stopped")
            ? { page: "billing", modal: "upgrade", fields: { card: "4242" }, cursor: { x: 61, y: 69 } }
            : { page: "login", cursor: { x: 50, y: 40 } },
        status: "blocked",
      } as StepT & { status: Step["status"] });
    } else {
      raw = [...(baseSteps as StepT[])];
      const probe = PERSONA_PROBES[persona];
      if (probe && raw.length > 2) {
        const at = Math.min(raw.length - 1, 2 + (k % 2));
        raw.splice(at, 0, probe(raw[at - 1].screen.page) as StepT);
      }
    }

    const slow = persona === "slow" ? 1.55 : 1;
    let t = 0;
    const steps: Step[] = [];
    const network: NetworkCall[] = [];
    const consoleLines: ConsoleLine[] = [
      { at: 0, level: "info", text: `[feena] session ${id} attached · ${browser.label} ${browser.version} headless · ${viewport} · ${locale}`, source: "feena" },
    ];
    raw.forEach((s, idx) => {
      const dur = Math.round(r.int(2300, 4600) * slow);
      let screen = fillScreen(s.screen, vars);
      if (persona === "mobile") screen = { ...screen, mobile: true };
      if (locale !== "en-US" && !screen.locale) screen = { ...screen, locale };
      const status: Step["status"] = s.status ?? "ok";
      steps.push({
        i: idx,
        at: t,
        dur,
        action: fill(s.action, vars),
        detail: s.detail ? fill(s.detail, vars) : undefined,
        status,
        screen,
        assertion: s.assertion ? fill(s.assertion, vars) : undefined,
      });
      for (const [n, call] of (s.net ?? []).entries()) {
        network.push({ ...call, url: fill(call.url, vars), at: t + 180 + n * 140 + (call.flagged && n > 0 ? 140 : 0) });
      }
      if (s.log) consoleLines.push({ at: t + dur - 300, level: "info", text: `[feena] ${s.log}`, source: "feena" });
      if (idx === 0) {
        network.push({ at: t + 40, method: "GET", url: "/_next/static/chunks/main-app.js", status: 200, ms: r.int(40, 120), size: "212 kB", type: "script" });
        if (r.chance(0.35))
          consoleLines.push({ at: t + 600, level: "warn", text: "[Deprecation] Listener added for a synchronous 'DOMNodeInserted' DOM Mutation Event.", source: "intercom-widget.js" });
      }
      if (status === "fail" && bug) {
        for (const line of bug.console) consoleLines.push({ at: t + 400, level: "error", text: fill(line, vars), source: "app" });
      }
      t += dur;
    });

    let missingEvidence: string | undefined;
    if (outcome === "pass" && r.chance(0.05)) {
      missingEvidence = "Recording not uploaded: the session ended before the video buffer flushed. Steps, screenshots and logs are complete.";
    }
    if (outcome === "blocked") {
      consoleLines.push({ at: t - 200, level: "warn", text: `[feena] ${blockReason}`, source: "feena" });
    }

    const startAt = exploreAt + Math.round(i * stagger);
    agents.push({
      id,
      index: i,
      journey,
      persona,
      browser: `${browser.label} ${browser.version}`,
      viewport,
      locale,
      region: `${run.region} · ${region.pool}`,
      sessionId: seededId(`${run.seed}:${i}`, "ses", 12),
      startAt,
      endAt: startAt + t,
      steps,
      console: consoleLines.sort((a, b) => a.at - b.at),
      network: network.sort((a, b) => a.at - b.at),
      outcome,
      bugId: bug?.id,
      blockReason,
      missingEvidence,
      account,
    });
  }

  /* ——— findings: one per bug, confirmed by clean-session replays ——— */
  const confirmAt = agents.reduce((m, a) => Math.max(m, a.endAt), exploreAt) + 800;
  const byBug = new Map<string, AgentPlan[]>();
  for (const a of agents) if (a.bugId) byBug.set(a.bugId, [...(byBug.get(a.bugId) ?? []), a]);
  const findings: FindingPlan[] = [...byBug.entries()]
    .map(([bugId, list]) => {
      const first = [...list].sort((x, y) => x.endAt - y.endAt)[0];
      return { bugId, list, first };
    })
    .sort((x, y) => x.first.endAt - y.first.endAt)
    .map(({ bugId, list, first }, idx) => ({
      key: `${run.id}:${bugId}`,
      bugId,
      runId: run.id,
      agentId: first.id,
      agents: list.map((a) => a.id),
      at: first.endAt,
      confirmedAt: confirmAt + 2600 + idx * 2100,
    }));
  const flaky = agents.find((a) => a.outcome === "pass" && a.steps.length > 4 && r.chance(0.5));
  const doneAt = confirmAt + 2600 + findings.length * 2100 + (flaky ? 2100 : 0) + 1600;

  /* ——— system log ——— */
  const ips = region.ips.slice(0, 2).join(", ");
  system.push({ at: 0, text: `Run #${run.number} queued · ${N} agents · ${journeys.length} journeys · trigger: ${run.triggerLabel ?? run.trigger}` });
  system.push({ at: 500, text: `Scheduler reserved ${N} browser slots in ${run.region} (pool ${region.pool})` });
  system.push({ at: provisionAt, text: `Provisioning ${N} isolated headless browser sessions` });
  const batches = Math.min(4, N);
  for (let b = 1; b <= batches; b++) {
    const ready = Math.round((N * b) / batches);
    system.push({ at: provisionAt + Math.round(((exploreAt - provisionAt - 400) * b) / batches), text: `Ready ${ready}/${N} · ${c.browsers.map((x) => BROWSERS[x].label).join(", ")} headless · no display attached` });
  }
  system.push({ at: exploreAt - 300, text: `Egress via ${ips} · requests carry X-Feena-Run: ${run.id}` });
  const guards = [
    c.noDelete && "no deletes",
    c.noEmail && "email → Feena inbox",
    c.payments === "sandbox" ? "payments: sandbox only" : "payments: never submit",
    `${c.maxRps} req/s`,
    `stop after ${c.maxMinutes} min`,
  ].filter(Boolean);
  system.push({ at: exploreAt - 100, text: `Guardrails active: ${guards.join(" · ")}` });
  system.push({ at: exploreAt, text: `Exploring ${journeys.length} journeys with ${N} agents` });
  for (const a of agents) {
    if (a.outcome === "blocked") system.push({ at: a.endAt, text: `${a.id} blocked on “${a.journey.name}”: ${a.blockReason}`, level: "warn" });
    if (a.outcome === "fail") {
      const b = bugById(a.bugId!)!;
      system.push({ at: a.endAt, text: `${a.id} observed a failure on “${a.journey.name}” (${PERSONAS[a.persona].short}): ${b.title}`, level: "error" });
    }
  }
  system.push({ at: confirmAt, text: `Exploration finished · replaying ${findings.length + (flaky ? 1 : 0)} observations from clean sessions` });
  findings.forEach((f) => {
    const b = bugById(f.bugId)!;
    system.push({ at: f.confirmedAt - 1600, text: `Replay 1/3, 2/3, 3/3 · ${b.title}` });
    system.push({ at: f.confirmedAt, text: `Reproduced 3/3 → reported: ${b.title}`, level: "error" });
  });
  if (flaky) {
    const at = confirmAt + 2600 + findings.length * 2100 + 1600;
    system.push({ at, text: `${flaky.id}: “Toast overlaps the save button” reproduced 0/3 from a clean session · discarded as noise` });
  }
  const failed = agents.filter((a) => a.outcome === "fail").length;
  const blocked = agents.filter((a) => a.outcome === "blocked").length;
  system.push({
    at: doneAt,
    text: `Run complete · ${agents.length - failed - blocked} passed · ${failed} failed · ${blocked} blocked · ${findings.length} findings`,
  });
  system.sort((a, b) => a.at - b.at);

  const plan: RunPlan = { runId: run.id, agents, provisionAt, exploreAt, confirmAt, doneAt, findings, system };
  cache.set(key, plan);
  return plan;
}

/* ——— reading a plan at an instant ——— */

export type AgentState = "booting" | "running" | AgentOutcome | "canceled";

export function elapsed(run: Run, now: number) {
  const end = run.canceledAt ?? Infinity;
  return Math.max(0, Math.min(now, end) - run.createdAt);
}

export function phaseOf(run: Run, plan: RunPlan, now: number): RunPhase {
  const t = elapsed(run, now);
  if (run.canceledAt && run.canceledAt - run.createdAt < plan.doneAt) return "canceled";
  if (t < plan.provisionAt) return "queued";
  if (t < plan.exploreAt) return "provisioning";
  if (t < plan.confirmAt) return "running";
  if (t < plan.doneAt) return "confirming";
  return "completed";
}

export function agentState(a: AgentPlan, run: Run, t: number): AgentState {
  if (run.canceledAt !== undefined && t < a.endAt) return "canceled";
  if (t < a.startAt) return "booting";
  if (t < a.endAt) return "running";
  return a.outcome;
}

export function currentStep(a: AgentPlan, t: number) {
  const local = t - a.startAt;
  if (local < 0) return -1;
  let idx = 0;
  for (const s of a.steps) if (s.at <= local) idx = s.i;
  return idx;
}

export function agentMinutes(plan: RunPlan, t: number) {
  let ms = 0;
  for (const a of plan.agents) ms += Math.max(0, Math.min(t, a.endAt) - a.startAt);
  return ms / 60000;
}

export function runSummary(run: Run, now: number) {
  const plan = planRun(run);
  const t = elapsed(run, now);
  const phase = phaseOf(run, plan, now);
  let running = 0,
    passed = 0,
    failed = 0,
    blocked = 0,
    booting = 0;
  for (const a of plan.agents) {
    const s = agentState(a, run, t);
    if (s === "running") running++;
    else if (s === "pass") passed++;
    else if (s === "fail") failed++;
    else if (s === "blocked") blocked++;
    else booting++;
  }
  const findings = plan.findings.filter((f) => f.confirmedAt <= t).length;
  const observed = plan.findings.filter((f) => f.at <= t).length;
  const steps = plan.agents.reduce((n, a) => n + a.steps.filter((s) => s.at + a.startAt <= t).length, 0);
  const progress = Math.min(1, t / plan.doneAt);
  const duration = phase === "completed" ? plan.doneAt : t;
  return { plan, t, phase, running, passed, failed, blocked, booting, findings, observed, steps, progress, duration, minutes: agentMinutes(plan, t) };
}

export function isActive(phase: RunPhase) {
  return phase !== "completed" && phase !== "canceled";
}
