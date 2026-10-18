"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertTriangle,
  Check,
  CircleDashed,
  Globe,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { EASE } from "@/components/site/primitives";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";
import {
  BROWSERS,
  CATEGORY_LABEL,
  GREPTILE_HINTS,
  JOURNEYS,
  LOCALES,
  PLANS,
  REGIONS,
  SITE_PAGES,
  VIEWPORTS,
} from "@/lib/feena/catalog";
import { hash, uid } from "@/lib/feena/rng";
import { brandFor, workspace as wsActions, type ProjectDraft } from "@/lib/feena/store";
import type { AuthMode, Constraints, DiscoveredPage, Journey, JourneyCategory, PlanId, Workspace } from "@/lib/feena/types";
import { CopyButton, CopyField, Segmented, Shot } from "./bits";
import { Checkmark, Choice, Chips, Field, Select, TextArea, TextInput, ToggleRow } from "./form";

export type Draft = ProjectDraft & { scouted?: boolean };
type SetDraft = (fn: (d: Draft) => Draft) => void;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/* ——— A · Staging URL ——— */

const PRIVATE = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|0\.0\.0\.0|\[?::1\]?)|\.(local|internal|lan|localhost)$/i;
const STAGING_HINT = /(staging|stage|stg|dev|preview|test|qa|sandbox|uat|beta|demo|vercel\.app|netlify\.app|pages\.dev|onrender\.com|fly\.dev|herokuapp\.com|ngrok|trycloudflare)/i;

export function validateUrl(raw: string): { url?: string; host?: string; error?: string; warning?: string; info?: string } {
  const v = raw.trim();
  if (!v) return {};
  let u: URL;
  try {
    u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
  } catch {
    return { error: "That doesn't look like a URL. Try something like https://staging.yourapp.com" };
  }
  if (!/^https?:$/.test(u.protocol)) return { error: "Use an http:// or https:// URL." };
  if (!u.hostname.includes(".") && u.hostname !== "localhost") return { error: "Use a full domain, like staging.yourapp.com" };
  if (PRIVATE.test(u.hostname))
    return {
      error: `Feena's browsers run in the cloud and can't reach ${u.hostname}. Expose it with a tunnel (ngrok, Cloudflare Tunnel) or use a public staging URL.`,
    };
  const url = `${u.protocol}//${u.host}${u.pathname === "/" ? "" : u.pathname.replace(/\/$/, "")}`;
  const out: ReturnType<typeof validateUrl> = { url, host: u.host };
  if (u.protocol === "http:") out.warning = "This URL uses plain HTTP. Agents will send test credentials unencrypted. Use HTTPS if you can.";
  else if (!STAGING_HINT.test(u.host)) out.info = "This doesn't look like a staging URL. If it's production, choose “Production, read-only” under Limits so agents only run safe journeys.";
  return out;
}

function fakeIp(host: string) {
  const h = hash(host);
  return `34.${(h % 180) + 20}.${(h >>> 8) % 255}.${((h >>> 16) % 250) + 2}`;
}

type Check = { label: string; detail?: string; state: "idle" | "run" | "ok" | "fail" };

function CheckList({ checks }: { checks: Check[] }) {
  return (
    <ul className="divide-y divide-line">
      {checks.map((c) => (
        <li key={c.label} className="flex items-center gap-3 py-2.5 text-[13px]">
          <span className="grid size-5 shrink-0 place-items-center">
            {c.state === "run" ? (
              <Loader2 className="size-4 animate-spin text-signal" />
            ) : c.state === "ok" ? (
              <span className="grid size-4.5 place-items-center rounded-full bg-pass text-white">
                <Check className="size-3" strokeWidth={3} />
              </span>
            ) : c.state === "fail" ? (
              <span className="grid size-4.5 place-items-center rounded-full bg-fail text-white">
                <X className="size-3" strokeWidth={3} />
              </span>
            ) : (
              <CircleDashed className="size-4 text-line-strong" />
            )}
          </span>
          <span className={cn(c.state === "idle" ? "text-ink-3" : "text-ink")}>{c.label}</span>
          {c.detail && <span className="ml-auto truncate pl-4 font-mono text-[11.5px] text-ink-3">{c.detail}</span>}
        </li>
      ))}
    </ul>
  );
}

