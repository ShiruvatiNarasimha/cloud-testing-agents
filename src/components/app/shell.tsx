"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Bug,
  ChevronsUpDown,
  CreditCard,
  FlaskConical,
  LayoutGrid,
  LifeBuoy,
  LogOut,
  Menu,
  Play,
  Plus,
  Search,
  Settings,
  Users,
  Plug,
  KeyRound,
  Keyboard,
  Activity,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Toaster, toast } from "@/components/ui/toast";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@/components/ui/command";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { PLANS } from "@/lib/feena/catalog";
import { ago } from "@/lib/feena/format";
import { agentMinutes, isActive, phaseOf, planRun } from "@/lib/feena/plan";
import {
  announceFinished,
  auth,
  inbox,
  useFindings,
  useNow,
  useSession,
  useWorkspaceData,
  type Session,
} from "@/lib/feena/store";
import { Avatar, Kbd, LiveDot } from "./bits";
import { LaunchRunDialog } from "./launch-run";
import { ShellSkeleton } from "./skeletons";

export { ShellSkeleton };

export function AppShell({ children }: { children: React.ReactNode }) {
  const session = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setReady(true), 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (!session) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    else if (!session.ws.role) router.replace("/onboarding");
  }, [ready, session, router, pathname]);

  if (!session || !session.ws.role) return <ShellSkeleton />;
  return <Shell session={session}>{children}</Shell>;
}

