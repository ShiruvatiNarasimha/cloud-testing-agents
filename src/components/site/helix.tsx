"use client";

/* Helix — a fictional B2B workspace app used as the "app under test" in every
   Feena demo. One consistent product makes the page read like real software. */

import { useLayoutEffect, useRef, useState } from "react";
import {
  BarChart3,
  Bell,
  CreditCard,
  FolderKanban,
  House,
  Inbox,
  Search,
  Settings,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type HelixPage =
  | "dashboard"
  | "projects"
  | "issue"
  | "members"
  | "billing"
  | "settings"
  | "signup"
  | "onboarding";

const NAV: [string, typeof House, HelixPage | null][] = [
  ["Home", House, "dashboard"],
  ["Inbox", Inbox, null],
  ["Projects", FolderKanban, "projects"],
  ["Analytics", BarChart3, null],
  ["Members", Users, "members"],
  ["Billing", CreditCard, "billing"],
  ["Settings", Settings, "settings"],
];

export const PEOPLE = [
  { n: "Maya Okafor", e: "maya@acme.com", r: "Owner", c: "#e8b4a0" },
  { n: "Daniel Reyes", e: "daniel@acme.com", r: "Admin", c: "#a8c5e8" },
  { n: "Priya Natarajan", e: "priya@acme.com", r: "Member", c: "#c8b8e8" },
  { n: "Tom Becker", e: "tom@acme.com", r: "Member", c: "#b8dcc0" },
  { n: "Yuki Tanaka", e: "yuki@acme.com", r: "Member", c: "#f0d49a" },
  { n: "Leo Martins", e: "leo@acme.com", r: "Guest", c: "#d6c4b0" },
];

export function HelixMark({ className }: { className?: string }) {
  return (
    <span className={cn("grid size-5 place-items-center rounded-[5px] bg-[#e5603b]", className)}>
      <svg viewBox="0 0 16 16" className="size-3" fill="none">
        <path d="M4 3c4 2 4 8 8 10M12 3C8 5 8 11 4 13" stroke="white" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    </span>
  );
}

export function Avatar({ name, color, className }: { name: string; color: string; className?: string }) {
  return (
    <span
      className={cn("grid size-6 shrink-0 place-items-center rounded-full text-[9px] font-semibold text-black/60", className)}
      style={{ background: color }}
    >
      {name.split(" ").map((p) => p[0]).join("")}
    </span>
  );
}

export function HelixSidebar({ active }: { active: HelixPage }) {
  return (
    <aside className="flex w-[184px] shrink-0 flex-col border-r border-black/[0.07] bg-[#fafaf9] px-2.5 py-3">
      <div className="flex items-center gap-2 px-1.5 pb-4">
        <HelixMark />
        <span className="text-[13px] font-semibold text-[#18181b]">Acme</span>
        <span className="ml-auto rounded bg-black/[0.05] px-1 text-[9px] text-[#71717a]">Team</span>
      </div>
      <div className="mb-3 flex h-7 items-center gap-2 rounded-md border border-black/[0.07] bg-white px-2 text-[11px] text-[#a1a1aa]">
        <Search className="size-3" /> Search
        <span className="ml-auto font-mono text-[9px]">⌘K</span>
      </div>
      <nav className="space-y-0.5">
        {NAV.map(([label, Icon, page]) => (
          <div
            key={label}
            className={cn(
              "flex h-7 items-center gap-2 rounded-md px-2 text-[12px]",
              page === active ? "bg-black/[0.06] font-medium text-[#18181b]" : "text-[#52525b]"
            )}
          >
            <Icon className="size-3.5" strokeWidth={1.8} />
            {label}
            {label === "Inbox" && <span className="ml-auto text-[10px] text-[#a1a1aa]">4</span>}
          </div>
        ))}
      </nav>
      <div className="mt-5 px-2 text-[10px] font-medium text-[#a1a1aa]">Teams</div>
      {["Platform", "Growth", "Mobile"].map((t, i) => (
        <div key={t} className="mt-1 flex h-6 items-center gap-2 px-2 text-[12px] text-[#52525b]">
          <span className="size-2 rounded-sm" style={{ background: ["#6e8efb", "#3fb68b", "#e5a23b"][i] }} />
          {t}
        </div>
      ))}
    </aside>
  );
}

export function HelixTopbar({ crumb }: { crumb: string[] }) {
  return (
    <div className="flex h-11 shrink-0 items-center gap-1.5 border-b border-black/[0.07] px-5 text-[12px]">
      {crumb.map((c, i) => (
        <span key={c} className="flex items-center gap-1.5">
          {i > 0 && <span className="text-[#d4d4d8]">/</span>}
          <span className={i === crumb.length - 1 ? "font-medium text-[#18181b]" : "text-[#71717a]"}>{c}</span>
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
  );
}

/* ——— full screens at a fixed 1024×640 design size; wrap in <Scaled> ——— */

export function HelixScreen({
  page,
  greeting = "Good morning, Maya",
  className,
}: {
  page: HelixPage;
  greeting?: string;
  className?: string;
}) {
  if (page === "signup" || page === "onboarding") {
    return (
      <div className={cn("flex h-[640px] w-[1024px] items-center justify-center bg-[#fafaf9]", className)}>
        {page === "signup" ? <Signup /> : <Onboarding />}
      </div>
    );
  }
  const crumbs: Record<string, string[]> = {
    dashboard: ["Acme", "Home"],
    projects: ["Acme", "Projects"],
    issue: ["Platform", "HLX-482"],
    members: ["Settings", "Members"],
    billing: ["Settings", "Billing"],
    settings: ["Settings", "Workspace"],
  };
  return (
    <div className={cn("flex h-[640px] w-[1024px] bg-white text-[#18181b]", className)}>
      <HelixSidebar active={page} />
      <div className="flex min-w-0 flex-1 flex-col">
        <HelixTopbar crumb={crumbs[page]} />
        <div className="flex-1 overflow-hidden p-6">
          {page === "dashboard" && <Dashboard greeting={greeting} />}
          {page === "projects" && <Projects />}
          {page === "issue" && <Issue />}
          {page === "members" && <MembersPage />}
          {page === "billing" && <Billing />}
          {page === "settings" && <SettingsPage />}
        </div>
      </div>
    </div>
  );
}

function H({ children, sub }: { children: React.ReactNode; sub?: string }) {
  return (
    <div className="mb-5">
      <div className="text-[20px] font-semibold tracking-[-0.02em]">{children}</div>
      {sub && <div className="mt-0.5 text-[12.5px] text-[#71717a]">{sub}</div>}
    </div>
  );
}

function Dashboard({ greeting }: { greeting: string }) {
  const bars = [38, 52, 44, 61, 58, 72, 66, 80, 74, 88, 82, 94];
  return (
    <>
      <H sub="Here's what moved across your teams this week.">{greeting}</H>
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

function Projects() {
  return (
    <>
      <div className="flex items-start justify-between">
        <H sub="6 active · 2 need attention">Projects</H>
        <span className="rounded-md bg-[#18181b] px-3 py-1.5 text-[11.5px] font-medium text-white">New project</span>
      </div>
      <div className="overflow-hidden rounded-lg border border-black/[0.07]">
        {PROJECTS.map(([n, s, p, c], i) => (
          <div key={n} className="flex items-center gap-4 border-b border-black/[0.05] px-4 py-3 text-[12px] last:border-0">
            <span className="w-[180px] font-medium">{n}</span>
            <span className="flex w-[90px] items-center gap-1.5 text-[11px]" style={{ color: c }}>
              <span className="size-1.5 rounded-full" style={{ background: c }} /> {s}
            </span>
            <Avatar name={PEOPLE[i].n} color={PEOPLE[i].c} className="size-5" />
            <div className="h-1.5 flex-1 rounded-full bg-black/[0.06]">
              <div className="h-full rounded-full bg-[#18181b]" style={{ width: `${p}%` }} />
            </div>
            <span className="w-10 text-right font-mono text-[11px] text-[#71717a]">{p}%</span>
            <span className="w-14 text-right text-[11px] text-[#71717a]">Nov {12 + i * 3}</span>
          </div>
        ))}
      </div>
    </>
  );
}

function Issue() {
  return (
    <div className="grid h-full grid-cols-[1fr_220px] gap-6">
      <div>
        <div className="font-mono text-[11px] text-[#a1a1aa]">HLX-482</div>
        <div className="mt-1 text-[20px] font-semibold tracking-[-0.02em]">Calendar sync fails above 500 events</div>
        <div className="mt-4 space-y-2 text-[12.5px] leading-relaxed text-[#52525b]">
          <p>When a connected Google calendar has more than 500 events in the sync window, the job times out and silently drops the remaining events.</p>
          <p>Expected: paginate the events API and resume from the last cursor.</p>
        </div>
        <div className="mt-6 space-y-3 border-t border-black/[0.06] pt-4">
          {PEOPLE.slice(1, 4).map((p, i) => (
            <div key={p.n} className="flex gap-2.5 text-[12px]">
              <Avatar name={p.n} color={p.c} className="size-5" />
              <div className="text-[#52525b]">
                <span className="font-medium text-[#18181b]">{p.n.split(" ")[0]}</span>{" "}
                {["Reproduced on staging with a 2k-event calendar.", "Pagination PR is up: #2291.", "Let's add a regression test before we merge."][i]}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="space-y-3 rounded-lg border border-black/[0.07] p-3.5 text-[11.5px]">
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

function MembersPage() {
  return (
    <>
      <div className="flex items-start justify-between">
        <H sub="12 of 15 seats used · Team plan">Members</H>
        <span className="rounded-md bg-[#18181b] px-3 py-1.5 text-[11.5px] font-medium text-white">Invite</span>
      </div>
      <MembersTable rows={PEOPLE} />
    </>
  );
}

export function MembersTable({
  rows,
  highlight,
}: {
  rows: { n: string; e: string; r: string; c: string }[];
  highlight?: (i: number) => boolean;
}) {
  return (
    <div className="overflow-hidden rounded-lg border border-black/[0.07]">
      <div className="grid grid-cols-[1.6fr_1.4fr_0.7fr] border-b border-black/[0.07] bg-[#fafaf9] px-4 py-2 text-[10.5px] font-medium text-[#71717a]">
        <span>Name</span>
        <span>Email</span>
        <span>Role</span>
      </div>
      {rows.map((p, i) => (
        <div
          key={p.e + i}
          className={cn(
            "grid grid-cols-[1.6fr_1.4fr_0.7fr] items-center border-b border-black/[0.05] px-4 py-2.5 text-[12px] transition-colors duration-300 last:border-0",
            highlight?.(i) && "bg-[#e5484d]/[0.07]"
          )}
        >
          <span className="flex items-center gap-2 font-medium">
            <Avatar name={p.n} color={p.c} className="size-5" />
            {p.n}
          </span>
          <span className="truncate text-[#71717a]">{p.e}</span>
          <span className="text-[#52525b]">{p.r}</span>
        </div>
      ))}
    </div>
  );
}

function Billing() {
  return (
    <>
      <H sub="Next invoice $360.00 on Nov 1">Billing</H>
      <div className="grid grid-cols-3 gap-3">
        {[
          ["Starter", "$0", "Up to 5 members", false],
          ["Team", "$24", "per seat / month", true],
          ["Business", "$40", "SSO, audit log, SLA", false],
        ].map(([n, p, d, cur]) => (
          <div key={n as string} className={cn("rounded-lg border p-4", cur ? "border-[#18181b] ring-1 ring-[#18181b]" : "border-black/[0.07]")}>
            <div className="flex items-center justify-between text-[12px] font-medium">
              {n}
              {cur && <span className="rounded bg-[#18181b] px-1.5 py-px text-[9.5px] text-white">Current</span>}
            </div>
            <div className="mt-2 text-[22px] font-semibold tracking-tight">{p}</div>
            <div className="text-[11px] text-[#71717a]">{d}</div>
          </div>
        ))}
      </div>
      <div className="mt-4 overflow-hidden rounded-lg border border-black/[0.07]">
        {["Oct 1, 2026", "Sep 1, 2026", "Aug 1, 2026", "Jul 1, 2026"].map((d, i) => (
          <div key={d} className="flex items-center justify-between border-b border-black/[0.05] px-4 py-2.5 text-[12px] last:border-0">
            <span>{d}</span>
            <span className="text-[#71717a]">{12 - (i > 1 ? 1 : 0)} seats × $24</span>
            <span className="font-mono">${(24 * (12 - (i > 1 ? 1 : 0))).toFixed(2)}</span>
            <span className="rounded-full bg-[#16a34a]/10 px-2 py-px text-[10px] text-[#16a34a]">Paid</span>
          </div>
        ))}
      </div>
    </>
  );
}

function SettingsPage() {
  return (
    <>
      <H sub="Manage how Acme appears to your team.">Workspace</H>
      <div className="max-w-[460px] space-y-4">
        {[["Workspace name", "Acme"], ["URL", "helix.so/acme"], ["Timezone", "America/Los_Angeles"], ["Default language", "English (US)"]].map(([l, v]) => (
          <div key={l}>
            <div className="mb-1.5 text-[11.5px] font-medium">{l}</div>
            <div className="flex h-8 items-center rounded-md border border-black/[0.1] px-3 text-[12px] text-[#52525b]">{v}</div>
          </div>
        ))}
        <span className="inline-block rounded-md bg-[#18181b] px-3 py-1.5 text-[11.5px] font-medium text-white">Save changes</span>
      </div>
    </>
  );
}

function Signup() {
  return (
    <div className="w-[340px] rounded-xl border border-black/[0.07] bg-white p-7 shadow-sm">
      <HelixMark className="size-7" />
      <div className="mt-4 text-[18px] font-semibold tracking-tight">Create your workspace</div>
      <div className="mt-1 text-[12px] text-[#71717a]">Free for teams up to 5.</div>
      <div className="mt-5 space-y-3">
        {["Work email", "Password", "Workspace name"].map((l) => (
          <div key={l} className="h-9 rounded-md border border-black/[0.1] px-3 text-[12px] leading-9 text-[#a1a1aa]">{l}</div>
        ))}
        <div className="h-9 rounded-md bg-[#18181b] text-center text-[12px] leading-9 font-medium text-white">Continue</div>
      </div>
    </div>
  );
}

function Onboarding() {
  return (
    <div className="w-[520px]">
      <div className="flex gap-1.5">
        {[1, 1, 0, 0].map((d, i) => (
          <div key={i} className={cn("h-1 flex-1 rounded-full", d ? "bg-[#18181b]" : "bg-black/[0.08]")} />
        ))}
      </div>
      <div className="mt-6 text-[20px] font-semibold tracking-tight">What will your team use Helix for?</div>
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        {["Product roadmap", "Bug tracking", "Sprint planning", "Customer requests"].map((o, i) => (
          <div key={o} className={cn("rounded-lg border bg-white p-3.5 text-[12.5px]", i === 1 ? "border-[#18181b] ring-1 ring-[#18181b]" : "border-black/[0.08]")}>
            {o}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ——— phone layout (390 × 780 design size) ——— */
export function HelixMobile({ greeting = "Good morning, Maya" }: { greeting?: string }) {
  return (
    <div className="flex h-[780px] w-[390px] flex-col bg-white text-[#18181b]">
      <div className="flex h-12 items-center gap-2 border-b border-black/[0.07] px-4 pt-2">
        <HelixMark />
        <span className="text-[14px] font-semibold">Acme</span>
        <Bell className="ml-auto size-4 text-[#71717a]" />
      </div>
      <div className="flex-1 space-y-3 p-4">
        <div className="text-[20px] font-semibold tracking-tight">{greeting}</div>
        <div className="grid grid-cols-2 gap-2.5">
          {[["Open issues", "132"], ["Velocity", "38 pts"]].map(([l, v]) => (
            <div key={l} className="rounded-xl border border-black/[0.07] p-3">
              <div className="text-[11px] text-[#71717a]">{l}</div>
              <div className="mt-1 text-[20px] font-semibold">{v}</div>
            </div>
          ))}
        </div>
        {PROJECTS.slice(0, 5).map(([n, s, p, c]) => (
          <div key={n} className="rounded-xl border border-black/[0.07] p-3">
            <div className="flex items-center justify-between text-[13px] font-medium">
              {n}
              <span className="text-[10.5px]" style={{ color: c }}>{s}</span>
            </div>
            <div className="mt-2 h-1.5 rounded-full bg-black/[0.06]">
              <div className="h-full rounded-full bg-[#18181b]" style={{ width: `${p}%` }} />
            </div>
          </div>
        ))}
      </div>
      <div className="flex h-14 items-center justify-around border-t border-black/[0.07] text-[#a1a1aa]">
        {[House, Inbox, FolderKanban, Users].map((I, i) => (
          <I key={i} className={cn("size-5", i === 0 && "text-[#18181b]")} />
        ))}
      </div>
    </div>
  );
}

/* Renders children at a fixed design size and scales them to fit the box width. */
export function Scaled({
  width,
  height,
  children,
  className,
}: {
  width: number;
  height: number;
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setScale(e.contentRect.width / width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);
  return (
    <div ref={ref} className={cn("relative w-full overflow-hidden", className)} style={{ aspectRatio: `${width} / ${height}` }}>
      <div
        className="absolute top-0 left-0 origin-top-left"
        style={{ width, height, transform: `scale(${scale})`, visibility: scale ? "visible" : "hidden" }}
      >
        {children}
      </div>
    </div>
  );
}