export function UrlStep({ draft, setDraft, verified, setVerified }: { draft: Draft; setDraft: SetDraft; verified: boolean; setVerified: (v: number | undefined) => void }) {
  const [raw, setRaw] = useState(draft.url);
  const [checks, setChecks] = useState<Check[] | null>(null);
  const [reachable, setReachable] = useState(Boolean(verified));
  const [busy, setBusy] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [vChecks, setVChecks] = useState<Check[] | null>(null);
  const v = validateUrl(raw);

  async function runChecks() {
    if (!v.url || !v.host) return;
    const host = v.host;
    setDraft((d) => ({ ...d, url: v.url!, host, brand: brandFor(host), name: d.name || `${brandFor(host).name} ${/staging|stage|stg/.test(host) ? "staging" : "web"}` }));
    setVerified(undefined);
    setVChecks(null);
    setReachable(false);
    setBusy(true);
    const base: Check[] = [
      { label: "DNS resolves", state: "idle" },
      { label: "TLS certificate", state: "idle" },
      { label: "Responds to a headless browser", state: "idle" },
      { label: "Not behind a login wall on /", state: "idle" },
    ];
    setChecks(base);
    const details = [
      fakeIp(host),
      v.url.startsWith("https") ? `valid · Let's Encrypt · ${30 + (hash(host) % 55)} days left` : "none (HTTP)",
      `HTTP 200 · ${180 + (hash(host) % 420)}ms`,
      "public landing page",
    ];
    for (let i = 0; i < base.length; i++) {
      setChecks((c) => c!.map((x, j) => (j === i ? { ...x, state: "run" } : x)));
      await wait(550 + (i === 2 ? 600 : 0));
      setChecks((c) => c!.map((x, j) => (j === i ? { ...x, state: "ok", detail: details[i] } : x)));
    }
    setBusy(false);
    setReachable(true);
  }

  async function verify() {
    setVerifying(true);
    const method = draft.verification.method;
    const base: Check[] = [
      { label: method === "dns" ? `Look up TXT records on ${draft.host.split(".").slice(-2).join(".")}` : method === "file" ? "Fetch /.well-known/feena-verification.txt" : `Fetch ${draft.url}`, state: "run" },
      { label: "Match verification token", state: "idle" },
    ];
    setVChecks(base);
    await wait(900);
    setVChecks((c) => c!.map((x, j) => (j === 0 ? { ...x, state: "ok", detail: method === "dns" ? "2 records" : "200 OK" } : { ...x, state: "run" })));
    await wait(800);
    setVChecks((c) => c!.map((x, j) => (j === 1 ? { ...x, state: "ok", detail: `${draft.verification.token.slice(0, 10)}…` } : x)));
    setVerifying(false);
    setVerified(Date.now());
  }

  const token = draft.verification.token;
  const snippets = {
    meta: { label: "HTML meta tag", where: "Add to the <head> of your home page:", code: `<meta name="feena-site-verification" content="${token}" />` },
    dns: { label: "DNS TXT record", where: `Add a TXT record to ${draft.host.split(".").slice(-2).join(".") || "your domain"}:`, code: `feena-site-verification=${token}` },
    file: { label: "Verification file", where: "Serve this text at /.well-known/feena-verification.txt:", code: token },
  } as const;

  return (
    <div className="space-y-6">
      <Field
        label="Staging URL"
        htmlFor="url"
        error={v.error}
        hint={
          v.warning || v.info ? (
            <span className="flex items-start gap-1.5">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-warn" />
              {v.warning ?? v.info}
            </span>
          ) : (
            "A public URL you own. Preview deploys and tunnels work too."
          )
        }
      >
        <form
          className="flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            runChecks();
          }}
        >
          <div className="relative min-w-0 flex-1">
            <Globe className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-3" />
            <TextInput
              id="url"
              value={raw}
              onChange={(e) => {
                setRaw(e.target.value);
                if (reachable) {
                  setReachable(false);
                  setChecks(null);
                  setVChecks(null);
                  setVerified(undefined);
                }
              }}
              placeholder="https://staging.yourapp.com"
              className="h-11 pl-9 font-mono text-[13.5px]"
              aria-invalid={Boolean(v.error)}
              autoFocus
              spellCheck={false}
              autoCapitalize="off"
            />
          </div>
          <Button type="submit" disabled={!v.url || busy} className="h-11 gap-1.5 px-4 text-[14px]">
            {busy && <Loader2 className="size-4 animate-spin" />}
            {reachable ? "Check again" : "Check URL"}
          </Button>
        </form>
      </Field>
      {!raw && (
        <button
          type="button"
          onClick={() => setRaw("https://staging.helix.so")}
          className="-mt-3 text-[12.5px] text-ink-3 underline decoration-line-strong underline-offset-4 hover:text-ink"
        >
          No staging URL handy? Use the sample app
        </button>
      )}

      {checks && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE }} className="rounded-xl border border-line bg-card px-4 py-1">
          <CheckList checks={checks} />
        </motion.div>
      )}

      <AnimatePresence>
        {reachable && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE }} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
              <Field label="Project name" htmlFor="pname">
                <TextInput id="pname" value={draft.name} onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))} />
              </Field>
              <Field label="Region" hint="Where browsers run">
                <div className="flex h-10 items-center gap-2 rounded-lg border border-line bg-paper-2/50 px-3 text-[13px] text-ink-2">
                  <Globe className="size-3.5 text-ink-3" /> Workspace default
                </div>
              </Field>
            </div>

            <div className="rounded-xl border border-line bg-card">
              <div className="flex flex-col gap-3 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2 text-[14px] font-medium text-ink">
                    <ShieldCheck className="size-4" /> Prove you own {draft.host}
                  </div>
                  <p className="mt-0.5 text-[12.5px] text-ink-3">Feena never sends agents to a site that hasn’t been verified.</p>
                </div>
                {verified ? (
                  <span className="inline-flex h-7 items-center gap-1.5 rounded-full border border-pass/25 bg-pass/[0.07] px-2.5 text-[12px] font-medium text-pass">
                    <Check className="size-3.5" /> Verified
                  </span>
                ) : (
                  <Segmented
                    value={draft.verification.method}
                    onChange={(m) => setDraft((d) => ({ ...d, verification: { ...d.verification, method: m } }))}
                    options={[
                      { value: "meta", label: "Meta tag" },
                      { value: "dns", label: "DNS" },
                      { value: "file", label: "File" },
                    ]}
                  />
                )}
              </div>
              <div className="space-y-3 px-5 py-4">
                {!verified && (
                  <>
                    <p className="text-[13px] text-ink-2">{snippets[draft.verification.method].where}</p>
                    <div className="flex items-center gap-1 rounded-lg border border-line bg-night px-3 py-2.5">
                      <code className="min-w-0 flex-1 overflow-x-auto font-mono text-[12px] whitespace-nowrap text-[#e7e3da]">{snippets[draft.verification.method].code}</code>
                      <CopyButton value={snippets[draft.verification.method].code} className="text-white/60 hover:bg-white/10 hover:text-white" />
                    </div>
                  </>
                )}
                {vChecks && <CheckList checks={vChecks} />}
                {!verified && (
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <Button onClick={verify} disabled={verifying} className="h-9 gap-1.5 px-3.5">
                      {verifying && <Loader2 className="size-4 animate-spin" />}
                      Verify ownership
                    </Button>
                    <span className="text-[12px] text-ink-3">DNS changes can take a few minutes. You can leave this page and come back.</span>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ——— B · Access ——— */

const MODES: { id: AuthMode; title: string; body: string; icon: React.ReactNode }[] = [
  { id: "form", title: "Email and password", body: "Agents sign in through your login form with test accounts.", icon: <UserRound className="size-4" /> },
  { id: "none", title: "No sign-in needed", body: "Only public pages, like marketing and signup.", icon: <Globe className="size-4" /> },
  { id: "basic", title: "HTTP basic auth", body: "Staging is behind a username and password prompt.", icon: <Lock className="size-4" /> },
  { id: "sso", title: "SSO or OAuth", body: "Use a bypass header or a test identity provider.", icon: <KeyRound className="size-4" /> },
  { id: "magic", title: "Magic link", body: "Agents read sign-in emails from a Feena inbox.", icon: <Mail className="size-4" /> },
];

export function accessReady(d: Draft) {
  const a = d.access;
  if (a.mode === "none") return true;
  if (a.mode === "basic") return Boolean(a.basicUser && a.basicPass);
  if (a.mode === "sso") return a.headers.some((h) => h.key && h.value) || a.accounts.some((x) => x.username && x.password);
  if (a.mode === "magic") return a.accounts.some((x) => x.username);
  return a.accounts.some((x) => x.username && x.password);
}

export function AccessEditor({ draft, setDraft, ws }: { draft: Draft; setDraft: SetDraft; ws: Workspace }) {
  const a = draft.access;
  const set = (patch: Partial<Draft["access"]>) => setDraft((d) => ({ ...d, access: { ...d.access, ...patch } }));
  const region = REGIONS[ws.region];
  const inbox = `agents+${ws.slug}@inbox.feena.dev`;

  return (
    <div className="space-y-7">
      <div className="grid gap-2 sm:grid-cols-2">
        {MODES.map((m) => (
          <Choice
            key={m.id}
            selected={a.mode === m.id}
            onClick={() => set({ mode: m.id, testOk: undefined, testedAt: undefined })}
            title={m.title}
            body={m.body}
            icon={m.icon}
          />
        ))}
      </div>

      {(a.mode === "form" || a.mode === "sso") && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Login page" htmlFor="loginUrl" hint={`${draft.url}${a.loginUrl}`}>
            <TextInput id="loginUrl" mono value={a.loginUrl} onChange={(e) => set({ loginUrl: e.target.value })} placeholder="/login" />
          </Field>
          <Field label="Signed in when" htmlFor="success" hint="A URL or text agents check after signing in.">
            <TextInput id="success" value={a.successCheck} onChange={(e) => set({ successCheck: e.target.value })} placeholder="URL contains /dashboard" />
          </Field>
        </div>
      )}

      {a.mode === "basic" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Username" htmlFor="bu">
            <TextInput id="bu" value={a.basicUser ?? ""} onChange={(e) => set({ basicUser: e.target.value })} autoComplete="off" />
          </Field>
          <Field label="Password" htmlFor="bp">
            <TextInput id="bp" type="password" value={a.basicPass ?? ""} onChange={(e) => set({ basicPass: e.target.value })} autoComplete="new-password" />
          </Field>
        </div>
      )}

      {a.mode === "magic" && (
        <Field label="Feena inbox for this workspace" hint="Create test users with this address (plus-addressing works). Agents open the link from the email to sign in.">
          <CopyField value={inbox} />
        </Field>
      )}

      {a.mode !== "none" && a.mode !== "basic" && (
        <Accounts draft={draft} set={set} magic={a.mode === "magic"} />
      )}

      <div className="rounded-xl border border-line bg-card">
        <div className="border-b border-line px-5 py-3.5">
          <div className="text-[14px] font-medium text-ink">Network and headers</div>
          <p className="mt-0.5 text-[12.5px] text-ink-3">For staging behind a firewall, preview protection or bot detection.</p>
        </div>
        <div className="space-y-5 px-5 py-4">
          <Field label={`Feena egress IPs · ${region.label}`} hint="Every request also carries X-Feena-Run with the run ID, so you can find agent traffic in your logs.">
            <div className="flex flex-wrap items-center gap-1.5">
              {region.ips.map((ip) => (
                <span key={ip} className="rounded-md border border-line bg-paper/60 px-2 py-1 font-mono text-[11.5px] text-ink-2">
                  {ip}
                </span>
              ))}
              <CopyButton value={region.ips.join("\n")} label="Copy all" />
            </div>
          </Field>
          <Headers draft={draft} set={set} />
          <Field label="CAPTCHA bypass key" htmlFor="captcha" hint="Optional. Signup and login forms often show a CAPTCHA after a few attempts from the same IPs.">
            <TextInput id="captcha" mono value={a.captchaBypass ?? ""} onChange={(e) => set({ captchaBypass: e.target.value || undefined })} placeholder="hc_test_…" />
          </Field>
          <Checkmark
            checked={a.allowlistConfirmed}
            onChange={(v) => set({ allowlistConfirmed: v })}
            label="Staging is public, or I've allowlisted Feena's IPs"
          />
        </div>
      </div>

      <TestSignIn draft={draft} set={set} />

      <p className="flex items-start gap-2 text-[12.5px] leading-relaxed text-ink-3">
        <Lock className="mt-0.5 size-3.5 shrink-0" />
        Credentials are encrypted with AES-256 and only decrypted inside an isolated run sandbox. They never appear in logs, screenshots or exported tests.
      </p>
    </div>
  );
}

