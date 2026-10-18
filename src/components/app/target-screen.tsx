"use client";

/* The customer's app as a headless browser sees it. Every screenshot and
   recording in the product renders through here, at a fixed 1024×640 design
   size (390×780 on mobile), so cursor and highlight coordinates stay exact. */

import {
  BarChart3,
  Bell,
  Check,
  CreditCard,
  FolderKanban,
  House,
  Inbox,
  Loader2,
  Search,
  Settings,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { ScreenSpec, TargetPage } from "@/lib/feena/types";
import { Avatar, PEOPLE } from "@/components/site/helix";

export type Brand = { name: string; color: string };

const T = {
  "de-DE": { billing: "Abrechnung", members: "Mitglieder", next: "Nächste Rechnung", seat: "pro Platz / Monat", upgrade: "Upgraden", current: "Aktuell", search: "Suchen", home: "Startseite", settings: "Einstellungen", projects: "Projekte" },
  "ja-JP": { billing: "請求", members: "メンバー", next: "次回の請求", seat: "1席 / 月", upgrade: "アップグレード", current: "現在", search: "検索", home: "ホーム", settings: "設定", projects: "プロジェクト" },
} as const;

function t(locale: string | undefined, key: keyof (typeof T)["de-DE"], fallback: string) {
  const dict = locale ? (T as Record<string, Record<string, string>>)[locale] : undefined;
  return dict?.[key] ?? fallback;
}

export function BrandMark({ brand, className }: { brand: Brand; className?: string }) {
  return (
    <span
      className={cn("grid size-5 shrink-0 place-items-center rounded-[5px] text-[11px] font-bold text-white", className)}
      style={{ background: brand.color }}
    >
      {brand.name.charAt(0)}
    </span>
  );
}

export function TargetScreen({ spec, brand, className }: { spec: ScreenSpec; brand: Brand; className?: string }) {
  if (spec.mobile) return <MobileScreen spec={spec} brand={brand} className={className} />;
  return (
    <div className={cn("relative h-[640px] w-[1024px] overflow-hidden bg-white font-sans text-[#18181b]", className)}>
      <Page spec={spec} brand={brand} />
      {spec.modal && <Modal spec={spec} />}
      {spec.toast && <Toast toast={spec.toast} />}
      <Overlay spec={spec} />
    </div>
  );
}

/* Feena's annotations drawn on top of a screenshot: failing element and cursor. */
function Overlay({ spec }: { spec: ScreenSpec }) {
  return (
    <>
      {spec.highlight && (
        <div
          className="pointer-events-none absolute rounded-md border-2 border-[#e5484d] bg-[#e5484d]/[0.06] shadow-[0_0_0_4px_rgba(229,72,77,.15)]"
          style={{ left: `${spec.highlight.x}%`, top: `${spec.highlight.y}%`, width: `${spec.highlight.w}%`, height: `${spec.highlight.h}%` }}
        />
      )}
      {spec.cursor && (
        <div className="pointer-events-none absolute z-30" style={{ left: `${spec.cursor.x}%`, top: `${spec.cursor.y}%` }}>
          {spec.click && <span className="absolute -top-3 -left-3 size-6 animate-ping rounded-full bg-[#2a45ff]/40" />}
          <svg width="22" height="22" viewBox="0 0 18 18" className="relative drop-shadow-[0_2px_3px_rgba(0,0,0,.3)]">
            <path d="M2 1.5 15.5 9.2l-5.9 1.4-2.6 5.6L2 1.5Z" fill="#2a45ff" stroke="white" strokeWidth="1.3" strokeLinejoin="round" />
          </svg>
        </div>
      )}
    </>
  );
}

function Toast({ toast }: { toast: NonNullable<ScreenSpec["toast"]> }) {
  return (
    <div className="absolute bottom-[42px] left-1/2 z-20 flex h-10 w-[340px] -translate-x-1/2 items-center gap-2 rounded-lg bg-[#18181b] px-3.5 text-[12.5px] text-white shadow-xl">
      {toast.kind === "success" ? <Check className="size-3.5 text-[#4ade80]" /> : <X className="size-3.5 text-[#f87171]" />}
      {toast.text}
    </div>
  );
}

/* ——— app chrome ——— */

const NAV: [string, typeof House, TargetPage | null, keyof (typeof T)["de-DE"] | null][] = [
  ["Home", House, "dashboard", "home"],
  ["Inbox", Inbox, null, null],
  ["Projects", FolderKanban, "projects", "projects"],
  ["Search", Search, "search", "search"],
  ["Members", Users, "members", "members"],
  ["Billing", CreditCard, "billing", "billing"],
  ["Settings", Settings, "settings", "settings"],
];

function Chrome({ brand, active, crumb, locale, children }: { brand: Brand; active: TargetPage; crumb: string[]; locale?: string; children: React.ReactNode }) {
  return (
    <div className="flex h-full">
      <aside className="flex w-[184px] shrink-0 flex-col border-r border-black/[0.07] bg-[#fafaf9] px-2.5 pt-3">
        <div className="flex h-8 items-center gap-2 px-1.5">
          <BrandMark brand={brand} />
          <span className="text-[13px] font-semibold">Acme</span>
          <span className="ml-auto rounded bg-black/[0.05] px-1 text-[9px] text-[#71717a]">Team</span>
        </div>
        <div className="mt-2 flex h-7 items-center gap-2 rounded-md border border-black/[0.07] bg-white px-2 text-[11px] text-[#a1a1aa]">
          <Search className="size-3" /> {t(locale, "search", "Search")}
          <span className="ml-auto font-mono text-[9px]">⌘K</span>
        </div>
        <nav className="mt-3 space-y-0.5">
          {NAV.map(([label, Icon, page, key]) => (
            <div
              key={label}
              className={cn("flex h-7 items-center gap-2 rounded-md px-2 text-[12px]", page === active ? "bg-black/[0.06] font-medium" : "text-[#52525b]")}
            >
              <Icon className="size-3.5" strokeWidth={1.8} />
              {key ? t(locale, key, label) : label}
              {label === "Inbox" && <span className="ml-auto text-[10px] text-[#a1a1aa]">4</span>}
            </div>
          ))}
        </nav>
        <div className="mt-5 px-2 text-[10px] font-medium text-[#a1a1aa]">Teams</div>
        {["Platform", "Growth", "Mobile"].map((tm, i) => (
          <div key={tm} className="mt-1 flex h-6 items-center gap-2 px-2 text-[12px] text-[#52525b]">
            <span className="size-2 rounded-sm" style={{ background: ["#6e8efb", "#3fb68b", "#e5a23b"][i] }} />
            {tm}
          </div>
        ))}
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-11 shrink-0 items-center gap-1.5 border-b border-black/[0.07] px-6 text-[12px]">
          {crumb.map((c, i) => (
            <span key={c} className="flex items-center gap-1.5">
              {i > 0 && <span className="text-[#d4d4d8]">/</span>}
              <span className={i === crumb.length - 1 ? "font-medium" : "text-[#71717a]"}>{c}</span>
            </span>
          ))}
          <div className="ml-auto flex items-center gap-3">
            <Bell className="size-3.5 text-[#71717a]" />
            <div className="flex -space-x-1.5">
              {PEOPLE.slice(0, 3).map((p) => (
                <Avatar key={p.n} name={p.n} color={p.c} className="size-5 text-[7px] ring-2 ring-white" />
              ))}
            </div>
          </div>
        </div>
        <div className="relative flex-1 overflow-hidden px-6 pt-6">{children}</div>
      </div>
    </div>
  );
}

function H({ title, sub, action, subClass }: { title: string; sub?: string; action?: string; subClass?: string }) {
  return (
    <div className="flex h-[52px] items-start justify-between">
      <div>
        <div className="text-[20px] leading-7 font-semibold tracking-[-0.02em]">{title}</div>
        {sub && <div className={cn("text-[12.5px] text-[#71717a]", subClass)}>{sub}</div>}
      </div>
      {action && <span className="mt-1 rounded-md bg-[#18181b] px-3 py-1.5 text-[11.5px] font-medium text-white">{action}</span>}
    </div>
  );
}

/* ——— pages ——— */

function Page({ spec, brand }: { spec: ScreenSpec; brand: Brand }) {
  const L = spec.locale;
  switch (spec.page) {
    case "landing":
      return <Landing brand={brand} />;
    case "login":
      return <Login spec={spec} brand={brand} />;
    case "signup":
      return <Signup spec={spec} brand={brand} />;
    case "onboarding":
      return <Onboarding spec={spec} />;
    case "dashboard":
      return (
        <Chrome brand={brand} active="dashboard" crumb={["Acme", t(L, "home", "Home")]} locale={L}>
          <Dashboard />
        </Chrome>
      );
    case "projects":
      return (
        <Chrome brand={brand} active="projects" crumb={["Acme", t(L, "projects", "Projects")]} locale={L}>
          <Projects spec={spec} />
        </Chrome>
      );
    case "issue":
      return (
        <Chrome brand={brand} active="projects" crumb={["Platform", "HLX-482"]} locale={L}>
          <Issue spec={spec} />
        </Chrome>
      );
    case "members":
      return (
        <Chrome brand={brand} active="members" crumb={["Settings", t(L, "members", "Members")]} locale={L}>
          <Members spec={spec} />
        </Chrome>
      );
    case "billing":
    case "checkout":
      return (
        <Chrome brand={brand} active="billing" crumb={["Settings", t(L, "billing", "Billing")]} locale={L}>
          <Billing spec={spec} />
        </Chrome>
      );
    case "settings":
      return (
        <Chrome brand={brand} active="settings" crumb={["Settings", "Workspace"]} locale={L}>
          <WorkspaceSettings spec={spec} />
        </Chrome>
      );
    case "search":
      return (
        <Chrome brand={brand} active="search" crumb={["Acme", t(L, "search", "Search")]} locale={L}>
          <SearchPage spec={spec} />
        </Chrome>
      );
  }
}

function Landing({ brand }: { brand: Brand }) {
  return (
    <div className="h-full bg-[#fafaf9]">
      <div className="flex h-14 items-center gap-6 px-10 text-[12.5px] text-[#52525b]">
        <span className="flex items-center gap-2 text-[14px] font-semibold text-[#18181b]">
          <BrandMark brand={brand} /> {brand.name}
        </span>
        <span>Product</span>
        <span>Pricing</span>
        <span>Customers</span>
        <span>Docs</span>
        <span className="ml-auto">Log in</span>
        <span className="rounded-md bg-[#18181b] px-3 py-1.5 font-medium text-white">Get started</span>
      </div>
      <div className="px-10 pt-14 text-center">
        <div className="mx-auto max-w-[620px] text-[40px] leading-[1.05] font-semibold tracking-[-0.03em]">
          Plan, track and ship work with your whole team.
        </div>
        <div className="mx-auto mt-4 max-w-[440px] text-[14px] text-[#71717a]">Issues, projects and roadmaps in one fast workspace.</div>
        <div className="mt-6 flex justify-center gap-2 text-[12.5px]">
          <span className="rounded-md bg-[#18181b] px-4 py-2 font-medium text-white">Start for free</span>
          <span className="rounded-md border border-black/10 bg-white px-4 py-2">Book a demo</span>
        </div>
      </div>
      <div className="mx-auto mt-10 h-[260px] w-[760px] overflow-hidden rounded-t-xl border border-b-0 border-black/[0.08] bg-white shadow-[0_-20px_60px_-30px_rgba(0,0,0,.2)]">
        <div className="origin-top-left scale-[0.74]" style={{ width: 1024 }}>
          <Chrome brand={brand} active="dashboard" crumb={["Acme", "Home"]}>
            <Dashboard />
          </Chrome>
        </div>
      </div>
    </div>
  );
}

function Field({ label, value, placeholder, error, className }: { label?: string; value?: string; placeholder: string; error?: boolean; className?: string }) {
  return (
    <div
      className={cn(
        "flex h-9 items-center rounded-md border px-3 text-[12px]",
        error ? "border-[#e5484d] ring-2 ring-[#e5484d]/15" : value ? "border-black/[0.18]" : "border-black/[0.1]",
        className,
      )}
      aria-label={label}
    >
      {value ? <span className="truncate">{value}</span> : <span className="text-[#a1a1aa]">{placeholder}</span>}
    </div>
  );
}

function Btn({ children, loading, className }: { children: React.ReactNode; loading?: boolean; className?: string }) {
  return (
    <div className={cn("flex h-9 items-center justify-center gap-2 rounded-md bg-[#18181b] text-[12px] font-medium text-white", loading && "opacity-80", className)}>
      {loading && <Loader2 className="size-3.5 animate-spin" />}
      {children}
    </div>
  );
}

function Login({ spec, brand }: { spec: ScreenSpec; brand: Brand }) {
  const f = spec.fields ?? {};
  const reset = f.reset === "1";
  return (
    <div className="relative h-full bg-[#fafaf9]">
      <div className="absolute left-1/2 w-[340px] -translate-x-1/2 rounded-xl border border-black/[0.07] bg-white px-7 pt-7 pb-6 shadow-sm" style={{ top: 120 }}>
        <BrandMark brand={brand} className="size-7 text-[14px]" />
        <div className="mt-3 h-6 text-[18px] leading-6 font-semibold tracking-tight">{reset ? "Set a new password" : `Log in to ${brand.name}`}</div>
        <div className="h-[30px] pt-0.5 text-[12px] text-[#71717a]">{reset ? "Choose a password you haven't used before." : "Welcome back."}</div>
        <div className="space-y-5">
          <Field label="Email" value={reset ? "••••••••••••••" : f.email} placeholder={reset ? "New password" : "you@company.com"} />
          <Field label="Password" value={reset ? "••••••••••••••" : f.password} placeholder={reset ? "Confirm password" : "Password"} error={!!spec.error} />
        </div>
        {spec.error && <div className="mt-1 text-[11px] text-[#e5484d]">{spec.error}</div>}
        <Btn loading={spec.loading} className="mt-5">{reset ? "Set password" : "Sign in"}</Btn>
        <div className="mt-4 text-center text-[11.5px] text-[#71717a] underline underline-offset-2">Forgot password?</div>
      </div>
    </div>
  );
}

function Signup({ spec, brand }: { spec: ScreenSpec; brand: Brand }) {
  const f = spec.fields ?? {};
  return (
    <div className="relative h-full bg-[#fafaf9]">
      <div className="absolute left-1/2 w-[340px] -translate-x-1/2 rounded-xl border border-black/[0.07] bg-white px-7 pt-7 pb-6 shadow-sm" style={{ top: 110 }}>
        <BrandMark brand={brand} className="size-7 text-[14px]" />
        <div className="mt-3 h-6 text-[18px] leading-6 font-semibold tracking-tight">Create your workspace</div>
        <div className="h-[28px] pt-0.5 text-[12px] text-[#71717a]">Free for teams up to 5.</div>
        <div className="space-y-3">
          <Field label="Work email" value={f.email} placeholder="Work email" />
          <Field label="Password" value={f.password} placeholder="Password (12+ characters)" error={!!spec.error} />
          <Field label="Workspace name" value={f.workspace} placeholder="Workspace name" />
        </div>
        {spec.error && <div className="mt-1 text-[11px] text-[#e5484d]">{spec.error}</div>}
        <Btn loading={spec.loading} className="mt-5">Continue</Btn>
      </div>
    </div>
  );
}

const USES = ["Product roadmap", "Bug tracking", "Sprint planning", "Customer requests"];

function Onboarding({ spec }: { spec: ScreenSpec }) {
  const f = spec.fields ?? {};
  const choice = f.choice ? Number(f.choice) : -1;
  const step = f.step ? Number(f.step) : 2;
  return (
    <div className="relative h-full bg-[#fafaf9]">
      <div className="absolute left-1/2 w-[520px] -translate-x-1/2" style={{ top: 140 }}>
        <div className="flex gap-1.5">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={cn("h-1 flex-1 rounded-full", i < step ? "bg-[#18181b]" : "bg-black/[0.08]")} />
          ))}
        </div>
        <div className="mt-6 h-[60px] text-[20px] font-semibold tracking-tight">
          {step >= 4 ? "Invite your team" : "What will your team use Acme for?"}
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          {USES.map((o, i) => (
            <div key={o} className={cn("flex h-[52px] items-center rounded-lg border bg-white px-3.5 text-[12.5px]", i === choice ? "border-[#18181b] ring-1 ring-[#18181b]" : "border-black/[0.08]")}>
              {o}
            </div>
          ))}
        </div>
        <div className="mt-[96px] flex items-center justify-end gap-3">
          <span className="w-[80px] text-center text-[12px] text-[#71717a]">Skip</span>
          <Btn className="w-[100px]">Continue</Btn>
        </div>
      </div>
    </div>
  );
}

