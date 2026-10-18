"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import { ArrowLeft, ArrowRight, Loader2, Mail } from "lucide-react";
import { EASE, Logo } from "@/components/site/primitives";
import { cn } from "@/lib/utils";
import { PLANS, TRIAL_DAYS } from "@/lib/feena/catalog";
import { enterSandbox } from "@/lib/feena/seed";
import { auth, useDB, workspace, slugify, useSession } from "@/lib/feena/store";
import type { PlanId } from "@/lib/feena/types";
import { Field, Select, TextInput } from "./form";

/* ——— layout ——— */

export function AuthLayout({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-paper lg:grid-cols-[1fr_minmax(0,560px)]">
      <div className="flex min-w-0 flex-col px-5 py-6 md:px-10">
        <Link href="/" className="w-fit text-ink" aria-label="Feena home">
          <Logo />
        </Link>
        <div className="flex flex-1 items-center justify-center py-10">
          <motion.div
            initial={{ opacity: 0, y: 12, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.6, ease: EASE }}
            className="w-full max-w-[420px]"
          >
            {children}
          </motion.div>
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-1 font-mono text-[11px] text-ink-3">
          <span>© 2026 Feena, Inc.</span>
          <Link href="/#faq" className="hover:text-ink">
            Security
          </Link>
          <a href="mailto:support@feena.dev" className="hover:text-ink">
            support@feena.dev
          </a>
        </div>
      </div>
      <div className="relative hidden overflow-hidden border-l border-white/5 bg-night lg:block">{aside ?? <AuthAside />}</div>
    </div>
  );
}

function AuthAside() {
  const lines = [
    { t: "00:00.4", k: "info", m: "Scheduler reserved 24 browser slots in eu-west-1" },
    { t: "00:04.9", k: "info", m: "Ready 24/24 · Chromium, WebKit headless · no display attached" },
    { t: "00:05.6", k: "info", m: "Guardrails active: no deletes · email → Feena inbox · payments: sandbox" },
    { t: "00:21.3", k: "err", m: "agent-07 observed a failure on “Upgrade to a paid plan” (impatient)" },
    { t: "00:33.8", k: "err", m: "agent-12 observed a failure on “Invite a teammate” (missing inputs)" },
    { t: "00:41.0", k: "info", m: "Exploration finished · replaying 2 observations from clean sessions" },
    { t: "00:45.7", k: "err", m: "Reproduced 3/3 → Double-clicking “Confirm upgrade” creates two subscriptions" },
    { t: "00:47.9", k: "err", m: "Reproduced 3/3 → Invite form accepts an empty email and uses up a seat" },
    { t: "00:49.5", k: "ok", m: "Run complete · 21 passed · 2 failed · 1 blocked · 2 findings" },
  ];
  return (
    <div className="flex h-full flex-col justify-between p-10 text-[#f2efe8]">
      <div className="pointer-events-none absolute -right-40 -bottom-40 size-[520px] rounded-full bg-signal/25 blur-[120px]" />
      <div className="relative">
        <div className="eyebrow flex items-center gap-2 text-white/45">
          <span className="size-1.5 rounded-full bg-signal-glow" /> Run #1 · staging
        </div>
        <div className="mt-6 space-y-2 font-mono text-[11.5px] leading-relaxed">
          {lines.map((l, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 + i * 0.35, duration: 0.5, ease: EASE }}
              className="flex gap-3"
            >
              <span className="shrink-0 text-white/30">{l.t}</span>
              <span className={cn(l.k === "err" ? "text-fail-glow" : l.k === "ok" ? "text-pass-glow" : "text-white/60")}>{l.m}</span>
            </motion.div>
          ))}
        </div>
      </div>
      <div className="relative">
        <p className="max-w-[30ch] text-[26px] leading-[1.1] font-semibold tracking-[-0.035em] text-balance">
          Your first bugs, found in the time it takes to make coffee.
        </p>
        <p className="mt-4 max-w-[44ch] text-[14px] leading-relaxed text-white/50">
          Point Feena at a staging URL. Agents explore it in headless cloud browsers and hand you reproducible bugs with recordings, logs and a Playwright test.
        </p>
      </div>
    </div>
  );
}