function Accounts({ draft, set, magic }: { draft: Draft; set: (p: Partial<Draft["access"]>) => void; magic: boolean }) {
  const accounts = draft.access.accounts;
  const update = (id: string, patch: Partial<(typeof accounts)[number]>) =>
    set({ accounts: accounts.map((x) => (x.id === id ? { ...x, ...patch } : x)), testOk: undefined });
  const add = () =>
    set({
      accounts: [...accounts, { id: uid("acc"), role: ["Owner", "Admin", "Member", "Viewer"][accounts.length] ?? "Member", username: "", password: "" }],
    });
  return (
    <div>
      <div className="mb-2 flex items-end justify-between gap-4">
        <div>
          <div className="text-[13px] font-medium text-ink">Test accounts</div>
          <p className="mt-0.5 text-[12.5px] text-ink-3">Add one per role to test permissions. Use accounts that only exist on staging.</p>
        </div>
      </div>
      <div className="overflow-hidden rounded-xl border border-line bg-card">
        <div className={cn("hidden gap-3 border-b border-line bg-paper-2/50 px-4 py-2 text-[11.5px] font-medium text-ink-3 sm:grid", magic ? "grid-cols-[120px_1fr_36px]" : "grid-cols-[120px_1fr_1fr_36px]")}>
          <span>Role</span>
          <span>Email</span>
          {!magic && <span>Password</span>}
          <span />
        </div>
        {accounts.map((acc) => (
          <div key={acc.id} className={cn("grid gap-2 border-b border-line px-4 py-3 last:border-0 sm:gap-3", magic ? "sm:grid-cols-[120px_1fr_36px]" : "sm:grid-cols-[120px_1fr_1fr_36px]")}>
            <Select value={acc.role} onChange={(e) => update(acc.id, { role: e.target.value })} className="h-9 text-[13px]">
              {["Owner", "Admin", "Member", "Viewer", "Billing", "Guest"].map((r) => (
                <option key={r}>{r}</option>
              ))}
            </Select>
            <TextInput value={acc.username} onChange={(e) => update(acc.id, { username: e.target.value })} placeholder="owner@yourapp.test" className="h-9 text-[13px]" autoComplete="off" />
            {!magic && (
              <TextInput type="password" value={acc.password} onChange={(e) => update(acc.id, { password: e.target.value })} placeholder="Password" className="h-9 text-[13px]" autoComplete="new-password" />
            )}
            <button
              type="button"
              onClick={() => set({ accounts: accounts.filter((x) => x.id !== acc.id) })}
              className="grid size-9 place-items-center rounded-lg text-ink-3 hover:bg-paper-2 hover:text-fail"
              aria-label="Remove account"
            >
              <Trash2 className="size-4" />
            </button>
          </div>
        ))}
        <button type="button" onClick={add} className="flex w-full items-center gap-2 px-4 py-3 text-[13px] text-ink-2 transition-colors hover:bg-paper-2/50 hover:text-ink">
          <Plus className="size-4" /> Add test account
        </button>
      </div>
    </div>
  );
}