function Dashboard() {
  const bars = [38, 52, 44, 61, 58, 72, 66, 80, 74, 88, 82, 94];
  return (
    <>
      <H title="Good morning, Maya" sub="Here's what moved across your teams this week." />
      <div className="grid grid-cols-4 gap-3">
        {[
          ["Active projects", "24", "+3"],
          ["Open issues", "132", "−18"],
          ["Cycle velocity", "38 pts", "+12%"],
          ["On-time delivery", "92%", "+4%"],
        ].map(([l, v, d]) => (
          <div key={l} className="rounded-lg border border-black/[0.07] p-3.5">
            <div className="text-[11px] text-[#71717a]">{l}</div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="text-[20px] font-semibold tracking-tight">{v}</span>
              <span className="text-[10.5px] text-[#16a34a]">{d}</span>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-[1.6fr_1fr] gap-3">
        <div className="rounded-lg border border-black/[0.07] p-4">
          <div className="flex items-center justify-between text-[12px] font-medium">
            Issues closed <span className="text-[11px] font-normal text-[#a1a1aa]">Last 12 weeks</span>
          </div>
          <div className="mt-4 flex h-[150px] items-end gap-2">
            {bars.map((b, i) => (
              <div key={i} className="flex-1 rounded-t-[3px] bg-[#18181b]" style={{ height: `${b}%`, opacity: 0.25 + (i / bars.length) * 0.75 }} />
            ))}
          </div>
        </div>
        <div className="rounded-lg border border-black/[0.07] p-4">
          <div className="text-[12px] font-medium">Activity</div>
          <div className="mt-3 space-y-3">
            {PEOPLE.slice(0, 4).map((p, i) => (
              <div key={p.n} className="flex items-center gap-2 text-[11.5px]">
                <Avatar name={p.n} color={p.c} className="size-5" />
                <span className="truncate text-[#52525b]">
                  <span className="font-medium text-[#18181b]">{p.n.split(" ")[0]}</span>{" "}
                  {["closed HLX-479", "commented on Q4 roadmap", "moved 3 issues", "shipped v2.14"][i]}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

const PROJECTS = [
  ["Calendar sync v2", "On track", 72, "#16a34a"],
  ["Billing migration", "At risk", 41, "#d97706"],
  ["Mobile onboarding", "On track", 88, "#16a34a"],
  ["SSO for Enterprise", "Off track", 23, "#dc2626"],
  ["Search relevance", "On track", 64, "#16a34a"],
  ["Q4 pricing page", "Planned", 8, "#71717a"],
] as const;

function Row({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("flex h-11 items-center gap-4 border-b border-black/[0.05] px-4 text-[12px] last:border-0", className)}>{children}</div>;
}

function Projects({ spec }: { spec: ScreenSpec }) {
  const extra = spec.bug === "new-project-row" ? (spec.fields?.name ?? "Feena smoke") : null;
  const rows = extra ? [[extra, "Planned", 0, "#71717a"] as const, ...PROJECTS.slice(0, 5)] : PROJECTS;
  return (
    <>
      <H title="Projects" sub="6 active · 2 need attention" action="New project" />
      <div className="mt-[10px] overflow-hidden rounded-lg border border-black/[0.07]">
        <div className="flex h-8 items-center gap-4 border-b border-black/[0.07] bg-[#fafaf9] px-4 text-[10.5px] font-medium text-[#71717a]">
          <span className="w-[180px]">Name</span>
          <span className="w-[90px]">Status</span>
          <span>Lead</span>
        </div>
        {rows.map(([n, s, p, c], i) => (
          <Row key={n} className={cn(extra && i === 0 && "bg-[#2a45ff]/[0.04]")}>
            <span className="w-[180px] truncate font-medium">{n}</span>
            <span className="flex w-[90px] items-center gap-1.5 text-[11px]" style={{ color: c }}>
              <span className="size-1.5 rounded-full" style={{ background: c }} /> {s}
            </span>
            <Avatar name={PEOPLE[i % 6].n} color={PEOPLE[i % 6].c} className="size-5" />
            <div className="h-1.5 flex-1 rounded-full bg-black/[0.06]">
              <div className="h-full rounded-full bg-[#18181b]" style={{ width: `${p}%` }} />
            </div>
            <span className="w-10 text-right font-mono text-[11px] text-[#71717a]">{p}%</span>
            <span className="w-14 text-right text-[11px] text-[#71717a]">Nov {12 + i * 3}</span>
          </Row>
        ))}
      </div>
    </>
  );
}

function Issue({ spec }: { spec: ScreenSpec }) {
  const posted = spec.bug === "comment-posted" ? 1 : spec.bug === "dup-comment" ? 2 : 0;
  const draft = spec.fields?.comment;
  return (
    <div className="grid h-full grid-cols-[1fr_200px] gap-6">
      <div className="relative">
        <div className="font-mono text-[11px] text-[#a1a1aa]">HLX-482</div>
        <div className="mt-1 text-[20px] font-semibold tracking-[-0.02em]">Calendar sync fails above 500 events</div>
        <div className="mt-3 space-y-2 text-[12.5px] leading-relaxed text-[#52525b]">
          <p>When a connected Google calendar has more than 500 events in the sync window, the job times out and silently drops the remaining events.</p>
          <p>Expected: paginate the events API and resume from the last cursor.</p>
        </div>
        <div className="mt-5 space-y-0 border-t border-black/[0.06] pt-3">
          {PEOPLE.slice(1, 4).map((p, i) => (
            <div key={p.n} className="flex h-[38px] gap-2.5 text-[12px]">
              <Avatar name={p.n} color={p.c} className="size-5" />
              <div className="text-[#52525b]">
                <span className="font-medium text-[#18181b]">{p.n.split(" ")[0]}</span>{" "}
                {["Reproduced on staging with a 2k-event calendar.", "Pagination PR is up: #2291.", "Let's add a regression test before we merge."][i]}
              </div>
            </div>
          ))}
          {Array.from({ length: posted }).map((_, i) => (
            <div key={i} className="flex h-[50px] gap-2.5 rounded-md bg-[#2a45ff]/[0.04] px-1 pt-1.5 text-[12px]">
              <Avatar name="Feena QA" color="#cdd5ff" className="size-5" />
              <div className="text-[#52525b]">
                <span className="font-medium text-[#18181b]">Feena QA</span> <span className="text-[10.5px] text-[#a1a1aa]">just now</span>
                <div>Verified on staging.</div>
              </div>
            </div>
          ))}
        </div>
        <div className="absolute inset-x-0 top-[452px] rounded-lg border border-black/[0.1] bg-white">
          <div className={cn("h-[52px] px-3 pt-2.5 text-[12px]", draft ? "text-[#18181b]" : "text-[#a1a1aa]")}>{draft ?? "Leave a comment…"}</div>
          <div className="flex justify-end px-2 pb-2">
            <Btn loading={spec.loading} className="h-7 w-[84px] text-[11.5px]">Comment</Btn>
          </div>
        </div>
      </div>
      <div className="h-fit space-y-3 rounded-lg border border-black/[0.07] p-3.5 text-[11.5px]">
        {[["Status", "In review"], ["Priority", "Urgent"], ["Assignee", "Daniel Reyes"], ["Project", "Calendar sync v2"], ["Cycle", "Cycle 31"]].map(([k, v]) => (
          <div key={k} className="flex justify-between">
            <span className="text-[#a1a1aa]">{k}</span>
            <span className="font-medium">{v}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Members({ spec }: { spec: ScreenSpec }) {
  const email = spec.fields?.email?.replace("{agent}", "") ?? "sam@inbox.feena.dev";
  const extra =
    spec.bug === "invited-row"
      ? [{ n: email, e: email, r: "Invited", c: "#e4e4e7" }]
      : spec.bug === "invite-blank"
        ? [{ n: "", e: "", r: "Member", c: "#e4e4e7" }]
        : spec.bug === "invite-dup"
          ? [
              { n: "sam", e: "sam@inbox.feena.dev", r: "Invited", c: "#e4e4e7" },
              { n: "sam", e: "sam@inbox.feena.dev", r: "Invited", c: "#e4e4e7" },
            ]
          : [];
  const used = 12 + extra.length;
  return (
    <>
      <H title={t(spec.locale, "members", "Members")} sub={`${used} of 15 seats used · Team plan`} action="Invite" />
      <div className="mt-[10px] overflow-hidden rounded-lg border border-black/[0.07]">
        <div className="grid h-8 grid-cols-[1.6fr_1.4fr_0.7fr] items-center border-b border-black/[0.07] bg-[#fafaf9] px-4 text-[10.5px] font-medium text-[#71717a]">
          <span>Name</span>
          <span>Email</span>
          <span>Role</span>
        </div>
        {[...PEOPLE, ...extra].map((p, i) => (
          <div key={i} className="grid h-11 grid-cols-[1.6fr_1.4fr_0.7fr] items-center border-b border-black/[0.05] px-4 text-[12px] last:border-0">
            <span className="flex items-center gap-2 font-medium">
              {p.n ? <Avatar name={p.n} color={p.c} className="size-5" /> : <span className="size-5 rounded-full border border-dashed border-black/20" />}
              {p.n || <span className="text-[#a1a1aa]">—</span>}
            </span>
            <span className="truncate text-[#71717a]">{p.e || <span className="text-[#a1a1aa]">(no email)</span>}</span>
            <span className={p.r === "Invited" ? "text-[#a1a1aa]" : "text-[#52525b]"}>{p.r}</span>
          </div>
        ))}
      </div>
    </>
  );
}

function money(locale: string | undefined, usd: number, bug: boolean) {
  if (locale === "de-DE" && !bug) return `${usd.toLocaleString("de-DE", { minimumFractionDigits: usd % 1 ? 2 : 0 })} €`;
  if (locale === "ja-JP" && !bug) return `¥${Math.round(usd * 150).toLocaleString("ja-JP")}`;
  return `$${usd.toFixed(usd % 1 ? 2 : 0)}`;
}

function Billing({ spec }: { spec: ScreenSpec }) {
  const L = spec.locale;
  const bugCurrency = spec.bug === "currency";
  const plan = spec.fields?.plan ?? "team";
  const nextAmount = spec.bug === "seats-stuck" ? 288 : plan === "starter" ? 0 : plan === "business" ? 480 : 360;
  const plans = [
    { id: "starter", n: "Starter", p: 0, d: "Up to 5 members" },
    { id: "team", n: "Team", p: 24, d: t(L, "seat", "per seat / month") },
    { id: "business", n: "Business", p: 40, d: "SSO, audit log, SLA" },
  ];
  return (
    <>
      <H
        title={t(L, "billing", "Billing")}
        sub={`${t(L, "next", "Next invoice")} ${money(L, nextAmount, bugCurrency).replace(/\.00$/, ".00")} on Nov 1`}
      />
      <div className="mt-[18px] grid grid-cols-3 gap-3">
        {plans.map((p) => {
          const cur = p.id === plan;
          return (
            <div key={p.id} className={cn("h-[110px] rounded-lg border p-4", cur ? "border-[#18181b] ring-1 ring-[#18181b]" : "border-black/[0.07]")}>
              <div className="flex items-center justify-between text-[12px] font-medium">
                {p.n}
                {cur && <span className="rounded bg-[#18181b] px-1.5 py-px text-[9.5px] text-white">{t(L, "current", "Current")}</span>}
              </div>
              <div className="mt-1.5 text-[22px] leading-7 font-semibold tracking-tight">{money(L, p.p, bugCurrency)}</div>
              <div className="flex items-center justify-between text-[11px] text-[#71717a]">
                {p.d}
                {!cur && <span className="rounded-md border border-black/10 px-2 py-0.5 text-[11px] text-[#18181b]">{p.p > 24 ? t(L, "upgrade", "Upgrade") : "Downgrade"}</span>}
              </div>
            </div>
          );
        })}
      </div>
      {spec.bug === "double-sub" ? (
        <div className="mt-4 overflow-hidden rounded-lg border border-black/[0.07]">
          <div className="flex h-9 items-center border-b border-black/[0.07] bg-[#fafaf9] px-4 text-[11px] font-medium text-[#71717a]">Active subscriptions</div>
          {["sub_1Q8xT2LkdIwHu7ix", "sub_1Q8xT2MkdIwHu7iy"].map((id) => (
            <Row key={id} className="h-[44px]">
              <span className="w-[160px] font-medium">Business · monthly</span>
              <span className="font-mono text-[11px] text-[#71717a]">{id}</span>
              <span className="ml-auto font-mono">$192.00</span>
              <span className="rounded-full bg-[#16a34a]/10 px-2 py-px text-[10px] text-[#16a34a]">Active</span>
            </Row>
          ))}
          <Row className="h-9 bg-[#fafaf9] text-[11px] text-[#71717a]">Charged today: $384.00</Row>
        </div>
      ) : (
        <div className="mt-4 overflow-hidden rounded-lg border border-black/[0.07]">
          {["Oct 1, 2026", "Sep 1, 2026", "Aug 1, 2026", "Jul 1, 2026"].map((d, i) => (
            <Row key={d} className="justify-between">
              <span>{d}</span>
              <span className="text-[#71717a]">{12 - (i > 1 ? 1 : 0)} seats × {money(L, 24, bugCurrency)}</span>
              <span className="font-mono">{money(L, 24 * (12 - (i > 1 ? 1 : 0)), bugCurrency)}</span>
              <span className="rounded-full bg-[#16a34a]/10 px-2 py-px text-[10px] text-[#16a34a]">Paid</span>
            </Row>
          ))}
        </div>
      )}
    </>
  );
}

function WorkspaceSettings({ spec }: { spec: ScreenSpec }) {
  const tz = spec.highlight ? "America/Los_Angeles" : spec.fields?.tz ?? "America/Los_Angeles";
  const rows: [string, string][] = [
    ["Workspace name", "Acme"],
    ["URL", "acme"],
    ["Timezone", tz],
    ["Default language", "English (US)"],
  ];
  return (
    <>
      <H title="Workspace" sub="Manage how Acme appears to your team." />
      <div className="max-w-[460px]">
        {rows.map(([l, v]) => (
          <div key={l} className="h-[66px]">
            <div className="mb-1.5 text-[11.5px] font-medium">{l}</div>
            <div className="flex h-8 items-center justify-between rounded-md border border-black/[0.1] px-3 text-[12px] text-[#52525b]">
              {v}
              {l === "Timezone" && <span className="text-[#a1a1aa]">▾</span>}
            </div>
          </div>
        ))}
        <Btn loading={spec.loading} className="mt-1 h-8 w-[110px] text-[11.5px]">Save changes</Btn>
      </div>
    </>
  );
}

const RESULTS = [
  ["HLX-482", "Calendar sync fails above 500 events", "Open"],
  ["HLX-451", "Calendar invites show wrong timezone", "Open"],
  ["HLX-398", "Add calendar view to projects", "Done"],
  ["HLX-377", "Sync calendar colors with Google", "Open"],
];
const RESULTS_JA = [
  ["HLX-482", "カレンダー同期が500件を超えると失敗する", "Open"],
  ["HLX-451", "カレンダーの招待のタイムゾーンが違う", "Open"],
];

function SearchPage({ spec }: { spec: ScreenSpec }) {
  const q = spec.query ?? "";
  const filtered = spec.fields?.status === "Open";
  const broken = spec.bug === "search-500";
  const empty = spec.bug === "ime-empty";
  const list = spec.locale === "ja-JP" && !empty ? RESULTS_JA : filtered ? RESULTS.filter((r) => r[2] === "Open") : RESULTS;
  return (
    <div className="-mt-2">
      <div className="flex h-10 items-center gap-2 rounded-lg border border-black/[0.12] px-3 text-[13px] shadow-[0_1px_2px_rgba(0,0,0,.04)]">
        <Search className="size-4 text-[#a1a1aa]" />
        {q ? <span>{q}</span> : <span className="text-[#a1a1aa]">{t(spec.locale, "search", "Search")} issues, projects, people…</span>}
        <span className="ml-auto font-mono text-[10px] text-[#a1a1aa]">esc</span>
      </div>
      <div className="mt-3 flex h-6 items-center gap-2 text-[11px]">
        <span className={cn("flex h-6 items-center gap-1.5 rounded-full border px-2.5", filtered ? "border-[#18181b] bg-[#18181b] text-white" : "border-black/10 text-[#52525b]")}>
          Status: Open {filtered && <X className="size-3" />}
        </span>
        <span className="flex h-6 items-center rounded-full border border-black/10 px-2.5 text-[#52525b]">Assignee</span>
        <span className="flex h-6 items-center rounded-full border border-black/10 px-2.5 text-[#52525b]">Project</span>
      </div>
      <div className="mt-3.5">
        {q && !broken && !empty &&
          list.map(([id, title, status]) => (
            <div key={id} className="flex h-14 items-center gap-3 border-b border-black/[0.05] text-[12.5px]">
              <span className="w-16 font-mono text-[11px] text-[#a1a1aa]">{id}</span>
              <span className="font-medium">{title}</span>
              <span className={cn("ml-auto rounded-full px-2 py-px text-[10px]", status === "Open" ? "bg-[#2a45ff]/10 text-[#2a45ff]" : "bg-black/5 text-[#71717a]")}>{status}</span>
            </div>
          ))}
        {(broken || empty) && (
          <div className="flex h-[220px] flex-col items-center justify-center text-[12.5px] text-[#a1a1aa]">
            {empty && <>No results for “{q}”</>}
          </div>
        )}
      </div>
    </div>
  );
}

/* ——— modals ——— */

function Modal({ spec }: { spec: ScreenSpec }) {
  const f = spec.fields ?? {};
  if (spec.modal === "captcha") {
    return (
      <Backdrop>
        <div className="absolute left-1/2 w-[320px] -translate-x-1/2 rounded-lg border border-black/10 bg-white p-4 shadow-2xl" style={{ top: 190 }}>
          <div className="flex items-center gap-2 text-[12.5px] font-medium">
            <ShieldCheck className="size-4 text-[#16a34a]" /> Security check
          </div>
          <div className="mt-1 text-[11.5px] text-[#71717a]">Select all images with traffic lights</div>
          <div className="mt-3 grid grid-cols-3 gap-1.5">
            {Array.from({ length: 9 }).map((_, i) => (
              <div key={i} className="aspect-square rounded-sm" style={{ background: ["#c9d3c4", "#b8c2cc", "#d4c9b8", "#aab5a2", "#c4ccd4", "#cbbfae", "#b3bdb0", "#d0d6dc", "#bfb4a3"][i] }} />
            ))}
          </div>
          <div className="mt-3 flex justify-end">
            <span className="rounded bg-[#2563eb] px-3 py-1 text-[11px] font-medium text-white">Verify</span>
          </div>
        </div>
      </Backdrop>
    );
  }
  const conf = {
    invite: { title: "Invite to Acme", a: ["Email", f.email, "name@company.com"], b: ["Role", f.role, "Select a role"], cta: "Send invite" },
    "new-project": { title: "New project", a: ["Name", f.name, "Project name"], b: ["Team", f.team, "Select a team"], cta: "Create project" },
  } as const;
  if (spec.modal === "invite" || spec.modal === "new-project") {
    const c = conf[spec.modal];
    return (
      <Backdrop>
        <div className="absolute left-[322px] w-[380px] rounded-xl bg-white px-5 pt-5 pb-5 shadow-2xl" style={{ top: 200 }} role="dialog">
          <div className="flex h-6 items-center justify-between text-[15px] font-semibold">
            {c.title} <X className="size-4 text-[#a1a1aa]" />
          </div>
          <div className="mt-[14px] text-[11px] font-medium text-[#52525b]">{c.a[0]}</div>
          <Field value={c.a[1]} placeholder={c.a[2]} className="mt-1 h-9" />
          <div className="mt-[10px] text-[11px] font-medium text-[#52525b]">{c.b[0]}</div>
          <Field value={c.b[1]} placeholder={c.b[2]} className="mt-1 h-9" />
          <div className="mt-[18px] flex justify-end gap-2">
            <span className="flex h-9 items-center rounded-md border border-black/10 px-3 text-[12px]">Cancel</span>
            <Btn loading={spec.loading} className="w-[110px]">{c.cta}</Btn>
          </div>
        </div>
      </Backdrop>
    );
  }
  const up = spec.modal === "upgrade";
  return (
    <Backdrop>
      <div className="absolute left-[312px] w-[400px] rounded-xl bg-white px-5 pt-5 pb-5 shadow-2xl" style={{ top: 170 }} role="dialog">
        <div className="text-[15px] leading-6 font-semibold">{up ? "Upgrade to Business" : "Downgrade to Starter"}</div>
        <div className="mt-0.5 text-[12px] text-[#71717a]">{up ? "Billed now, prorated for the rest of October." : "Takes effect immediately."}</div>
        <div className="mt-3 space-y-1.5 rounded-lg bg-[#fafaf9] p-3 text-[12px]">
          {(up
            ? [["Business · 12 seats × $40", "$480.00"], ["Credit for unused Team", "−$288.00"], ["Due today", "$192.00"]]
            : [["Starter · up to 5 members", "$0.00"], ["7 members become read-only", ""], ["Next invoice", "$0.00"]]
          ).map(([k, v], i) => (
            <div key={k} className={cn("flex justify-between", i === 2 && "border-t border-black/[0.06] pt-1.5 font-medium")}>
              <span>{k}</span>
              <span className="font-mono">{v}</span>
            </div>
          ))}
        </div>
        {up ? (
          <Field value={f.card ? "4242 4242 4242 4242   08/28   123" : undefined} placeholder="Card number" className="mt-3" />
        ) : (
          <div className="mt-3 h-9 rounded-md bg-[#d97706]/10 px-3 text-[11.5px] leading-9 text-[#b45309]">Members over the limit lose edit access.</div>
        )}
        <div className="mt-[66px] flex justify-end gap-2">
          <span className="flex h-9 items-center rounded-md border border-black/10 px-3 text-[12px]">Cancel</span>
          <Btn loading={spec.loading} className="w-[130px]">{up ? "Confirm upgrade" : "Confirm downgrade"}</Btn>
        </div>
      </div>
    </Backdrop>
  );
}

function Backdrop({ children }: { children: React.ReactNode }) {
  return <div className="absolute inset-0 z-10 bg-black/25">{children}</div>;
}

/* ——— phone ——— */

function MobileScreen({ spec, brand, className }: { spec: ScreenSpec; brand: Brand; className?: string }) {
  const title: Record<TargetPage, string> = {
    landing: brand.name,
    login: `Log in to ${brand.name}`,
    signup: "Create your workspace",
    onboarding: "What will your team use Acme for?",
    dashboard: "Good morning, Maya",
    projects: "Projects",
    issue: "HLX-482",
    members: "Members",
    billing: "Billing",
    checkout: "Checkout",
    settings: "Workspace",
    search: "Search",
  };
  const clipped = spec.bug === "mobile-hidden";
  return (
    <div className={cn("relative flex h-[780px] w-[390px] flex-col overflow-hidden bg-white font-sans text-[#18181b]", className)}>
      <div className="flex h-11 items-center justify-between px-6 pt-1 text-[12px] font-semibold">
        <span>9:41</span>
        <span className="flex gap-1">
          <span className="h-2.5 w-4 rounded-sm bg-black/80" />
        </span>
      </div>
      <div className="flex h-12 items-center gap-2 border-b border-black/[0.07] px-4">
        <BrandMark brand={brand} />
        <span className="text-[14px] font-semibold">Acme</span>
        <Bell className="ml-auto size-4 text-[#71717a]" />
      </div>
      {spec.page === "onboarding" ? (
        <div className="relative h-[720px] overflow-hidden px-5 pt-6">
          <div className="flex gap-1.5">
            {[1, 1, 0, 0].map((d, i) => (
              <div key={i} className={cn("h-1 flex-1 rounded-full", d ? "bg-[#18181b]" : "bg-black/[0.08]")} />
            ))}
          </div>
          <div className="mt-6 text-[22px] leading-tight font-semibold tracking-tight">{title.onboarding}</div>
          <div className="mt-5 space-y-2.5">
            {USES.map((o, i) => (
              <div key={o} className={cn("flex h-[64px] items-center rounded-xl border px-4 text-[14px]", String(i) === spec.fields?.choice ? "border-[#18181b] ring-1 ring-[#18181b]" : "border-black/[0.08]")}>
                {o}
              </div>
            ))}
          </div>
          <div className={cn("mt-6 rounded-xl border border-dashed border-black/10 p-4 text-[12.5px] text-[#71717a]", clipped && "h-[150px]")}>
            Tip: you can change this later in Settings → Workspace.
          </div>
          <div className={cn("absolute inset-x-5", clipped ? "top-[668px]" : "top-[560px]")}>
            <Btn className="h-11 text-[14px]">Continue</Btn>
          </div>
        </div>
      ) : (
        <div className="flex-1 space-y-3 p-4">
          <div className="text-[20px] font-semibold tracking-tight">{title[spec.page]}</div>
          {(spec.page === "billing"
            ? [["Team", "$24 / seat"], ["Next invoice", "$360.00"], ["Seats", "12 of 15"]]
            : spec.page === "members"
              ? PEOPLE.slice(0, 5).map((p) => [p.n, p.r])
              : PROJECTS.slice(0, 5).map(([n, s]) => [n, s])
          ).map(([a, b]) => (
            <div key={a} className="flex items-center justify-between rounded-xl border border-black/[0.07] p-3.5 text-[13px]">
              <span className="font-medium">{a}</span>
              <span className="text-[11.5px] text-[#71717a]">{b}</span>
            </div>
          ))}
        </div>
      )}
      {spec.toast && <Toast toast={spec.toast} />}
      <Overlay spec={spec} />
      <div className="absolute inset-x-0 bottom-0 flex h-14 items-center justify-around border-t border-black/[0.07] bg-white text-[#a1a1aa]">
        {[House, Inbox, FolderKanban, BarChart3].map((I, i) => (
          <I key={i} className={cn("size-5", i === 0 && "text-[#18181b]")} />
        ))}
      </div>
    </div>
  );
}