function AuthError({ children }: { children: React.ReactNode }) {
  return (
    <div role="alert" className="rounded-lg border border-fail/25 bg-fail/[0.06] px-3.5 py-2.5 text-[13px] text-fail">
      {children}
    </div>
  );
}

function SubmitButton({ loading, children, disabled }: { loading?: boolean; children: React.ReactNode; disabled?: boolean }) {
  return (
    <button
      type="submit"
      disabled={loading || disabled}
      className="group inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-ink text-[14.5px] font-medium text-paper shadow-[0_1px_0_rgba(255,255,255,.12)_inset,0_10px_24px_-14px_rgba(21,19,15,.7)] transition-colors hover:bg-ink/85 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {loading ? <Loader2 className="size-4 animate-spin" /> : null}
      {children}
    </button>
  );
}

/* Redirect away from auth pages when already signed in. */
function useSignedInRedirect(to: string) {
  const session = useSession();
  const router = useRouter();
  useEffect(() => {
    if (session) router.replace(session.ws.role ? to : "/onboarding");
  }, [session, router, to]);
}

/* ——— password strength ——— */

export function strength(pw: string) {
  let s = 0;
  if (pw.length >= 12) s++;
  if (pw.length >= 16) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return Math.min(4, pw.length < 12 ? Math.min(s, 1) : s);
}

function Strength({ pw }: { pw: string }) {
  const s = strength(pw);
  const label = pw.length === 0 ? "At least 12 characters" : pw.length < 12 ? `${12 - pw.length} more character${12 - pw.length === 1 ? "" : "s"}` : ["Weak", "Weak", "Fair", "Good", "Strong"][s];
  return (
    <div className="mt-2 flex items-center gap-3">
      <div className="flex flex-1 gap-1">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className={cn(
              "h-1 flex-1 rounded-full transition-colors duration-300",
              i < s ? (s <= 1 ? "bg-fail" : s === 2 ? "bg-warn" : "bg-pass") : "bg-paper-3",
            )}
          />
        ))}
      </div>
      <span className="w-[130px] text-right text-[12px] text-ink-3">{label}</span>
    </div>
  );
}

/* ——— sign up ——— */

