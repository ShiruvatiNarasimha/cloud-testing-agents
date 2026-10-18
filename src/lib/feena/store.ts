"use client";

/* Feena's client data layer. One document persisted to localStorage, exposed
   through useSyncExternalStore, with plain functions as mutations. Tabs stay in
   sync through the storage event. */

import { useMemo, useSyncExternalStore } from "react";
import { DEFAULT_CONSTRAINTS, PLANS, TRIAL_DAYS, bugById } from "./catalog";
import { allFindings, type Finding } from "./findings";
import { planRun } from "./plan";
import { uid } from "./rng";
import type {
  ApiKey,
  Card,
  DB,
  FindingState,
  FindingStatus,
  IntegrationId,
  Journey,
  Member,
  Notification,
  PlanId,
  Project,
  RegressionTest,
  Role,
  Run,
  Severity,
  Trigger,
  User,
  Workspace,
} from "./types";

const KEY = "feena:db:v1";

const EMPTY: DB = {
  version: 1,
  users: [],
  session: null,
  workspaces: [],
  projects: [],
  runs: [],
  findingState: {},
  tests: [],
  notifications: [],
  announced: [],
};

let db: DB | null = null;
const listeners = new Set<() => void>();

function read(): DB {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DB;
      if (parsed.version === 1) return { ...EMPTY, ...parsed };
    }
  } catch {}
  return structuredClone(EMPTY);
}

function emit() {
  for (const l of listeners) l();
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      db = read();
      emit();
    }
  };
  if (listeners.size === 1) window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot() {
  if (db === null) db = read();
  return db;
}

export function getDB() {
  return getSnapshot();
}

function update(fn: (d: DB) => void) {
  const next = structuredClone(getSnapshot());
  fn(next);
  db = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  emit();
}

/* null on the server and during hydration */
export function useDB(): DB | null {
  return useSyncExternalStore(subscribe, getSnapshot, () => null);
}

/* ——— clock ——— */

let now = 0;
const clockListeners = new Set<() => void>();
let clockTimer: ReturnType<typeof setInterval> | undefined;

function subscribeClock(cb: () => void) {
  clockListeners.add(cb);
  if (!clockTimer) {
    now = Date.now();
    clockTimer = setInterval(() => {
      now = Date.now();
      for (const l of clockListeners) l();
    }, 500);
  }
  return () => {
    clockListeners.delete(cb);
    if (!clockListeners.size && clockTimer) {
      clearInterval(clockTimer);
      clockTimer = undefined;
    }
  };
}

export function useNow() {
  return useSyncExternalStore(
    subscribeClock,
    () => (now === 0 ? (now = Date.now()) : now),
    () => 0,
  );
}

/* ——— session ——— */

export type Session = { db: DB; user: User; ws: Workspace };

export function useSession(): Session | null {
  const d = useDB();
  return useMemo(() => {
    if (!d?.session) return null;
    const user = d.users.find((u) => u.id === d.session!.userId);
    if (!user) return null;
    const ws = d.workspaces.find((w) => w.id === user.workspaceId);
    if (!ws) return null;
    return { db: d, user, ws };
  }, [d]);
}

export function useWorkspaceData(s: Session) {
  return useMemo(() => {
    const projects = s.db.projects.filter((p) => p.workspaceId === s.ws.id).sort((a, b) => a.createdAt - b.createdAt);
    const ids = new Set(projects.map((p) => p.id));
    const runs = s.db.runs.filter((r) => ids.has(r.projectId)).sort((a, b) => b.createdAt - a.createdAt);
    const tests = s.db.tests.filter((t) => ids.has(t.projectId)).sort((a, b) => b.createdAt - a.createdAt);
    const notifications = s.db.notifications.filter((n) => n.id.startsWith(s.ws.id)).sort((a, b) => b.at - a.at);
    return { projects, runs, tests, notifications, projectIds: ids };
  }, [s]);
}