function Shell({ session, children }: { session: Session; children: React.ReactNode }) {
  const router = useRouter();
  const [mobileNav, setMobileNav] = useState(false);
  const [palette, setPalette] = useState(false);
  const [launch, setLaunch] = useState(false);
  const [shortcuts, setShortcuts] = useState(false);
  const pathname = usePathname();

  useTicker(session);

  useEffect(() => {
    const t = setTimeout(() => setMobileNav(false), 0);
    return () => clearTimeout(t);
  }, [pathname]);

  useEffect(() => {
    let g = false;
    let gTimer: ReturnType<typeof setTimeout> | undefined;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette((v) => !v);
        return;
      }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "?") setShortcuts(true);
      if (g) {
        const to = { o: "/app", r: "/app/runs", f: "/app/findings", t: "/app/tests", s: "/app/settings" }[e.key];
        if (to) router.push(to);
        g = false;
        return;
      }
      if (e.key === "g") {
        g = true;
        clearTimeout(gTimer);
        gTimer = setTimeout(() => (g = false), 900);
      }
      if (e.key === "n") setLaunch(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  const openLaunch = useCallback(() => setLaunch(true), []);

  return (
    <Toaster>
      <div className="flex min-h-dvh bg-paper">
        <aside className="sticky top-0 hidden h-dvh w-[248px] shrink-0 border-r border-line bg-paper-2/40 lg:block">
          <Sidebar session={session} onLaunch={openLaunch} />
        </aside>
        <Sheet open={mobileNav} onOpenChange={setMobileNav}>
          <SheetContent side="left" className="w-[280px] bg-paper p-0" showCloseButton={false}>
            <SheetTitle className="sr-only">Navigation</SheetTitle>
            <Sidebar session={session} onLaunch={openLaunch} />
          </SheetContent>
        </Sheet>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-paper/85 px-4 backdrop-blur-xl backdrop-saturate-150 md:px-6">
            <button
              onClick={() => setMobileNav(true)}
              className="grid size-9 place-items-center rounded-md text-ink-2 hover:bg-paper-2 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="size-4.5" />
            </button>
            <button
              onClick={() => setPalette(true)}
              className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-lg border border-line bg-card/70 px-3 text-[13px] text-ink-3 transition-colors hover:border-line-strong sm:max-w-[360px]"
            >
              <Search className="size-3.5 shrink-0" />
              <span className="truncate">Search runs, findings, projects…</span>
              <span className="ml-auto hidden items-center gap-0.5 sm:flex">
                <Kbd>⌘</Kbd>
                <Kbd>K</Kbd>
              </span>
            </button>
            <div className="ml-auto flex items-center gap-1.5">
              <HelpMenu onShortcuts={() => setShortcuts(true)} />
              <Notifications session={session} />
              <Button onClick={openLaunch} className="ml-1 h-9 gap-1.5 rounded-lg px-3 text-[13px]">
                <Play className="size-3.5 fill-current" />
                <span className="hidden sm:inline">New run</span>
              </Button>
            </div>
          </header>
          <main className="flex-1 px-4 pt-6 pb-16 md:px-8 md:pt-8">
            <div className="mx-auto w-full max-w-[1240px]">{children}</div>
          </main>
        </div>
      </div>
      <Palette session={session} open={palette} onOpenChange={setPalette} onLaunch={openLaunch} />
      <LaunchRunDialog session={session} open={launch} onOpenChange={setLaunch} />
      <Shortcuts open={shortcuts} onOpenChange={setShortcuts} />
    </Toaster>
  );
}

/* Announces runs that finish while the app is open, wherever the user is. */
function useTicker(session: Session) {
  const router = useRouter();
  const wsId = session.ws.id;
  useEffect(() => {
    const first = setTimeout(() => announceFinished(wsId, Date.now()), 300);
    const id = setInterval(() => {
      const done = announceFinished(wsId, Date.now());
      for (const d of done) {
        toast.add({
          title: d.canceled ? `Run #${d.run.number} canceled` : `Run #${d.run.number} finished`,
          description: d.canceled
            ? d.run.host
            : d.fresh
              ? `${d.fresh} new finding${d.fresh === 1 ? "" : "s"} to review on ${d.run.host}`
              : d.findings
                ? `No new bugs. ${d.findings} known bug${d.findings === 1 ? "" : "s"} still reproduce on ${d.run.host}`
                : `Every journey passed on ${d.run.host}`,
          type: d.canceled ? "info" : d.fresh ? "warning" : d.findings ? "info" : "success",
          timeout: 8000,
          actionProps: { children: "View", onClick: () => router.push(`/app/runs/${d.run.id}`) },
        });
      }
    }, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [wsId, router]);
}

function NavItem({
  href,
  icon: Icon,
  label,
  badge,
  exact,
}: {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  badge?: React.ReactNode;
  exact?: boolean;
}) {
  const pathname = usePathname();
  const active = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      className={cn(
        "flex h-8 items-center gap-2.5 rounded-md px-2.5 text-[13.5px] transition-colors",
        active ? "bg-card font-medium text-ink shadow-[0_1px_2px_rgba(21,19,15,.06)] ring-1 ring-line" : "text-ink-2 hover:bg-paper-2/80 hover:text-ink",
      )}
    >
      <Icon className={cn("size-4", active ? "text-ink" : "text-ink-3")} />
      <span className="truncate">{label}</span>
      {badge !== undefined && <span className="ml-auto">{badge}</span>}
    </Link>
  );
}

function Sidebar({ session, onLaunch }: { session: Session; onLaunch: () => void }) {
  const router = useRouter();
  const pathname = usePathname();
  const now = useNow();
  const { ws, user } = session;
  const { projects, runs } = useWorkspaceData(session);
  const findings = useFindings(session, now);
  const review = findings.filter((f) => f.status === "needs_review").length;
  const plan = PLANS[ws.plan];

  const monthStart = useMemo(() => {
    const d = new Date(now);
    return new Date(d.getFullYear(), d.getMonth(), 1).getTime();
  }, [now]);
  const used = useMemo(
    () =>
      runs
        .filter((r) => r.createdAt >= monthStart)
        .reduce((m, r) => m + agentMinutes(planRun(r), Math.min(now, r.canceledAt ?? Infinity) - r.createdAt), 0),
    [runs, monthStart, now],
  );
  const trialDays = Math.ceil((ws.trialEndsAt - now) / 86400000);
  const active = new Set(runs.filter((r) => isActive(phaseOf(r, planRun(r), now))).map((r) => r.projectId));

  return (
    <div className="flex h-full flex-col">
      <div className="p-3">
        <DropdownMenu>
          <DropdownMenuTrigger className="flex h-11 w-full items-center gap-2.5 rounded-lg px-2 text-left transition-colors hover:bg-paper-2/80 data-[popup-open]:bg-paper-2/80">
            <span className="grid size-7 shrink-0 place-items-center rounded-md bg-ink text-[12px] font-semibold text-paper">{ws.name.charAt(0).toUpperCase()}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13.5px] font-medium text-ink">{ws.name}</span>
              <span className="block truncate font-mono text-[10.5px] text-ink-3">
                {plan.name}
                {trialDays > 0 ? " · trial" : ""}
              </span>
            </span>
            <ChevronsUpDown className="size-3.5 text-ink-3" />
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-[224px]" align="start">
            <DropdownMenuItem onClick={() => router.push("/app/settings")}>
              <Settings /> Workspace settings
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push("/app/settings?tab=members")}>
              <Users /> Members
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push("/app/settings?tab=billing")}>
              <CreditCard /> Billing and plan
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => {
                auth.logout();
                router.push("/login");
              }}
            >
              <LogOut /> Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3">
        <NavItem href="/app" icon={LayoutGrid} label="Overview" exact />
        <NavItem
          href="/app/runs"
          icon={Activity}
          label="Runs"
          badge={active.size ? <LiveDot className="size-1.5 [&>span]:size-1.5" /> : undefined}
        />
        <NavItem
          href="/app/findings"
          icon={Bug}
          label="Findings"
          badge={review ? <span className="rounded-full bg-signal px-1.5 py-px font-mono text-[10px] font-medium text-white">{review}</span> : undefined}
        />
        <NavItem href="/app/tests" icon={FlaskConical} label="Regression tests" />

        <div className="flex items-center justify-between px-2.5 pt-6 pb-1.5">
          <span className="eyebrow text-ink-3">Projects</span>
          <Link
            href="/app/projects/new"
            className="grid size-5 place-items-center rounded text-ink-3 hover:bg-paper-2 hover:text-ink"
            aria-label="Add project"
          >
            <Plus className="size-3.5" />
          </Link>
        </div>
        {projects.map((p) => {
          const href = `/app/projects/${p.id}`;
          const on = pathname.startsWith(href);
          return (
            <Link
              key={p.id}
              href={href}
              className={cn(
                "flex h-8 items-center gap-2.5 rounded-md px-2.5 text-[13px] transition-colors",
                on ? "bg-card font-medium text-ink ring-1 ring-line" : "text-ink-2 hover:bg-paper-2/80 hover:text-ink",
              )}
            >
              <span className="grid size-4 shrink-0 place-items-center rounded-[4px] text-[9px] font-bold text-white" style={{ background: p.brand.color }}>
                {p.brand.name.charAt(0)}
              </span>
              <span className="truncate">{p.host}</span>
              {active.has(p.id) && <LiveDot className="ml-auto size-1.5 [&>span]:size-1.5" />}
            </Link>
          );
        })}
        {!projects.length && (
          <Link href="/app/projects/new" className="flex h-8 items-center gap-2.5 rounded-md px-2.5 text-[13px] text-ink-3 hover:bg-paper-2/80 hover:text-ink">
            <Plus className="size-3.5" /> Add a staging app
          </Link>
        )}

        <div className="px-2.5 pt-6 pb-1.5">
          <span className="eyebrow text-ink-3">Workspace</span>
        </div>
        <NavItem href="/app/integrations" icon={Plug} label="Integrations" />
        <NavItem href="/app/settings" icon={Settings} label="Settings" />
      </nav>

      <div className="space-y-3 p-3">
        <Link href="/app/settings?tab=billing" className="block rounded-lg border border-line bg-card p-3 transition-colors hover:border-line-strong">
          <div className="flex items-center justify-between text-[12px]">
            <span className="font-medium text-ink">Agent-minutes</span>
            <span className="font-mono text-[11px] text-ink-3 tabular-nums">
              {Math.round(used).toLocaleString("en-US")} / {plan.minutes.toLocaleString("en-US")}
            </span>
          </div>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-paper-3">
            <div className={cn("h-full rounded-full", used / plan.minutes > 0.85 ? "bg-warn" : "bg-ink")} style={{ width: `${Math.min(100, (used / plan.minutes) * 100)}%` }} />
          </div>
          {trialDays > 0 && (
            <div className="mt-2.5 text-[11.5px] text-ink-3">
              Trial ends in {trialDays} day{trialDays === 1 ? "" : "s"}.{" "}
              <span className="text-signal">{ws.card ? "Card on file" : "Add a card"}</span>
            </div>
          )}
        </Link>
        <button onClick={onLaunch} className="flex h-8 w-full items-center gap-2 rounded-md px-2.5 text-[13px] text-ink-2 hover:bg-paper-2/80 hover:text-ink lg:hidden">
          <Play className="size-3.5" /> New run
        </button>
        <DropdownMenu>
          <DropdownMenuTrigger className="flex h-11 w-full items-center gap-2.5 rounded-lg px-2 text-left transition-colors hover:bg-paper-2/80">
            <Avatar name={user.name} className="size-7 text-[10px]" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-medium text-ink">{user.name}</span>
              <span className="block truncate text-[11.5px] text-ink-3">{user.email}</span>
            </span>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-[224px]" side="top" align="start">
            <DropdownMenuItem onClick={() => router.push("/app/settings?tab=profile")}>
              <Settings /> Profile and password
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push("/app/settings?tab=api")}>
              <KeyRound /> API keys
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push("/")}>
              <LifeBuoy /> feena.dev
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => {
                auth.logout();
                router.push("/login");
              }}
            >
              <LogOut /> Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