export function SignupForm() {
  const router = useRouter();
  const params = useSearchParams();
  useSignedInRedirect("/app");
  const initialPlan = (params.get("plan") === "developer" ? "developer" : "team") as PlanId;
  const [plan, setPlan] = useState<PlanId>(initialPlan);
  const [name, setName] = useState("");
  const [email, setEmail] = useState(params.get("email") ?? "");
  const [company, setCompany] = useState("");
  const [pw, setPw] = useState("");
  const [agree, setAgree] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [touched, setTouched] = useState(false);

  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
  const personal = /@(gmail|yahoo|hotmail|outlook|icloud|proton(mail)?)\./i.test(email);

  return (
    <div>
      <h1 className="text-[28px] leading-tight font-semibold tracking-[-0.04em] text-ink">Start your {TRIAL_DAYS}-day trial</h1>
      <p className="mt-2 text-[14.5px] text-ink-3">No card needed. Cancel any time.</p>

      <div className="mt-7 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Plan">
        {(["developer", "team"] as const).map((id) => {
          const p = PLANS[id];
          const on = plan === id;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setPlan(id)}
              className={cn(
                "relative rounded-xl border bg-card p-3.5 text-left transition-[border-color,box-shadow]",
                on ? "border-ink shadow-[0_0_0_1px_var(--ink)]" : "border-line hover:border-line-strong",
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-[13.5px] font-medium text-ink">{p.name}</span>
                {id === "team" && <span className="rounded-full bg-signal-soft px-1.5 py-px font-mono text-[9.5px] text-signal uppercase">Popular</span>}
              </div>
              <div className="mt-1.5 flex items-baseline gap-1">
                <span className="text-[20px] font-semibold tracking-tight text-ink">€{p.price}</span>
                <span className="text-[12px] text-ink-3">/ month</span>
              </div>
              <div className="mt-1 text-[12px] text-ink-3">
                {p.maxAgents} agents · {p.minutes.toLocaleString("en-US")} min
              </div>
            </button>
          );
        })}
      </div>

      <form
        className="mt-6 space-y-4"
        noValidate
        onSubmit={async (e) => {
          e.preventDefault();
          setTouched(true);
          setError(null);
          if (!name.trim() || !emailOk || pw.length < 12 || !agree) return;
          setLoading(true);
          try {
            await new Promise((r) => setTimeout(r, 700));
            await auth.signup({ name, email, password: pw, company, plan });
            router.push("/onboarding");
          } catch (err) {
            setError((err as Error).message);
            setLoading(false);
          }
        }}
      >
        {error && <AuthError>{error}</AuthError>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" htmlFor="name" error={touched && !name.trim() ? "Enter your name" : undefined}>
            <TextInput id="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Jordan Ellis" aria-invalid={touched && !name.trim()} autoFocus />
          </Field>
          <Field label="Company" htmlFor="company" hint={company ? undefined : "Optional"}>
            <TextInput id="company" autoComplete="organization" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Northwind" />
          </Field>
        </div>
        <Field
          label="Work email"
          htmlFor="email"
          error={touched && !emailOk ? "Enter a valid email address" : undefined}
          hint={personal ? "A work address makes it easier to invite your team later." : undefined}
        >
          <TextInput id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" aria-invalid={touched && !emailOk} />
        </Field>
        <Field label="Password" htmlFor="password" error={touched && pw.length < 12 ? "Use at least 12 characters" : undefined}>
          <TextInput id="password" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="12+ characters" aria-invalid={touched && pw.length < 12} />
          <Strength pw={pw} />
        </Field>
        <label className="flex cursor-pointer items-start gap-2.5 pt-1 text-[12.5px] leading-relaxed text-ink-3">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 size-4 accent-[var(--ink)]" />
          <span>
            I agree to the Terms and the Data Processing Addendum, and I’ll only point Feena at apps I own or am authorized to test.
          </span>
        </label>
        {touched && !agree && <p className="text-[12.5px] text-fail">Please accept the terms to continue.</p>}
        <SubmitButton loading={loading}>
          Create account <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
        </SubmitButton>
      </form>

      <p className="mt-6 text-center text-[13.5px] text-ink-3">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink">
          Log in
        </Link>
      </p>
    </div>
  );
}

/* ——— log in ——— */

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next");
  const dest = next && next.startsWith("/app") ? next : "/app";
  useSignedInRedirect(dest);
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sandbox, setSandbox] = useState(false);
  const reset = params.get("reset") === "1";

  return (
    <div>
      <h1 className="text-[28px] leading-tight font-semibold tracking-[-0.04em] text-ink">Log in to Feena</h1>
      <p className="mt-2 text-[14.5px] text-ink-3">Welcome back. Your agents kept working.</p>

      <form
        className="mt-8 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setError(null);
          setLoading(true);
          try {
            await new Promise((r) => setTimeout(r, 450));
            await auth.login(email, pw);
            router.push(dest);
          } catch (err) {
            setError((err as Error).message);
            setLoading(false);
          }
        }}
      >
        {reset && !error && (
          <div className="rounded-lg border border-pass/25 bg-pass/[0.06] px-3.5 py-2.5 text-[13px] text-pass">Password updated. Log in with your new password.</div>
        )}
        {error && <AuthError>{error}</AuthError>}
        <Field label="Email" htmlFor="email">
          <TextInput id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" autoFocus />
        </Field>
        <Field
          label="Password"
          htmlFor="password"
          aside={
            <Link href={`/forgot-password${email ? `?email=${encodeURIComponent(email)}` : ""}`} className="text-[12.5px] text-ink-3 hover:text-ink">
              Forgot password?
            </Link>
          }
        >
          <TextInput id="password" type="password" autoComplete="current-password" required value={pw} onChange={(e) => setPw(e.target.value)} />
        </Field>
        <SubmitButton loading={loading}>Log in</SubmitButton>
      </form>

      <div className="my-6 flex items-center gap-3 text-[12px] text-ink-3">
        <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
      </div>

      <button
        onClick={async () => {
          setSandbox(true);
          await enterSandbox();
          router.push("/app");
        }}
        disabled={sandbox}
        className="group flex w-full items-center gap-3 rounded-xl border border-line bg-card p-3.5 text-left transition-colors hover:border-line-strong disabled:opacity-70"
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-ink text-[13px] font-semibold text-paper">H</span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13.5px] font-medium text-ink">Explore the sandbox workspace</span>
          <span className="block text-[12.5px] text-ink-3">Two weeks of runs, findings and tests on a sample staging app.</span>
        </span>
        {sandbox ? <Loader2 className="size-4 animate-spin text-ink-3" /> : <ArrowRight className="size-4 text-ink-3 transition-transform group-hover:translate-x-0.5" />}
      </button>

      <p className="mt-6 text-center text-[13.5px] text-ink-3">
        New to Feena?{" "}
        <Link href="/signup" className="font-medium text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink">
          Create an account
        </Link>
      </p>
    </div>
  );
}