export function useFindings(s: Session, now: number): Finding[] {
  const { projectIds } = useWorkspaceData(s);
  const all = allFindings(s.db, now);
  return useMemo(() => all.filter((f) => projectIds.has(f.projectId)), [all, projectIds]);
}

/* ——— helpers ——— */

export async function hashPassword(pw: string) {
  const data = new TextEncoder().encode(`feena:${pw}`);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function me(d: DB) {
  const user = d.users.find((u) => u.id === d.session?.userId);
  const ws = d.workspaces.find((w) => w.id === user?.workspaceId);
  return { user, ws };
}

function audit(d: DB, action: string, target?: string) {
  const { user, ws } = me(d);
  if (!ws) return;
  ws.audit.unshift({ id: uid("evt"), at: Date.now(), actor: user?.email ?? "system", action, target });
  ws.audit = ws.audit.slice(0, 200);
}

function notify(d: DB, wsId: string, n: Omit<Notification, "id" | "at"> & { at?: number }) {
  d.notifications.unshift({ id: `${wsId}:${uid()}`, at: n.at ?? Date.now(), ...n });
  d.notifications = d.notifications.slice(0, 120);
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 32) || "workspace";
}

export function hostOf(url: string) {
  try {
    return new URL(url).host;
  } catch {
    return url.replace(/^https?:\/\//, "").split("/")[0];
  }
}

const BRAND_COLORS = ["#e5603b", "#3b6fe5", "#14a37f", "#8b5cf6", "#d9822b", "#0ea5e9", "#db2777"];

export function brandFor(host: string) {
  const parts = host.split(".").filter((p) => !["www", "staging", "stage", "dev", "preview", "qa", "test", "app", "beta", "uat"].includes(p));
  const base = parts.length > 1 ? parts[parts.length - 2] : parts[0] ?? host;
  const name = base.charAt(0).toUpperCase() + base.slice(1);
  let h = 0;
  for (const c of base) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return { name: name || "App", color: BRAND_COLORS[h % BRAND_COLORS.length] };
}

/* ——— auth ——— */

export const auth = {
  async signup(input: { name: string; email: string; password: string; company: string; plan: PlanId }) {
    const email = input.email.trim().toLowerCase();
    if (getDB().users.some((u) => u.email === email)) throw new Error("An account with this email already exists. Log in instead.");
    const passwordHash = await hashPassword(input.password);
    const now = Date.now();
    const userId = uid("usr");
    const wsId = uid("ws");
    update((d) => {
      d.users.push({ id: userId, name: input.name.trim(), email, passwordHash, createdAt: now, workspaceId: wsId });
      d.workspaces.push({
        id: wsId,
        name: input.company.trim() || `${input.name.split(" ")[0]}'s team`,
        slug: slugify(input.company || input.name),
        plan: input.plan,
        createdAt: now,
        trialEndsAt: now + TRIAL_DAYS * 86400000,
        region: "eu-west-1",
        retentionDays: PLANS[input.plan].retention,
        members: [{ id: userId, name: input.name.trim(), email, role: "Owner", status: "active", joinedAt: now }],
        integrations: {},
        apiKeys: [],
        invoices: [],
        audit: [{ id: uid("evt"), at: now, actor: email, action: "Created workspace" }],
        notify: { email: true, slack: false, digest: true },
      });
      d.session = { userId };
      notify(d, wsId, { kind: "billing", title: `Your ${TRIAL_DAYS}-day ${PLANS[input.plan].name} trial has started`, body: "No card needed until the trial ends.", href: "/app/settings?tab=billing" });
    });
  },
  async login(email: string, password: string) {
    const d = getDB();
    const user = d.users.find((u) => u.email === email.trim().toLowerCase());
    if (!user || user.passwordHash !== (await hashPassword(password))) throw new Error("Incorrect email or password.");
    update((x) => {
      x.session = { userId: user.id };
    });
  },
  logout() {
    update((d) => {
      d.session = null;
    });
  },
  emailExists(email: string) {
    return getDB().users.some((u) => u.email === email.trim().toLowerCase());
  },
  async changePassword(current: string, next: string) {
    const { user } = me(getDB());
    if (!user) return;
    if (user.passwordHash !== (await hashPassword(current))) throw new Error("Current password is incorrect.");
    const h = await hashPassword(next);
    update((d) => {
      const u = d.users.find((x) => x.id === user.id)!;
      u.passwordHash = h;
      audit(d, "Changed password");
    });
  },
  updateProfile(name: string) {
    update((d) => {
      const { user, ws } = me(d);
      if (!user) return;
      user.name = name;
      const m = ws?.members.find((x) => x.id === user.id);
      if (m) m.name = name;
    });
  },
  /* used by the sandbox seed */
  _replace(fn: (d: DB) => void) {
    update(fn);
  },
};

/* ——— workspace ——— */

export const workspace = {
  update(patch: Partial<Pick<Workspace, "name" | "slug" | "region" | "retentionDays" | "role" | "teamSize" | "notify">>) {
    update((d) => {
      const { ws } = me(d);
      if (!ws) return;
      Object.assign(ws, patch);
      if (patch.name || patch.slug || patch.region || patch.retentionDays) audit(d, "Updated workspace settings");
    });
  },
  invite(email: string, role: Role) {
    update((d) => {
      const { ws } = me(d);
      if (!ws) return;
      const m: Member = { id: uid("mem"), name: email.split("@")[0], email: email.toLowerCase(), role, status: "invited", joinedAt: Date.now() };
      ws.members.push(m);
      audit(d, `Invited ${email} as ${role}`);
      notify(d, ws.id, { kind: "member", title: `Invitation sent to ${email}`, href: "/app/settings?tab=members" });
    });
  },
  setRole(memberId: string, role: Role) {
    update((d) => {
      const { ws } = me(d);
      const m = ws?.members.find((x) => x.id === memberId);
      if (!m) return;
      m.role = role;
      audit(d, `Changed role of ${m.email} to ${role}`);
    });
  },
  remove(memberId: string) {
    update((d) => {
      const { ws } = me(d);
      if (!ws) return;
      const m = ws.members.find((x) => x.id === memberId);
      ws.members = ws.members.filter((x) => x.id !== memberId);
      if (m) audit(d, `Removed ${m.email}`);
    });
  },
  connect(id: IntegrationId, account: string) {
    update((d) => {
      const { ws } = me(d);
      if (!ws) return;
      ws.integrations[id] = { connected: true, account, connectedAt: Date.now() };
      audit(d, `Connected ${id}`, account);
    });
  },
  disconnect(id: IntegrationId) {
    update((d) => {
      const { ws } = me(d);
      if (!ws) return;
      ws.integrations[id] = { connected: false };
      audit(d, `Disconnected ${id}`);
    });
  },
  createKey(name: string) {
    const secret = `fk_live_${uid("", 32)}`;
    update((d) => {
      const { ws } = me(d);
      if (!ws) return;
      const key: ApiKey = { id: uid("key"), name, prefix: secret.slice(0, 15), createdAt: Date.now() };
      ws.apiKeys.unshift(key);
      audit(d, `Created API key “${name}”`);
    });
    return secret;
  },
  revokeKey(id: string) {
    update((d) => {
      const { ws } = me(d);
      const k = ws?.apiKeys.find((x) => x.id === id);
      if (!k) return;
      k.revokedAt = Date.now();
      audit(d, `Revoked API key “${k.name}”`);
    });
  },
  setPlan(plan: PlanId) {
    update((d) => {
      const { ws } = me(d);
      if (!ws) return;
      ws.plan = plan;
      ws.retentionDays = Math.min(ws.retentionDays, PLANS[plan].retention) || PLANS[plan].retention;
      audit(d, `Changed plan to ${PLANS[plan].name}`);
      notify(d, ws.id, { kind: "billing", title: `You're on the ${PLANS[plan].name} plan`, href: "/app/settings?tab=billing" });
    });
  },
  setCard(card: Card) {
    update((d) => {
      const { ws } = me(d);
      if (!ws) return;
      ws.card = card;
      audit(d, `Updated payment method (${card.brand} •••• ${card.last4})`);
    });
  },
};

/* ——— projects ——— */

export type ProjectDraft = Omit<Project, "id" | "workspaceId" | "createdAt" | "createdBy" | "schedules" | "setupComplete">;

export function newProjectDraft(url = ""): ProjectDraft {
  const host = hostOf(url);
  return {
    name: "",
    url,
    host,
    brand: brandFor(host),
    verification: { method: "meta", token: `fv_${uid("", 22)}` },
    access: {
      mode: "form",
      loginUrl: "/login",
      successCheck: "URL contains /acme",
      accounts: [],
      headers: [],
      allowlistConfirmed: false,
    },
    journeys: [],
    constraints: structuredClone(DEFAULT_CONSTRAINTS),
    agentCount: 8,
  };
}

export const projects = {
  create(draft: ProjectDraft) {
    const id = uid("prj");
    update((d) => {
      const { user, ws } = me(d);
      if (!ws || !user) return;
      d.projects.push({
        ...draft,
        id,
        workspaceId: ws.id,
        createdAt: Date.now(),
        createdBy: user.email,
        schedules: [],
        setupComplete: true,
      });
      audit(d, `Created project ${draft.host}`);
    });
    return id;
  },
  update(id: string, fn: (p: Project) => void) {
    update((d) => {
      const p = d.projects.find((x) => x.id === id);
      if (p) fn(p);
    });
  },
  remove(id: string) {
    update((d) => {
      const p = d.projects.find((x) => x.id === id);
      d.projects = d.projects.filter((x) => x.id !== id);
      const runIds = new Set(d.runs.filter((r) => r.projectId === id).map((r) => r.id));
      d.runs = d.runs.filter((r) => !runIds.has(r.id));
      d.tests = d.tests.filter((t) => t.projectId !== id);
      for (const k of Object.keys(d.findingState)) if (k.startsWith(`${id}:`)) delete d.findingState[k];
      if (p) audit(d, `Deleted project ${p.host}`);
    });
  },
};

/* ——— runs ——— */

export const runs = {
  launch(projectId: string, opts: { agentCount?: number; journeys?: Journey[]; trigger?: Trigger; triggerLabel?: string } = {}) {
    const id = `run_${uid("", 8)}`;
    update((d) => {
      const { user, ws } = me(d);
      const p = d.projects.find((x) => x.id === projectId);
      if (!p || !ws) return;
      const wsProjects = new Set(d.projects.filter((x) => x.workspaceId === ws.id).map((x) => x.id));
      const number = d.runs.filter((r) => wsProjects.has(r.projectId)).reduce((m, r) => Math.max(m, r.number), 0) + 1;
      const fixed = Object.entries(d.findingState)
        .filter(([k, v]) => k.startsWith(`${projectId}:`) && v.status === "fixed")
        .map(([k]) => k.split(":")[1]);
      const journeys = opts.journeys ?? p.journeys.filter((j) => j.selected);
      const run: Run = {
        id,
        number,
        projectId,
        host: p.host,
        createdAt: Date.now(),
        createdBy: user?.email ?? "api",
        trigger: opts.trigger ?? "manual",
        triggerLabel: opts.triggerLabel ?? (opts.trigger ? undefined : `manual · ${user?.name.split(" ")[0] ?? "API"}`),
        seed: uid("", 16),
        agentCount: Math.min(opts.agentCount ?? p.agentCount, PLANS[ws.plan].maxAgents),
        journeys: structuredClone(journeys),
        constraints: structuredClone(p.constraints),
        authMode: p.access.mode,
        accounts: p.access.mode === "none" ? [] : p.access.accounts.map((a) => a.username).filter(Boolean),
        captchaBypass: Boolean(p.access.captchaBypass),
        fixed,
        region: ws.region,
      };
      d.runs.push(run);
      audit(d, `Launched run #${number}`, p.host);
    });
    return id;
  },
  cancel(id: string) {
    update((d) => {
      const r = d.runs.find((x) => x.id === id);
      if (!r || r.canceledAt) return;
      r.canceledAt = Date.now();
      audit(d, `Canceled run #${r.number}`);
    });
  },
};

/* ——— findings ——— */

function fs(d: DB, key: string): FindingState {
  return (d.findingState[key] ??= { comments: [], history: [] });
}

function actor(d: DB) {
  return me(d).user?.name ?? "Someone";
}

export const findings = {
  setStatus(key: string, status: FindingStatus, reason?: string) {
    update((d) => {
      const s = fs(d, key);
      s.status = status;
      if (status === "dismissed") s.dismissReason = reason;
      if (status === "fixed") s.fixedAt = Date.now();
      const verb = { needs_review: "reopened this finding", confirmed: "confirmed this as a bug", dismissed: `dismissed this${reason ? `: ${reason}` : ""}`, fixed: "marked this as fixed" }[status];
      s.history.push({ at: Date.now(), actor: actor(d), text: verb });
    });
  },
  setSeverity(key: string, severity: Severity) {
    update((d) => {
      const s = fs(d, key);
      s.severity = severity;
      s.history.push({ at: Date.now(), actor: actor(d), text: `changed severity to ${severity}` });
    });
  },
  assign(key: string, who: string) {
    update((d) => {
      const s = fs(d, key);
      s.assignee = who;
      s.history.push({ at: Date.now(), actor: actor(d), text: `assigned this to ${who}` });
    });
  },
  comment(key: string, text: string) {
    update((d) => {
      fs(d, key).comments.push({ id: uid("cmt"), at: Date.now(), author: actor(d), text });
    });
  },
  linkIssue(key: string, provider: "linear" | "github" | "jira", ref: string) {
    update((d) => {
      const s = fs(d, key);
      const url =
        provider === "linear"
          ? `https://linear.app/issue/${ref}`
          : provider === "github"
            ? `https://github.com/issues/${ref.replace("#", "")}`
            : `https://atlassian.net/browse/${ref}`;
      s.issue = { provider, key: ref, url };
      s.history.push({ at: Date.now(), actor: actor(d), text: `created ${provider === "github" ? "GitHub issue" : provider === "linear" ? "Linear issue" : "Jira ticket"} ${ref}` });
      if (!s.status || s.status === "needs_review") s.status = "confirmed";
    });
  },
  saveTest(f: Finding) {
    const id = uid("tst");
    update((d) => {
      const s = fs(d, f.key);
      if (s.testId) return;
      s.testId = id;
      if (!s.status || s.status === "needs_review") s.status = "confirmed";
      s.history.push({ at: Date.now(), actor: actor(d), text: "saved a regression test to the suite" });
      const t: RegressionTest = {
        id,
        projectId: f.projectId,
        findingId: f.id,
        bugId: f.bug.id,
        name: f.bug.test.name,
        file: `tests/feena/${f.bug.id}.spec.ts`,
        createdAt: Date.now(),
        createdBy: actor(d),
        runs: [{ at: Date.now(), result: s.status === "fixed" ? "pass" : "fail", ms: 2400 + (f.bug.id.length * 97) % 1800 }],
      };
      d.tests.push(t);
    });
    return id;
  },
  removeTest(testId: string) {
    update((d) => {
      d.tests = d.tests.filter((t) => t.id !== testId);
      for (const s of Object.values(d.findingState)) if (s.testId === testId) delete s.testId;
    });
  },
};

/* Regression suite results follow the bug: failing until it is fixed. */
export const tests = {
  record(ids: string[]) {
    update((d) => {
      for (const t of d.tests) {
        if (!ids.includes(t.id)) continue;
        const key = `${t.projectId}:${t.bugId}`;
        const fixed = d.findingState[key]?.status === "fixed";
        const last = t.runs[t.runs.length - 1]?.ms ?? 2600;
        t.runs.push({ at: Date.now(), result: fixed ? "pass" : "fail", ms: Math.round(last * (0.9 + ((t.runs.length * 37) % 20) / 100)) });
        t.runs = t.runs.slice(-30);
      }
      const { ws } = me(d);
      if (ws) {
        const list = d.tests.filter((t) => ids.includes(t.id));
        const failing = list.filter((t) => t.runs[t.runs.length - 1]?.result === "fail").length;
        notify(d, ws.id, {
          kind: "test",
          title: failing ? `Regression suite: ${failing} of ${list.length} failing` : `Regression suite passed (${list.length} tests)`,
          href: "/app/tests",
        });
      }
    });
  },
};

/* ——— notifications & run completion ——— */

export const inbox = {
  markAllRead(wsId: string) {
    update((d) => {
      for (const n of d.notifications) if (n.id.startsWith(wsId)) n.read = true;
    });
  },
  markRead(id: string) {
    update((d) => {
      const n = d.notifications.find((x) => x.id === id);
      if (n) n.read = true;
    });
  },
};

/* Called by the app shell's ticker. Returns runs that just finished. */
export function announceFinished(wsId: string, nowMs: number) {
  const d = getDB();
  const projectIds = new Set(d.projects.filter((p) => p.workspaceId === wsId).map((p) => p.id));
  const done = d.runs.filter((r) => {
    if (!projectIds.has(r.projectId) || d.announced.includes(r.id)) return false;
    const plan = planRun(r);
    return r.canceledAt !== undefined || nowMs - r.createdAt >= plan.doneAt;
  });
  if (!done.length) return [];
  const known = allFindings(d, nowMs);
  const fresh = (runId: string) => known.filter((f) => f.occurrences[0].runId === runId).length;
  const out: { run: Run; findings: number; fresh: number; canceled: boolean }[] = [];
  update((x) => {
    for (const r of done) {
      x.announced.push(r.id);
      const plan = planRun(r);
      const canceled = r.canceledAt !== undefined && r.canceledAt - r.createdAt < plan.doneAt;
      const n = canceled ? plan.findings.filter((f) => f.confirmedAt <= r.canceledAt! - r.createdAt).length : plan.findings.length;
      const nNew = fresh(r.id);
      out.push({ run: r, findings: n, fresh: nNew, canceled });
      notify(x, wsId, {
        at: canceled ? r.canceledAt : r.createdAt + plan.doneAt,
        kind: "run",
        title: canceled
          ? `Run #${r.number} canceled`
          : `Run #${r.number} finished · ${nNew ? `${nNew} new finding${nNew === 1 ? "" : "s"}` : n ? `${n} known bug${n === 1 ? "" : "s"} still failing` : "all journeys passed"}`,
        body: `${r.host} · ${r.agentCount} agents`,
        href: `/app/runs/${r.id}`,
      });
      if (!canceled) {
        const suite = x.tests.filter((t) => t.projectId === r.projectId);
        for (const t of suite) {
          const fixed = x.findingState[`${t.projectId}:${t.bugId}`]?.status === "fixed";
          const last = t.runs[t.runs.length - 1]?.ms ?? 2600;
          t.runs.push({ at: r.createdAt + plan.doneAt, result: fixed ? "pass" : "fail", ms: last });
          t.runs = t.runs.slice(-30);
        }
      }
    }
    x.announced = x.announced.slice(-500);
  });
  return out;
}

export function bugTitle(bugId: string) {
  return bugById(bugId)?.title ?? bugId;
}