function Notifications({ session }: { session: Session }) {
  const router = useRouter();
  const now = useNow();
  const { notifications } = useWorkspaceData(session);
  const unread = notifications.filter((n) => !n.read).length;
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className="relative grid size-9 place-items-center rounded-lg text-ink-2 transition-colors hover:bg-paper-2 hover:text-ink" aria-label="Notifications">
        <Bell className="size-4" />
        {unread > 0 && <span className="absolute top-2 right-2 size-2 rounded-full bg-signal ring-2 ring-paper" />}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[360px] gap-0 p-0">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <span className="text-[13.5px] font-medium text-ink">Notifications</span>
          {unread > 0 && (
            <button onClick={() => inbox.markAllRead(session.ws.id)} className="text-[12px] text-ink-3 hover:text-ink">
              Mark all read
            </button>
          )}
        </div>
        <div className="max-h-[420px] overflow-y-auto">
          {notifications.length === 0 && <div className="px-4 py-10 text-center text-[13px] text-ink-3">You’re all caught up.</div>}
          {notifications.slice(0, 30).map((n) => (
            <button
              key={n.id}
              onClick={() => {
                inbox.markRead(n.id);
                setOpen(false);
                if (n.href) router.push(n.href);
              }}
              className="flex w-full gap-3 border-b border-line/70 px-4 py-3 text-left transition-colors last:border-0 hover:bg-paper-2/60"
            >
              <span className={cn("mt-1.5 size-1.5 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-signal")} />
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] leading-snug text-ink">{n.title}</span>
                {n.body && <span className="mt-0.5 block truncate text-[12px] text-ink-3">{n.body}</span>}
              </span>
              <span className="shrink-0 font-mono text-[10.5px] text-ink-3">{ago(n.at, now)}</span>
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function HelpMenu({ onShortcuts }: { onShortcuts: () => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="hidden size-9 place-items-center rounded-lg text-ink-2 transition-colors hover:bg-paper-2 hover:text-ink sm:grid" aria-label="Help">
        <LifeBuoy className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[232px]">
        <DropdownMenuItem onClick={onShortcuts}>
          <Keyboard /> Keyboard shortcuts
          <span className="ml-auto font-mono text-[11px] text-ink-3">?</span>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => (window.location.href = "mailto:support@feena.dev")}>
          <LifeBuoy /> Contact support
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <div className="flex items-center gap-2 px-2 py-1.5 text-[12px] text-ink-3">
          <span className="size-1.5 rounded-full bg-pass" /> All systems operational
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Shortcuts({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const rows: [string, string[]][] = [
    ["Search and commands", ["⌘", "K"]],
    ["New run", ["N"]],
    ["Go to overview", ["G", "O"]],
    ["Go to runs", ["G", "R"]],
    ["Go to findings", ["G", "F"]],
    ["Go to regression tests", ["G", "T"]],
    ["Go to settings", ["G", "S"]],
    ["Show shortcuts", ["?"]],
  ];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle>Keyboard shortcuts</DialogTitle>
          <DialogDescription>Move around Feena without leaving the keyboard.</DialogDescription>
        </DialogHeader>
        <div className="divide-y divide-line">
          {rows.map(([label, keys]) => (
            <div key={label} className="flex items-center justify-between py-2 text-[13px] text-ink-2">
              {label}
              <span className="flex gap-1">
                {keys.map((k) => (
                  <Kbd key={k}>{k}</Kbd>
                ))}
              </span>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Palette({
  session,
  open,
  onOpenChange,
  onLaunch,
}: {
  session: Session;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onLaunch: () => void;
}) {
  const router = useRouter();
  const now = useNow();
  const { projects, runs } = useWorkspaceData(session);
  const findings = useFindings(session, now);
  const go = (href: string) => {
    onOpenChange(false);
    router.push(href);
  };
  return (
    <CommandDialog open={open} onOpenChange={onOpenChange} className="sm:max-w-[560px]" title="Search Feena" description="Jump to a run, finding, project or action">
      <Command className="rounded-none!">
      <CommandInput placeholder="Search runs, findings, projects, actions…" />
      <CommandList className="max-h-[420px]">
        <CommandEmpty>No results.</CommandEmpty>
        <CommandGroup heading="Actions">
          <CommandItem
            onSelect={() => {
              onOpenChange(false);
              onLaunch();
            }}
          >
            <Play /> Start a new run
            <CommandShortcut>N</CommandShortcut>
          </CommandItem>
          <CommandItem onSelect={() => go("/app/projects/new")}>
            <Plus /> Add a staging app
          </CommandItem>
          <CommandItem onSelect={() => go("/app/settings?tab=members")}>
            <Users /> Invite a teammate
          </CommandItem>
          <CommandItem onSelect={() => go("/app/settings?tab=api")}>
            <KeyRound /> Create an API key
          </CommandItem>
        </CommandGroup>
        <CommandGroup heading="Go to">
          {[
            ["Overview", "/app", LayoutGrid],
            ["Runs", "/app/runs", Activity],
            ["Findings", "/app/findings", Bug],
            ["Regression tests", "/app/tests", FlaskConical],
            ["Integrations", "/app/integrations", Plug],
            ["Settings", "/app/settings", Settings],
            ["Billing", "/app/settings?tab=billing", CreditCard],
          ].map(([label, href, Icon]) => {
            const I = Icon as typeof Settings;
            return (
              <CommandItem key={href as string} onSelect={() => go(href as string)}>
                <I /> {label as string}
              </CommandItem>
            );
          })}
        </CommandGroup>
        {projects.length > 0 && (
          <CommandGroup heading="Projects">
            {projects.map((p) => (
              <CommandItem key={p.id} value={`project ${p.host} ${p.name}`} onSelect={() => go(`/app/projects/${p.id}`)}>
                <span className="grid size-4 place-items-center rounded-[4px] text-[9px] font-bold text-white" style={{ background: p.brand.color }}>
                  {p.brand.name.charAt(0)}
                </span>
                {p.host}
              </CommandItem>
            ))}
          </CommandGroup>
        )}
        {findings.length > 0 && (
          <CommandGroup heading="Findings">
            {findings.slice(0, 12).map((f) => (
              <CommandItem key={f.key} value={`${f.id} ${f.bug.title}`} onSelect={() => go(`/app/findings/${f.id}`)}>
                <Bug />
                <span className="font-mono text-[11px] text-ink-3">{f.id}</span>
                <span className="truncate">{f.bug.title}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}
        {runs.length > 0 && (
          <CommandGroup heading="Runs">
            {runs.slice(0, 8).map((r) => (
              <CommandItem key={r.id} value={`run ${r.number} ${r.host} ${r.triggerLabel}`} onSelect={() => go(`/app/runs/${r.id}`)}>
                <Activity />
                <span>Run #{r.number}</span>
                <span className="truncate text-ink-3">{r.triggerLabel}</span>
                <span className="ml-auto font-mono text-[10.5px] text-ink-3">{ago(r.createdAt, now)}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}
      </CommandList>
      </Command>
    </CommandDialog>
  );
}