/* ——— forgot password ——— */

export function ForgotForm() {
  const params = useSearchParams();
  const [email, setEmail] = useState(params.get("email") ?? "");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  if (sent) {
    return (
      <div>
        <div className="grid size-11 place-items-center rounded-xl border border-line bg-card">
          <Mail className="size-5 text-ink" />
        </div>
        <h1 className="mt-5 text-[28px] leading-tight font-semibold tracking-[-0.04em] text-ink">Check your inbox</h1>
        <p className="mt-2 text-[14.5px] leading-relaxed text-ink-3">
          If an account exists for <span className="font-medium text-ink-2">{email}</span>, we’ve sent a link to reset your password. It expires in 30 minutes and works once.
        </p>
        <div className="mt-7 flex items-center gap-4">
          <button
            disabled={cooldown > 0}
            onClick={() => setCooldown(30)}
            className="inline-flex h-10 items-center rounded-lg border border-line-strong bg-card px-4 text-[13.5px] font-medium text-ink transition-colors hover:bg-paper-2 disabled:opacity-60"
          >
            {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend email"}
          </button>
          <Link href="/login" className="text-[13.5px] text-ink-3 hover:text-ink">
            Back to log in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Link href="/login" className="inline-flex items-center gap-1.5 text-[13px] text-ink-3 hover:text-ink">
        <ArrowLeft className="size-3.5" /> Back to log in
      </Link>
      <h1 className="mt-5 text-[28px] leading-tight font-semibold tracking-[-0.04em] text-ink">Reset your password</h1>
      <p className="mt-2 text-[14.5px] text-ink-3">Enter the email you signed up with. We’ll send you a reset link.</p>
      <form
        className="mt-8 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setLoading(true);
          await new Promise((r) => setTimeout(r, 650));
          setLoading(false);
          setSent(true);
          setCooldown(30);
        }}
      >
        <Field label="Email" htmlFor="email">
          <TextInput id="email" type="email" required autoFocus value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" />
        </Field>
        <SubmitButton loading={loading}>Send reset link</SubmitButton>
      </form>
    </div>
  );
}

/* ——— onboarding: tell us about your team ——— */

const ROLES = ["Engineering lead", "Software engineer", "QA engineer", "Product manager", "Founder", "Other"];
const SIZES = ["Just me", "2-10", "11-50", "51-200", "200+"];
const SHIP = ["Several times a day", "Daily", "Weekly", "Less often"];

