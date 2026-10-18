/* The sandbox workspace: two weeks of history on a staging app, so a visitor
   can explore a lived-in Feena before pointing it at their own URL. */

import { DEFAULT_CONSTRAINTS, JOURNEYS } from "./catalog";
import { allFindings } from "./findings";
import { planRun } from "./plan";
import { uid } from "./rng";
import { auth, hashPassword } from "./store";
import type { DB, FindingState, Journey, Project, RegressionTest, Run, Workspace } from "./types";

const DAY = 86400000;
const HOUR = 3600000;

export const SANDBOX_EMAIL = "jordan@helix.so";

export async function enterSandbox() {
  const passwordHash = await hashPassword(uid("", 24));
  const now = Date.now();

  auth._replace((d) => {
    const existing = d.users.find((u) => u.email === SANDBOX_EMAIL);
    if (existing) {
      d.session = { userId: existing.id };
      return;
    }
    build(d, now, passwordHash);
  });
}

function build(d: DB, now: number, passwordHash: string) {
  const userId = uid("usr");
  const wsId = uid("ws");
  const projectId = uid("prj");

  const ws: Workspace = {
    id: wsId,
    name: "Helix",
    slug: "helix",
    plan: "team",
    createdAt: now - 41 * DAY,
    trialEndsAt: now - 27 * DAY,
    region: "eu-west-1",
    retentionDays: 90,
    role: "Engineering lead",
    teamSize: "11-50",
    members: [
      { id: userId, name: "Jordan Ellis", email: SANDBOX_EMAIL, role: "Owner", status: "active", joinedAt: now - 41 * DAY },
      { id: uid("mem"), name: "Ana Sousa", email: "ana@helix.so", role: "Admin", status: "active", joinedAt: now - 39 * DAY },
      { id: uid("mem"), name: "Kenji Mori", email: "kenji@helix.so", role: "Member", status: "active", joinedAt: now - 30 * DAY },
      { id: uid("mem"), name: "Rachel Kim", email: "rachel@helix.so", role: "Member", status: "active", joinedAt: now - 22 * DAY },
      { id: uid("mem"), name: "tomas", email: "tomas@helix.so", role: "Member", status: "invited", joinedAt: now - 2 * DAY },
    ],
    integrations: {
      github: { connected: true, account: "helix-hq", connectedAt: now - 40 * DAY },
      slack: { connected: true, account: "#qa-alerts", connectedAt: now - 38 * DAY },
      linear: { connected: true, account: "Helix · HLX", connectedAt: now - 38 * DAY },
      greptile: { connected: true, account: "helix-hq/web", connectedAt: now - 20 * DAY },
    },
    apiKeys: [
      { id: uid("key"), name: "GitHub Actions", prefix: "fk_live_8d2kq7v", createdAt: now - 36 * DAY, lastUsedAt: now - 1 * DAY },
      { id: uid("key"), name: "Vercel deploy hook", prefix: "fk_live_m3x9tpa", createdAt: now - 18 * DAY, lastUsedAt: now - 4 * HOUR },
    ],
    card: { brand: "Visa", last4: "4242", exp: "08/28", name: "Jordan Ellis" },
    invoices: [0, 1].map((i) => ({
      id: `in_${uid("", 10)}`,
      date: now - (27 - 0 + i * 30) * DAY + (i === 0 ? 0 : 0),
      amount: 149,
      status: "paid" as const,
      period: i === 0 ? "Team plan · monthly" : "Team plan · monthly",
    })),
    audit: [],
    notify: { email: true, slack: true, digest: true },
  };

  const journeys: Journey[] = JOURNEYS.map((t, i) => ({
    id: uid("jrn"),
    templateId: t.id,
    name: t.name,
    goal: t.goal,
    route: t.route,
    category: t.category,
    priority: t.priority,
    source: t.id === "downgrade" ? "greptile" : "scout",
    selected: i !== 7,
    hint: t.id === "downgrade" ? "PR #2291 changes seat proration in billing/seats.ts. Check plan changes with existing seats." : undefined,
  }));

  const project: Project = {
    id: projectId,
    workspaceId: wsId,
    name: "Helix web",
    url: "https://staging.helix.so",
    host: "staging.helix.so",
    brand: { name: "Helix", color: "#e5603b" },
    createdAt: now - 40 * DAY,
    createdBy: SANDBOX_EMAIL,
    verification: { method: "dns", token: `fv_${uid("", 22)}`, verifiedAt: now - 40 * DAY },
    access: {
      mode: "form",
      loginUrl: "/login",
      successCheck: "URL contains /acme",
      accounts: [
        { id: uid("acc"), role: "Owner", username: "owner@acme.test", password: "correct-horse-owner-7" },
        { id: uid("acc"), role: "Admin", username: "admin@acme.test", password: "correct-horse-admin-7" },
        { id: uid("acc"), role: "Member", username: "member@acme.test", password: "correct-horse-member-7" },
      ],
      headers: [{ id: uid("hdr"), key: "x-vercel-protection-bypass", value: "vpb_7Qm2…f91" }],
      captchaBypass: "hc_test_0x00000000000000",
      testedAt: now - 40 * DAY,
      testOk: true,
      allowlistConfirmed: true,
    },
    scout: { at: now - 40 * DAY, pages: [] },
    journeys,
    constraints: { ...structuredClone(DEFAULT_CONSTRAINTS), browsers: ["chromium", "firefox", "webkit"], viewports: ["desktop", "tablet", "mobile"] },
    schedules: [
      { id: uid("sch"), kind: "cron", label: "Nightly at 02:00 UTC", cron: "0 2 * * *", enabled: true, createdAt: now - 38 * DAY },
      { id: uid("sch"), kind: "deploy", label: "After each Vercel preview deploy", enabled: true, createdAt: now - 18 * DAY },
      { id: uid("sch"), kind: "pr", label: "Pull requests on helix-hq/web", enabled: true, createdAt: now - 36 * DAY },
    ],
    agentCount: 48,
    setupComplete: true,
  };

  d.users.push({ id: userId, name: "Jordan Ellis", email: SANDBOX_EMAIL, passwordHash, createdAt: ws.createdAt, workspaceId: wsId });
  d.workspaces.push(ws);
  d.projects.push(project);
  d.session = { userId };

  /* ——— two weeks of runs ——— */
  const history: { ago: number; trigger: Run["trigger"]; label: string; agents: number; by?: string; cancel?: boolean }[] = [
    { ago: 13.6 * DAY, trigger: "deploy", label: "deploy · v2.11.0", agents: 24 },
    { ago: 12.9 * DAY, trigger: "schedule", label: "nightly", agents: 24 },
    { ago: 11.2 * DAY, trigger: "pr", label: "PR #2271 · Billing page redesign", agents: 32 },
    { ago: 9.9 * DAY, trigger: "schedule", label: "nightly", agents: 32 },
    { ago: 8.4 * DAY, trigger: "manual", label: "manual · Ana", agents: 40, by: "ana@helix.so" },
    { ago: 7.1 * DAY, trigger: "deploy", label: "deploy · v2.12.0", agents: 40, cancel: true },
    { ago: 6.9 * DAY, trigger: "deploy", label: "deploy · v2.12.0", agents: 40 },
    { ago: 5.2 * DAY, trigger: "pr", label: "PR #2284 · Workspace settings cache", agents: 40 },
    { ago: 3.9 * DAY, trigger: "schedule", label: "nightly", agents: 48 },
    { ago: 2.4 * DAY, trigger: "deploy", label: "deploy · v2.14.0", agents: 48 },
    { ago: 1.1 * DAY, trigger: "schedule", label: "nightly", agents: 48 },
    { ago: 5 * HOUR, trigger: "pr", label: "PR #2291 · Seat proration", agents: 64, by: "kenji@helix.so" },
    { ago: 16000, trigger: "deploy", label: "deploy · v2.15.0-rc.3", agents: 48 },
  ];

  /* bugs the team fixed some time after Feena first reported them */
  const fixPolicy: Record<string, number> = { "signup-stuck": 1.6 * DAY, "seats-stuck": 2.8 * DAY, "invite-blank": 3.5 * DAY, "search-500": 2.2 * DAY };
  const firstSeen: Record<string, number> = {};
  const fixedAt: Record<string, number> = {};

  history.forEach((h, i) => {
    const createdAt = now - h.ago;
    const fixed = Object.keys(fixedAt).filter((b) => fixedAt[b] <= createdAt);
    const run: Run = {
      id: `run_${uid("", 8)}`,
      number: i + 1,
      projectId,
      host: project.host,
      createdAt,
      createdBy: h.by ?? (h.trigger === "manual" ? SANDBOX_EMAIL : "feena"),
      trigger: h.trigger,
      triggerLabel: h.label,
      seed: uid("", 16),
      agentCount: h.agents,
      journeys: structuredClone(journeys.filter((j) => j.selected)),
      constraints: structuredClone(project.constraints),
      authMode: "form",
      accounts: project.access.accounts.map((a) => a.username),
      captchaBypass: true,
      fixed,
      region: "eu-west-1",
    };
    const plan = planRun(run);
    if (h.cancel) run.canceledAt = createdAt + Math.round(plan.exploreAt + 9000);
    d.runs.push(run);
    if (h.ago > plan.doneAt) d.announced.push(run.id);
    if (!run.canceledAt)
      for (const f of plan.findings) {
        if (firstSeen[f.bugId] === undefined) {
          firstSeen[f.bugId] = createdAt + f.confirmedAt;
          if (fixPolicy[f.bugId] !== undefined) fixedAt[f.bugId] = firstSeen[f.bugId] + fixPolicy[f.bugId];
        }
      }
  });

  /* ——— triage state ——— */
  const people = ["Ana Sousa", "Kenji Mori", "Rachel Kim", "Jordan Ellis"];
  const found = allFindings(d, now).filter((f) => f.projectId === projectId);
  const recent = now - 6 * HOUR;
  let issueNo = 503;
  found.forEach((f, idx) => {
    const key = f.key;
    const who = people[idx % people.length];
    const t0 = f.firstSeenAt;
    const s: FindingState = { comments: [], history: [] };
    const fixAt = fixedAt[f.bug.id];
    if (fixAt !== undefined && fixAt < now) {
      s.status = "fixed";
      s.fixedAt = fixAt;
      s.assignee = who;
      s.issue = { provider: "linear", key: `HLX-${issueNo}`, url: `https://linear.app/issue/HLX-${issueNo++}` };
      s.history.push({ at: t0 + 40 * 60000, actor: who, text: "confirmed this as a bug" });
      s.history.push({ at: t0 + 42 * 60000, actor: who, text: `created Linear issue ${s.issue.key}` });
      s.history.push({ at: fixAt, actor: who, text: "marked this as fixed" });
      s.comments.push({ id: uid("cmt"), at: t0 + 55 * 60000, author: who, text: "Reproduced locally from the recording. Fix is up, will mark fixed once it's on staging." });
    } else if (f.firstSeenAt < recent) {
      if (f.bug.id === "ime-search") {
        s.status = "dismissed";
        s.dismissReason = "Duplicate of HLX-377";
        s.history.push({ at: t0 + 3 * HOUR, actor: "Rachel Kim", text: "dismissed this: Duplicate of HLX-377" });
      } else {
        s.status = "confirmed";
        s.assignee = who;
        s.history.push({ at: t0 + 25 * 60000, actor: who, text: "confirmed this as a bug" });
        if (f.bug.severity !== "P2" || idx % 2 === 0) {
          s.issue = { provider: "linear", key: `HLX-${issueNo}`, url: `https://linear.app/issue/HLX-${issueNo++}` };
          s.history.push({ at: t0 + 27 * 60000, actor: who, text: `created Linear issue ${s.issue.key}` });
        }
        if (f.bug.id === "double-sub") {
          s.comments.push({ id: uid("cmt"), at: t0 + 30 * 60000, author: "Ana Sousa", text: "This one is bad. Stripe dashboard shows 3 real double charges on prod last month that match this pattern." });
          s.comments.push({ id: uid("cmt"), at: t0 + 52 * 60000, author: "Kenji Mori", text: "Adding an idempotency key on the client and a unique constraint on (workspace_id, status=active). PR soon." });
        }
      }
    }
    if (Object.keys(s).length > 2 || s.history.length) d.findingState[key] = s;

    /* regression tests for everything the team confirmed or fixed */
    if (s.status === "fixed" || s.status === "confirmed") {
      const createdAt = t0 + 50 * 60000;
      const runsAfter = d.runs
        .filter((r) => !r.canceledAt && r.createdAt > createdAt && now - r.createdAt > planRun(r).doneAt)
        .map((r) => r.createdAt + planRun(r).doneAt);
      const base = 2100 + ((f.bug.id.length * 131) % 1900);
      const t: RegressionTest = {
        id: uid("tst"),
        projectId,
        findingId: f.id,
        bugId: f.bug.id,
        name: f.bug.test.name,
        file: `tests/feena/${f.bug.id}.spec.ts`,
        createdAt,
        createdBy: who,
        runs: [createdAt, ...runsAfter].map((at, k) => ({
          at,
          result: s.fixedAt && at >= s.fixedAt ? "pass" : "fail",
          ms: Math.round(base * (0.92 + ((k * 7) % 16) / 100)),
        })),
      };
      d.tests.push(t);
      s.testId = t.id;
      s.history.push({ at: createdAt, actor: who, text: "saved a regression test to the suite" });
      d.findingState[key] = s;
    }
  });

  /* ——— notifications and audit trail ——— */
  const recentRuns = d.runs.filter((r) => d.announced.includes(r.id)).slice(-5);
  for (const r of recentRuns) {
    const plan = planRun(r);
    const n = r.canceledAt ? 0 : plan.findings.length;
    d.notifications.push({
      id: `${wsId}:${uid()}`,
      at: r.canceledAt ?? r.createdAt + plan.doneAt,
      kind: "run",
      title: r.canceledAt ? `Run #${r.number} canceled` : `Run #${r.number} finished · ${n} finding${n === 1 ? "" : "s"}`,
      body: `${r.host} · ${r.agentCount} agents`,
      href: `/app/runs/${r.id}`,
      read: r.createdAt < now - 2 * DAY,
    });
  }
  d.notifications.push({ id: `${wsId}:${uid()}`, at: now - 2 * DAY, kind: "member", title: "Invitation sent to tomas@helix.so", href: "/app/settings?tab=members", read: true });

  ws.audit = [
    { id: uid("evt"), at: now - 5 * HOUR, actor: "kenji@helix.so", action: "Launched run #12", target: project.host },
    { id: uid("evt"), at: now - 2 * DAY, actor: SANDBOX_EMAIL, action: "Invited tomas@helix.so as Member" },
    { id: uid("evt"), at: now - 7.1 * DAY, actor: "ana@helix.so", action: "Canceled run #6" },
    { id: uid("evt"), at: now - 18 * DAY, actor: SANDBOX_EMAIL, action: "Created API key “Vercel deploy hook”" },
    { id: uid("evt"), at: now - 20 * DAY, actor: SANDBOX_EMAIL, action: "Connected greptile", target: "helix-hq/web" },
    { id: uid("evt"), at: now - 40 * DAY, actor: SANDBOX_EMAIL, action: "Created project staging.helix.so" },
    { id: uid("evt"), at: now - 41 * DAY, actor: SANDBOX_EMAIL, action: "Created workspace" },
  ];
}