function Headers({ draft, set }: { draft: Draft; set: (p: Partial<Draft["access"]>) => void }) {
  const hs = draft.access.headers;
  return (
    <Field label="Custom headers" hint="Sent with every request. For example x-vercel-protection-bypass, or a header your WAF allows.">
      <div className="space-y-2">
        {hs.map((h) => (
          <div key={h.id} className="flex gap-2">
            <TextInput mono value={h.key} onChange={(e) => set({ headers: hs.map((x) => (x.id === h.id ? { ...x, key: e.target.value } : x)) })} placeholder="x-header-name" className="h-9 flex-1" />
            <TextInput mono type="password" value={h.value} onChange={(e) => set({ headers: hs.map((x) => (x.id === h.id ? { ...x, value: e.target.value } : x)) })} placeholder="value" className="h-9 flex-1" autoComplete="new-password" />
            <button type="button" onClick={() => set({ headers: hs.filter((x) => x.id !== h.id) })} className="grid size-9 shrink-0 place-items-center rounded-lg text-ink-3 hover:bg-paper-2 hover:text-fail" aria-label="Remove header">
              <Trash2 className="size-4" />
            </button>
          </div>
        ))}
        <button type="button" onClick={() => set({ headers: [...hs, { id: uid("hdr"), key: "", value: "" }] })} className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-[12.5px] text-ink-2 hover:bg-paper-2 hover:text-ink">
          <Plus className="size-3.5" /> Add header
        </button>
      </div>
    </Field>
  );
}