export function Onboarding() {
  const router = useRouter();
  const db = useDB();
  const session = useSession();
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [size, setSize] = useState("");
  const [ship, setShip] = useState("");
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (db === null) return;
    if (!session) router.replace("/login");
    else if (session.ws.role && !saving) router.replace("/app");
  }, [db, session, router, saving]);

  const wsName = useMemo(() => name || session?.ws.name || "", [name, session]);
  if (!session) return null;

  return (
    <div>
      <div className="eyebrow flex items-center gap-2 text-ink-3">
        <span className="size-1.5 rounded-full bg-signal" /> Step 1 of 2 · Workspace
      </div>
      <h1 className="mt-4 text-[28px] leading-tight font-semibold tracking-[-0.04em] text-ink">Welcome, {session.user.name.split(" ")[0]}</h1>
      <p className="mt-2 text-[14.5px] text-ink-3">A few details so Feena can suggest the right journeys and agent mix.</p>
      <form
        className="mt-8 space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          setTouched(true);
          if (!wsName.trim() || !role || !size) return;
          setSaving(true);
          workspace.update({ name: wsName.trim(), slug: slugify(wsName), role, teamSize: size });
          router.push("/app/projects/new");
        }}
      >
        <Field label="Workspace name" htmlFor="ws" hint={`feena.dev/${slugify(wsName || "workspace")}`}>
          <TextInput id="ws" value={wsName} onChange={(e) => setName(e.target.value)} autoFocus />
        </Field>
        <Field label="Your role" htmlFor="role" error={touched && !role ? "Choose your role" : undefined}>
          <Select id="role" value={role} onChange={(e) => setRole(e.target.value)} aria-invalid={touched && !role}>
            <option value="" disabled>
              Select…
            </option>
            {ROLES.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </Select>
        </Field>
        <Field label="Team size" error={touched && !size ? "Choose a team size" : undefined}>
          <div className="flex flex-wrap gap-1.5">
            {SIZES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSize(s)}
                className={cn(
                  "h-9 rounded-lg border px-3 text-[13px] transition-colors",
                  size === s ? "border-ink bg-ink text-paper" : "border-line-strong bg-card text-ink-2 hover:border-ink-3",
                )}
              >
                {s}
              </button>
            ))}
          </div>
        </Field>
        <Field label="How often do you ship to production?" hint="Optional">
          <div className="flex flex-wrap gap-1.5">
            {SHIP.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setShip(s)}
                className={cn(
                  "h-9 rounded-lg border px-3 text-[13px] transition-colors",
                  ship === s ? "border-ink bg-ink text-paper" : "border-line-strong bg-card text-ink-2 hover:border-ink-3",
                )}
              >
                {s}
              </button>
            ))}
          </div>
        </Field>
        <SubmitButton loading={saving}>
          Continue to your first app <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
        </SubmitButton>
      </form>
    </div>
  );
}

export function OnboardingAside() {
  const steps = [
    ["Staging URL", "A public URL you own. Feena verifies it before any agent visits."],
    ["Access", "Test accounts, basic auth or bypass headers for protected pages."],
    ["What to test", "Feena scouts your app and suggests journeys. Add your own in plain English."],
    ["Limits", "Paths, guardrails, rate limits and budget. Agents never leave them."],
    ["Review and launch", "You approve the journeys, agent count and limits. Then watch it run."],
  ];
  return (
    <div className="flex h-full flex-col justify-center p-12 text-[#f2efe8]">
      <div className="pointer-events-none absolute -top-40 -left-40 size-[480px] rounded-full bg-signal/20 blur-[120px]" />
      <div className="relative">
        <div className="eyebrow text-white/45">What happens next</div>
        <ol className="mt-8 space-y-6">
          {steps.map(([t, b], i) => (
            <li key={t} className="flex gap-4">
              <span className="grid size-7 shrink-0 place-items-center rounded-full border border-white/15 font-mono text-[11px] text-white/60">
                {i + 1}
              </span>
              <div>
                <div className="text-[15px] font-medium tracking-tight">{t}</div>
                <div className="mt-0.5 text-[13.5px] leading-relaxed text-white/50">{b}</div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