function TestSignIn({ draft, set }: { draft: Draft; set: (p: Partial<Draft["access"]>) => void }) {
  const a = draft.access;
  const [lines, setLines] = useState<{ t: string; m: string; k?: "ok" | "err" }[]>([]);
  const [running, setRunning] = useState(false);
  const [shot, setShot] = useState<"login" | "dashboard" | null>(null);
  const ready = accessReady(draft);

  async function run() {
    setRunning(true);
    setLines([]);
    setShot(null);
    const push = (m: string, k?: "ok" | "err") => setLines((l) => [...l, { t: `00:0${Math.min(9, l.length)}.${(l.length * 37) % 10}`, m, k }]);
    push("Launching headless Chromium 131 in an isolated sandbox");
    await wait(600);
    if (a.mode === "none") {
      push(`GET ${draft.url}/ → 200`);
      setShot("dashboard");
      await wait(500);
      push("Public pages reachable. No sign-in configured.", "ok");
      set({ testOk: true, testedAt: Date.now() });
      setRunning(false);
      return;
    }
    if (a.mode === "basic") {
      push(`GET ${draft.url}/ with Authorization: Basic ${a.basicUser}:••••`);
      await wait(700);
      push("401 challenge answered → 200", "ok");
      setShot("dashboard");
      set({ testOk: true, testedAt: Date.now() });
      setRunning(false);
      return;
    }
    const acc = a.accounts.find((x) => x.username);
    push(`Open ${draft.url}${a.loginUrl || "/login"}`);
    setShot("login");
    await wait(700);
    if (!acc) {
      push("No test account to sign in with. Add one above.", "err");
      set({ testOk: false, testedAt: Date.now() });
      setRunning(false);
      return;
    }
    push(`Fill email: ${acc.username}`);
    await wait(450);
    if (a.mode === "magic") {
      push("Request sign-in link");
      await wait(900);
      push(`Email received in Feena inbox after 2.4s · opening link`);
      await wait(600);
    } else {
      if (!acc.password) {
        push(`Account ${acc.username} has no password`, "err");
        set({ testOk: false, testedAt: Date.now() });
        setRunning(false);
        return;
      }
      push("Fill password: ••••••••••••");
      await wait(450);
      push("Click “Sign in”");
      await wait(900);
    }
    push(`Check: ${a.successCheck || "signed in"} → passed`);
    setShot("dashboard");
    await wait(400);
    push(`Signed in as ${acc.username} in 2.8s. Session cookie stored for this run only.`, "ok");
    set({ testOk: true, testedAt: Date.now() });
    setRunning(false);
  }

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-card">
      <div className="flex flex-col gap-3 border-b border-line px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-[14px] font-medium text-ink">
            Test sign-in
            {a.testOk === true && <span className="rounded-full bg-pass/10 px-2 py-px text-[11px] text-pass">Passed</span>}
            {a.testOk === false && <span className="rounded-full bg-fail/10 px-2 py-px text-[11px] text-fail">Failed</span>}
          </div>
          <p className="mt-0.5 text-[12.5px] text-ink-3">Runs one headless browser against your staging app to check access before a real run.</p>
        </div>
        <Button variant="outline" onClick={run} disabled={running || !ready} className="h-9 gap-1.5 bg-card px-3.5">
          {running && <Loader2 className="size-4 animate-spin" />}
          {a.testOk === undefined ? "Run test" : "Run again"}
        </Button>
      </div>
      {lines.length > 0 && (
        <div className="grid gap-0 md:grid-cols-[1fr_280px]">
          <div className="min-w-0 bg-night p-4 font-mono text-[11.5px] leading-[1.8]">
            {lines.map((l, i) => (
              <motion.div key={i} initial={{ opacity: 0, x: -4 }} animate={{ opacity: 1, x: 0 }} className="flex gap-3">
                <span className="shrink-0 text-white/30">{l.t}</span>
                <span className={cn("min-w-0 break-words", l.k === "ok" ? "text-pass-glow" : l.k === "err" ? "text-fail-glow" : "text-white/70")}>{l.m}</span>
              </motion.div>
            ))}
            {running && <span className="inline-block h-3.5 w-1.5 animate-pulse bg-white/60 align-middle" />}
          </div>
          <div className="border-t border-line bg-paper-2/40 p-3 md:border-t-0 md:border-l">
            {shot && (
              <div className="overflow-hidden rounded-md border border-line-strong">
                <Shot spec={shot === "login" ? { page: "login", fields: { email: a.accounts[0]?.username ?? "" } } : { page: "dashboard" }} brand={draft.brand} />
              </div>
            )}
            <div className="mt-2 font-mono text-[10.5px] text-ink-3">screenshot · 1440 × 900</div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ——— C · What to test ——— */

export function suggestJourneys(pages: DiscoveredPage[], greptile: boolean, existing: Journey[]): Journey[] {
  const seen = new Set(pages.map((p) => p.page));
  const out: Journey[] = [];
  for (const t of JOURNEYS) {
    if (!t.pages.some((p) => seen.has(p))) continue;
    const prev = existing.find((j) => j.templateId === t.id);
    const hint = greptile ? GREPTILE_HINTS.find((h) => h.journey === t.id) : undefined;
    out.push(
      prev ?? {
        id: uid("jrn"),
        templateId: t.id,
        name: t.name,
        goal: t.goal,
        route: t.route,
        category: t.category,
        priority: hint && t.priority === "normal" ? "high" : t.priority,
        source: hint ? "greptile" : "scout",
        selected: t.priority !== "normal" || Boolean(hint),
        hint: hint?.text,
      },
    );
  }
  return [...out, ...existing.filter((j) => j.source === "custom")];
}

export function ScopeEditor({ draft, setDraft, ws }: { draft: Draft; setDraft: SetDraft; ws: Workspace }) {
  const plan = PLANS[ws.plan];
  const [goal, setGoal] = useState(draft.scout?.goal ?? "");
  const [scouting, setScouting] = useState(false);
  const [pages, setPages] = useState<DiscoveredPage[]>(draft.scout?.pages ?? []);
  const [current, setCurrent] = useState<string | null>(null);
  const [custom, setCustom] = useState(false);
  const [greptile, setGreptile] = useState(false);
  const connected = Boolean(ws.integrations.greptile?.connected);
  const cancelled = useRef(false);

  useEffect(() => {
    cancelled.current = false;
    return () => {
      cancelled.current = true;
    };
  }, []);

  async function scout() {
    setScouting(true);
    setPages([]);
    const order = SITE_PAGES.filter((p) => draft.access.mode !== "none" || ["landing", "login", "signup"].includes(p.page)).slice(0, plan.scoutPages);
    const found: DiscoveredPage[] = [];
    for (const p of order) {
      if (cancelled.current) return;
      setCurrent(p.route);
      await wait(650 + (hash(p.route) % 500));
      const d: DiscoveredPage = { ...p, loadMs: 140 + (hash(draft.host + p.route) % 520) };
      found.push(d);
      setPages([...found]);
    }
    setCurrent(null);
    setScouting(false);
    const journeys = suggestJourneys(found, connected, draft.journeys);
    if (goal.trim() && !draft.journeys.some((j) => j.source === "custom" && j.goal === goal.trim())) {
      journeys.push(customJourney(goal.trim(), goal.trim().slice(0, 48), "/", "high"));
    }
    setDraft((d) => ({ ...d, scouted: true, scout: { at: Date.now(), pages: found, goal: goal.trim() || undefined }, journeys }));
  }

  const totalLinks = pages.reduce((n, p) => n + p.links, 0);
  const totalForms = pages.reduce((n, p) => n + p.forms, 0);
  const totalControls = pages.reduce((n, p) => n + p.controls, 0);
  const selected = draft.journeys.filter((j) => j.selected).length;

  return (
    <div className="space-y-7">
      <div className="rounded-xl border border-line bg-card">
        <div className="flex flex-col gap-3 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-[14px] font-medium text-ink">Scout {draft.host}</div>
            <p className="mt-0.5 text-[12.5px] text-ink-3">
              One headless browser reviews up to {plan.scoutPages} pages and maps links, forms and controls. Nothing is submitted.
            </p>
          </div>
          <Button onClick={scout} disabled={scouting} variant={pages.length ? "outline" : "default"} className={cn("h-9 shrink-0 gap-1.5 px-3.5", pages.length && "bg-card")}>
            {scouting ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
            {scouting ? "Scouting…" : pages.length ? "Scout again" : "Start scouting"}
          </Button>
        </div>
        <div className="space-y-4 px-5 py-4">
          <Field label="Journey goal" hint="Optional. Describe a flow that needs extra steps, in plain English. Feena turns it into a journey.">
            <TextArea
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="An admin invites a teammate, the teammate accepts from email and can see the Projects page."
              className="min-h-[68px]"
            />
          </Field>
          {(pages.length > 0 || scouting) && (
            <>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {pages.map((p) => (
                  <motion.div key={p.route} initial={{ opacity: 0, y: 8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.4, ease: EASE }} className="min-w-0">
                    <div className="overflow-hidden rounded-md border border-line-strong">
                      <Shot spec={{ page: p.page }} brand={draft.brand} />
                    </div>
                    <div className="mt-1.5 flex items-center justify-between gap-2">
                      <span className="truncate font-mono text-[11px] text-ink">{p.route}</span>
                      <span className="shrink-0 font-mono text-[10.5px] text-ink-3">{p.loadMs}ms</span>
                    </div>
                  </motion.div>
                ))}
                {scouting && current && (
                  <div className="min-w-0">
                    <div className="grid aspect-[1024/640] place-items-center rounded-md border border-dashed border-line-strong bg-paper-2/40">
                      <Loader2 className="size-4 animate-spin text-signal" />
                    </div>
                    <div className="mt-1.5 truncate font-mono text-[11px] text-signal">{current}</div>
                  </div>
                )}
              </div>
              <div className="grid grid-cols-4 divide-x divide-line rounded-lg border border-line bg-paper-2/40">
                {[
                  ["Pages", pages.length],
                  ["Links", totalLinks],
                  ["Forms", totalForms],
                  ["Controls", totalControls],
                ].map(([k, v]) => (
                  <div key={k} className="px-3 py-2.5">
                    <div className="eyebrow text-ink-3">{k}</div>
                    <div className="mt-0.5 text-[17px] font-semibold tracking-tight text-ink tabular-nums">{v}</div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {draft.journeys.length > 0 && (
        <div>
          <div className="mb-2 flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="text-[14px] font-medium text-ink">Journeys to test</div>
              <p className="mt-0.5 text-[12.5px] text-ink-3">
                {selected} of {draft.journeys.length} selected. Feena picked the flows that touch sign-up, permissions and money first.
              </p>
            </div>
            <Button variant="outline" onClick={() => setCustom(true)} className="h-8 gap-1.5 bg-card px-3 text-[12.5px]">
              <Plus className="size-3.5" /> Add journey
            </Button>
          </div>
          <JourneyList draft={draft} setDraft={setDraft} />
        </div>
      )}

      {draft.journeys.length > 0 && !connected && (
        <div className="flex flex-col gap-3 rounded-xl border border-line bg-card p-4 sm:flex-row sm:items-center">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#1b1a18] font-mono text-[12px] font-bold text-[#c4f25a]">G</span>
          <div className="min-w-0 flex-1">
            <div className="text-[13.5px] font-medium text-ink">Use Greptile review hints</div>
            <p className="mt-0.5 text-[12.5px] text-ink-3">Greptile reads your recent pull requests and tells Feena which journeys the changes put at risk.</p>
          </div>
          <Button variant="outline" onClick={() => setGreptile(true)} className="h-8 shrink-0 bg-card px-3 text-[12.5px]">
            Connect Greptile
          </Button>
        </div>
      )}

      <CustomJourneyDialog
        open={custom}
        onOpenChange={setCustom}
        onAdd={(j) => setDraft((d) => ({ ...d, journeys: [...d.journeys, j] }))}
      />
      <ConnectDialog
        open={greptile}
        onOpenChange={setGreptile}
        name="Greptile"
        account="your-org/web"
        scopes={["Read pull request reviews", "Read repository metadata"]}
        onConnect={() => {
          wsActions.connect("greptile", "your-org/web");
          setDraft((d) => ({ ...d, journeys: suggestJourneys(d.scout?.pages ?? [], true, d.journeys.filter((j) => j.source === "custom")) }));
        }}
      />
    </div>
  );
}

export function customJourney(goal: string, name: string, route: string, priority: Journey["priority"]): Journey {
  return {
    id: uid("jrn"),
    templateId: "custom",
    name,
    goal,
    route: route || "/",
    category: "core",
    priority,
    source: "custom",
    selected: true,
  };
}

const PRIORITY_CLS = {
  critical: "bg-fail/10 text-fail",
  high: "bg-warn/12 text-warn",
  normal: "bg-paper-2 text-ink-3",
};

export function JourneyList({ draft, setDraft, readOnly }: { draft: Draft; setDraft: SetDraft; readOnly?: boolean }) {
  const toggle = (id: string) => setDraft((d) => ({ ...d, journeys: d.journeys.map((j) => (j.id === id ? { ...j, selected: !j.selected } : j)) }));
  return (
    <div className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-card">
      {draft.journeys.map((j) => (
        <div key={j.id} className={cn("flex items-start gap-3 px-4 py-3.5 transition-colors", !j.selected && "bg-paper-2/30")}>
          {!readOnly && (
            <button
              type="button"
              role="checkbox"
              aria-checked={j.selected}
              onClick={() => toggle(j.id)}
              className={cn("mt-0.5 grid size-4 shrink-0 place-items-center rounded-[4px] border transition-colors", j.selected ? "border-ink bg-ink text-paper" : "border-line-strong bg-card")}
              aria-label={`Include ${j.name}`}
            >
              {j.selected && <Check className="size-3" strokeWidth={3} />}
            </button>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className={cn("text-[13.5px] font-medium", j.selected ? "text-ink" : "text-ink-3")}>{j.name}</span>
              <span className={cn("rounded px-1.5 py-px text-[10.5px] capitalize", PRIORITY_CLS[j.priority])}>{j.priority}</span>
              <span className="rounded bg-paper-2 px-1.5 py-px text-[10.5px] text-ink-3">{CATEGORY_LABEL[j.category as JourneyCategory]}</span>
              {j.source === "greptile" && <span className="rounded bg-[#1b1a18] px-1.5 py-px font-mono text-[10px] text-[#c4f25a]">Greptile</span>}
              {j.source === "custom" && <span className="rounded bg-signal-soft px-1.5 py-px text-[10.5px] text-signal">Your goal</span>}
            </div>
            <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-3">{j.goal}</p>
            {j.hint && <p className="mt-1.5 rounded-md bg-paper-2/70 px-2 py-1 text-[12px] text-ink-2">{j.hint}</p>}
          </div>
          <span className="hidden shrink-0 font-mono text-[11px] text-ink-3 sm:block">{j.route}</span>
          {!readOnly && j.source === "custom" && (
            <button
              type="button"
              onClick={() => setDraft((d) => ({ ...d, journeys: d.journeys.filter((x) => x.id !== j.id) }))}
              className="grid size-7 shrink-0 place-items-center rounded-md text-ink-3 hover:bg-paper-2 hover:text-fail"
              aria-label="Remove journey"
            >
              <Trash2 className="size-3.5" />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

export function CustomJourneyDialog({ open, onOpenChange, onAdd }: { open: boolean; onOpenChange: (v: boolean) => void; onAdd: (j: Journey) => void }) {
  const [name, setName] = useState("");
  const [goal, setGoal] = useState("");
  const [route, setRoute] = useState("/");
  const [priority, setPriority] = useState<Journey["priority"]>("high");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Add a journey</DialogTitle>
          <DialogDescription>Describe what a user is trying to do. Agents plan the steps themselves.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <Field label="Name">
            <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="Export a report as CSV" autoFocus />
          </Field>
          <Field label="Goal" hint="What should be true when the journey succeeds?">
            <TextArea value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="A member filters the issues list by assignee and downloads a CSV that contains only those issues." />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Start page">
              <TextInput mono value={route} onChange={(e) => setRoute(e.target.value)} />
            </Field>
            <Field label="Priority">
              <Select value={priority} onChange={(e) => setPriority(e.target.value as Journey["priority"])}>
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="normal">Normal</option>
              </Select>
            </Field>
          </div>
        </div>
        <DialogFooter className="mt-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} className="h-9 bg-card px-3">
            Cancel
          </Button>
          <Button
            disabled={!name.trim() || !goal.trim()}
            onClick={() => {
              onAdd(customJourney(goal.trim(), name.trim(), route.trim(), priority));
              setName("");
              setGoal("");
              setRoute("/");
              onOpenChange(false);
            }}
            className="h-9 px-3"
          >
            Add journey
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ConnectDialog({
  open,
  onOpenChange,
  name,
  account,
  scopes,
  onConnect,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  name: string;
  account: string;
  scopes: string[];
  onConnect: (account: string) => void;
}) {
  const [step, setStep] = useState<"ask" | "auth" | "done">("ask");
  const [acct, setAcct] = useState(account);
  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        onOpenChange(v);
        if (!v) setTimeout(() => setStep("ask"), 200);
      }}
    >
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle>Connect {name}</DialogTitle>
          <DialogDescription>Feena will ask {name} for the permissions below. You can disconnect at any time.</DialogDescription>
        </DialogHeader>
        {step === "done" ? (
          <div className="flex items-center gap-3 rounded-lg border border-pass/25 bg-pass/[0.06] px-3.5 py-3 text-[13px] text-ink">
            <Check className="size-4 text-pass" /> Connected to {acct}
          </div>
        ) : (
          <div className="space-y-4">
            <Field label="Account or workspace">
              <TextInput value={acct} onChange={(e) => setAcct(e.target.value)} />
            </Field>
            <ul className="space-y-2 rounded-lg border border-line bg-paper-2/40 p-3">
              {scopes.map((s) => (
                <li key={s} className="flex items-center gap-2 text-[13px] text-ink-2">
                  <Check className="size-3.5 text-pass" /> {s}
                </li>
              ))}
            </ul>
          </div>
        )}
        <DialogFooter>
          {step === "done" ? (
            <Button onClick={() => onOpenChange(false)} className="h-9 px-3">
              Done
            </Button>
          ) : (
            <>
              <Button variant="outline" onClick={() => onOpenChange(false)} className="h-9 bg-card px-3">
                Cancel
              </Button>
              <Button
                disabled={step === "auth" || !acct.trim()}
                onClick={async () => {
                  setStep("auth");
                  await wait(1200);
                  onConnect(acct.trim());
                  setStep("done");
                }}
                className="h-9 gap-1.5 px-3"
              >
                {step === "auth" && <Loader2 className="size-4 animate-spin" />}
                {step === "auth" ? `Waiting for ${name}…` : `Authorize ${name}`}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ——— D · Testing constraints ——— */

export function ConstraintsEditor({ draft, setDraft, plan }: { draft: Draft; setDraft: SetDraft; plan: PlanId }) {
  const c = draft.constraints;
  const set = (patch: Partial<Constraints>) => setDraft((d) => ({ ...d, constraints: { ...d.constraints, ...patch } }));
  const toggle = <K extends "browsers" | "viewports" | "locales">(key: K, v: Constraints[K][number]) => {
    const list = c[key] as string[];
    const next = list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
    if (next.length) set({ [key]: next } as Partial<Constraints>);
  };
  const prod = c.environment === "production";

  return (
    <div className="space-y-8">
      <Section title="Environment" body="Production runs only read-only checks on the journeys you mark safe.">
        <div className="grid gap-2 sm:grid-cols-2">
          <Choice selected={!prod} onClick={() => set({ environment: "staging" })} title="Staging" body="Agents can create, edit and submit test data." />
          <Choice selected={prod} onClick={() => set({ environment: "production", payments: "block", noDelete: true, noEmail: true })} title="Production, read-only" body="No writes, no payments, no emails. Critical journeys only." />
        </div>
      </Section>

      <Section title="Where agents can go" body="Glob patterns on the path. Blocked paths win. Press Enter to add.">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Allowed paths">
            <Chips values={c.allowPaths} onChange={(v) => set({ allowPaths: v.length ? v : ["/*"] })} placeholder="/app/*" />
          </Field>
          <Field label="Blocked paths">
            <Chips values={c.blockPaths} onChange={(v) => set({ blockPaths: v })} placeholder="/admin/*" />
          </Field>
        </div>
      </Section>

      <Section title="Guardrails" body="Hard limits. An agent stops and reports “blocked” instead of crossing one.">
        <div className="divide-y divide-line rounded-xl border border-line bg-card px-5">
          <ToggleRow title="Never delete data" body="Skip delete, archive and remove actions. Agents note them for you instead." checked={c.noDelete} onChange={(v) => set({ noDelete: v })} disabled={prod} />
          <ToggleRow title="Route all email to the Feena inbox" body="Invites and password resets go to agents+…@inbox.feena.dev. Nothing reaches real people." checked={c.noEmail} onChange={(v) => set({ noEmail: v })} disabled={prod} />
          <ToggleRow title="Protect owner accounts" body="Never change the owner's password, email, 2FA or role." checked={c.protectOwner} onChange={(v) => set({ protectOwner: v })} />
          <ToggleRow title="Clean up after the run" body="Remove workspaces, projects and invites that agents created, using your test accounts." checked={c.cleanup} onChange={(v) => set({ cleanup: v })} />
          <div className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-[13.5px] font-medium text-ink">Payments</div>
              <div className="mt-0.5 text-[12.5px] text-ink-3">Sandbox uses Stripe and Adyen test cards. “Never” stops before any payment form is submitted.</div>
            </div>
            <Segmented
              value={c.payments}
              onChange={(v) => set({ payments: v })}
              options={[
                { value: "sandbox", label: "Sandbox only" },
                { value: "block", label: "Never submit" },
              ]}
            />
          </div>
        </div>
      </Section>

      <Section title="Load and budget" body="Keep staging healthy and spend predictable.">
        <div className="grid gap-x-8 gap-y-6 rounded-xl border border-line bg-card p-5 md:grid-cols-3">
          <SliderField label="Max requests / second" value={c.maxRps} min={1} max={50} onChange={(v) => set({ maxRps: v })} hint="Across all agents" />
          <SliderField label="Stop a run after" value={c.maxMinutes} min={5} max={60} step={5} unit="min" onChange={(v) => set({ maxMinutes: v })} hint="Wall-clock time" />
          <SliderField label="Budget per run" value={c.budgetMinutes} min={10} max={plan === "team" ? 500 : 100} step={10} unit="agent-min" onChange={(v) => set({ budgetMinutes: v })} hint="Run stops when reached" />
        </div>
      </Section>

      <Section title="Browsers and devices" body="Each agent gets one combination. Mobile agents use WebKit at 390 × 844.">
        <div className="space-y-4">
          <div className="grid gap-2 sm:grid-cols-3">
            {(Object.keys(BROWSERS) as (keyof typeof BROWSERS)[]).map((b) => (
              <Choice key={b} multi selected={c.browsers.includes(b)} onClick={() => toggle("browsers", b)} title={BROWSERS[b].label} body={`${BROWSERS[b].version} · headless`} />
            ))}
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            {(Object.keys(VIEWPORTS) as (keyof typeof VIEWPORTS)[]).map((v) => (
              <Choice key={v} multi selected={c.viewports.includes(v)} onClick={() => toggle("viewports", v)} title={VIEWPORTS[v].label} body={VIEWPORTS[v].size} />
            ))}
          </div>
        </div>
      </Section>

      <Section title="Locales and network" body="Locale agents switch language, input methods and currency. Slow-network agents test loading states and retries.">
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {LOCALES.map((l) => {
              const on = c.locales.includes(l.id);
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => toggle("locales", l.id)}
                  className={cn("h-8 rounded-lg border px-2.5 text-[12.5px] transition-colors", on ? "border-ink bg-ink text-paper" : "border-line-strong bg-card text-ink-2 hover:border-ink-3")}
                >
                  {l.label} <span className={cn("ml-1 font-mono text-[10.5px]", on ? "text-paper/60" : "text-ink-3")}>{l.id}</span>
                </button>
              );
            })}
          </div>
          <div className="flex flex-col gap-3 rounded-xl border border-line bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-[13.5px] font-medium text-ink">Network profile for slow-network agents</div>
              <div className="mt-0.5 text-[12.5px] text-ink-3">Other agents use an unthrottled connection.</div>
            </div>
            <Segmented
              value={c.network}
              onChange={(v) => set({ network: v })}
              options={[
                { value: "none", label: "Off" },
                { value: "fast-3g", label: "Fast 3G" },
                { value: "slow-3g", label: "Slow 3G" },
              ]}
            />
          </div>
          <div className="flex flex-col gap-3 rounded-xl border border-line bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-[13.5px] font-medium text-ink">When scheduled runs may start</div>
              <div className="mt-0.5 text-[12.5px] text-ink-3">Manual runs always start right away.</div>
            </div>
            <Segmented
              value={c.window}
              onChange={(v) => set({ window: v })}
              options={[
                { value: "anytime", label: "Any time" },
                { value: "night", label: "22:00–06:00 UTC" },
              ]}
            />
          </div>
        </div>
      </Section>
    </div>
  );
}

function Section({ title, body, children }: { title: string; body?: string; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-3">
        <h3 className="text-[14px] font-medium text-ink">{title}</h3>
        {body && <p className="mt-0.5 text-[12.5px] text-ink-3">{body}</p>}
      </div>
      {children}
    </section>
  );
}

function SliderField({
  label,
  value,
  min,
  max,
  step = 1,
  unit,
  hint,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  hint?: string;
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <span className="text-[13px] font-medium text-ink">{label}</span>
        <span className="font-mono text-[13px] text-ink tabular-nums">
          {value}
          {unit && <span className="ml-1 text-[11px] text-ink-3">{unit}</span>}
        </span>
      </div>
      <Slider value={value} min={min} max={max} step={step} onValueChange={(v) => onChange(Array.isArray(v) ? v[0] : (v as number))} />
      {hint && <div className="mt-2 text-[12px] text-ink-3">{hint}</div>}
    </div>
  );
}
