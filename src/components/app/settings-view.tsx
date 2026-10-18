"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, CreditCard, Download, KeyRound, Loader2, MoreHorizontal, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { PLANS, REGIONS } from "@/lib/feena/catalog";
import { ago, date, dateTime, eur } from "@/lib/feena/format";
import { agentMinutes, planRun } from "@/lib/feena/plan";
import { auth, slugify, useNow, useWorkspaceData, workspace as wsActions, type Session } from "@/lib/feena/store";
import type { IntegrationId, PlanId, Role } from "@/lib/feena/types";
import { Avatar, CopyField, PageHeader, Panel, Segmented } from "./bits";
import { download } from "./evidence";
import { Field, Select, TextInput, ToggleRow } from "./form";
import { strength } from "./auth";
import { ConnectDialog, ProviderMarkInline } from "./integrations-bits";

type Tab = "general" | "members" | "billing" | "api" | "security" | "notifications" | "profile";

export function SettingsView({ session }: { session: Session }) {
  const params = useSearchParams();
  const router = useRouter();
  const tab = (params.get("tab") as Tab) || "general";
  const setTab = (t: Tab) => router.replace(`/app/settings${t === "general" ? "" : `?tab=${t}`}`, { scroll: false });
  const owner = session.ws.members.find((m) => m.id === session.user.id)?.role === "Owner";

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" description={`Workspace ${session.ws.name}`} />
      <div className="overflow-x-auto">
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: "general", label: "General" },
            { value: "members", label: "Members", count: session.ws.members.length },
            { value: "billing", label: "Billing" },
            { value: "api", label: "API keys" },
            { value: "security", label: "Security and data" },
            { value: "notifications", label: "Notifications" },
            { value: "profile", label: "Profile" },
          ]}
        />
      </div>
      {tab === "general" && <General session={session} />}
      {tab === "members" && <Members session={session} owner={owner} />}
      {tab === "billing" && <Billing session={session} />}
      {tab === "api" && <ApiKeys session={session} />}
      {tab === "security" && <Security session={session} />}
      {tab === "notifications" && <Notifications session={session} />}
      {tab === "profile" && <Profile session={session} />}
    </div>
  );
}

function General({ session }: { session: Session }) {
  const ws = session.ws;
  const [name, setName] = useState(ws.name);
  const [slug, setSlug] = useState(ws.slug);
  const [region, setRegion] = useState(ws.region);
  const dirty = name !== ws.name || slug !== ws.slug || region !== ws.region;
  return (
    <Panel title="Workspace" description="Shown to everyone in the workspace and in notifications.">
      <div className="grid max-w-[720px] gap-5 sm:grid-cols-2">
        <Field label="Name">
          <TextInput value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="URL" hint={`feena.dev/${slug}`}>
          <TextInput mono value={slug} onChange={(e) => setSlug(slugify(e.target.value))} />
        </Field>
        <Field label="Default region" hint="Where browsers run and evidence is stored. Applies to new runs.">
          <Select value={region} onChange={(e) => setRegion(e.target.value as typeof region)}>
            {Object.entries(REGIONS).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label} ({k})
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Workspace ID">
          <CopyField value={ws.id} />
        </Field>
      </div>
      <div className="mt-6 flex justify-end border-t border-line pt-4">
        <Button
          disabled={!dirty || !name.trim()}
          onClick={() => {
            wsActions.update({ name: name.trim(), slug, region });
            toast.add({ title: "Workspace saved", type: "success" });
          }}
          className="h-9 px-3.5"
        >
          Save changes
        </Button>
      </div>
    </Panel>
  );
}

function Members({ session, owner }: { session: Session; owner: boolean }) {
  const now = useNow();
  const [invite, setInvite] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("Member");
  const emails = email
    .split(/[\s,;]+/)
    .map((e) => e.trim())
    .filter(Boolean);
  const valid = emails.length > 0 && emails.every((e) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e));
  const dup = emails.find((e) => session.ws.members.some((m) => m.email === e.toLowerCase()));

  return (
    <Panel
      title="Members"
      description={session.ws.plan === "team" ? "Unlimited seats on Team." : "Developer includes 1 seat. Invite teammates on Team."}
      actions={
        <Button onClick={() => setInvite(true)} disabled={session.ws.plan !== "team" && session.ws.members.length >= 1} className="h-8 gap-1.5 px-3 text-[12.5px]">
          <Plus className="size-3.5" /> Invite
        </Button>
      }
      bodyClassName="p-0"
    >
      <div className="divide-y divide-line">
        {session.ws.members.map((m) => (
          <div key={m.id} className="flex items-center gap-3 px-5 py-3">
            <Avatar name={m.name} className="size-8 text-[11px]" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[13.5px] font-medium text-ink">
                {m.name} {m.id === session.user.id && <span className="font-normal text-ink-3">(you)</span>}
              </div>
              <div className="truncate text-[12.5px] text-ink-3">{m.email}</div>
            </div>
            {m.status === "invited" ? (
              <span className="rounded-full border border-line bg-paper-2 px-2 py-0.5 text-[11px] text-ink-3">Invited {ago(m.joinedAt, now)}</span>
            ) : (
              <span className="hidden text-[12px] text-ink-3 sm:inline">Joined {date(m.joinedAt)}</span>
            )}
            <span className="w-[72px] text-right text-[12.5px] text-ink-2">{m.role}</span>
            {owner && m.id !== session.user.id ? (
              <DropdownMenu>
                <DropdownMenuTrigger className="grid size-8 place-items-center rounded-md text-ink-3 hover:bg-paper-2 hover:text-ink" aria-label="Member actions">
                  <MoreHorizontal className="size-4" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-[200px]">
                  {(["Admin", "Member"] as Role[]).map((r) => (
                    <DropdownMenuItem key={r} onClick={() => wsActions.setRole(m.id, r)}>
                      Make {r.toLowerCase()} {m.role === r && <Check className="ml-auto" />}
                    </DropdownMenuItem>
                  ))}
                  {m.status === "invited" && <DropdownMenuItem onClick={() => toast.add({ title: `Invitation resent to ${m.email}`, type: "success" })}>Resend invitation</DropdownMenuItem>}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onClick={() => wsActions.remove(m.id)}>
                    <Trash2 /> {m.status === "invited" ? "Revoke invitation" : "Remove from workspace"}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <span className="w-8" />
            )}
          </div>
        ))}
      </div>
      <Dialog open={invite} onOpenChange={setInvite}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>Invite to {session.ws.name}</DialogTitle>
            <DialogDescription>They’ll get an email with a link that’s valid for 7 days.</DialogDescription>
          </DialogHeader>
          <Field label="Email addresses" hint="Separate several with commas." error={dup ? `${dup} is already in this workspace` : undefined}>
            <TextInput value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ana@company.com, kenji@company.com" autoFocus />
          </Field>
          <Field label="Role">
            <Select value={role} onChange={(e) => setRole(e.target.value as Role)}>
              <option value="Admin">Admin · manage projects, billing and members</option>
              <option value="Member">Member · run, triage and export tests</option>
            </Select>
          </Field>
          <DialogFooter>
            <Button variant="outline" onClick={() => setInvite(false)} className="h-9 bg-card px-3">
              Cancel
            </Button>
            <Button
              disabled={!valid || Boolean(dup)}
              onClick={() => {
                emails.forEach((e) => wsActions.invite(e, role));
                toast.add({ title: `Invited ${emails.length === 1 ? emails[0] : `${emails.length} people`}`, type: "success" });
                setEmail("");
                setInvite(false);
              }}
              className="h-9 px-3"
            >
              Send invite{emails.length > 1 ? "s" : ""}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Panel>
  );
}

function luhn(num: string) {
  const d = num.replace(/\D/g, "");
  let sum = 0;
  for (let i = 0; i < d.length; i++) {
    let n = Number(d[d.length - 1 - i]);
    if (i % 2) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
  }
  return d.length >= 13 && sum % 10 === 0;
}

function brandOf(num: string) {
  const d = num.replace(/\D/g, "");
  if (/^4/.test(d)) return "Visa";
  if (/^(5[1-5]|2[2-7])/.test(d)) return "Mastercard";
  if (/^3[47]/.test(d)) return "Amex";
  return "Card";
}

function Billing({ session }: { session: Session }) {
  const now = useNow();
  const ws = session.ws;
  const { runs, projects } = useWorkspaceData(session);
  const plan = PLANS[ws.plan];
  const [change, setChange] = useState<PlanId | null>(null);
  const [card, setCard] = useState(false);
  const [num, setNum] = useState("");
  const [exp, setExp] = useState("");
  const [cvc, setCvc] = useState("");
  const [holder, setHolder] = useState(session.user.name);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const trialDays = Math.ceil((ws.trialEndsAt - now) / 86400000);

  const monthStart = new Date(new Date(now).getFullYear(), new Date(now).getMonth(), 1).getTime();
  const daily = useMemo(() => {
    const days = new Date(new Date(now).getFullYear(), new Date(now).getMonth() + 1, 0).getDate();
    const arr = Array.from({ length: days }, () => 0);
    for (const r of runs) {
      if (r.createdAt < monthStart) continue;
      const d = new Date(r.createdAt).getDate() - 1;
      arr[d] += agentMinutes(planRun(r), Math.min(now, r.canceledAt ?? Infinity) - r.createdAt);
    }
    return arr;
  }, [runs, monthStart, now]);
  const used = daily.reduce((a, b) => a + b, 0);
  const max = Math.max(...daily, 1);
  const today = new Date(now).getDate() - 1;

  const expOk = /^(0[1-9]|1[0-2])\/\d{2}$/.test(exp);
  const cardOk = luhn(num) && expOk && /^\d{3,4}$/.test(cvc) && holder.trim();

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <Panel title="Plan">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[22px] font-semibold tracking-tight text-ink">{plan.name}</span>
                {trialDays > 0 && <span className="rounded-full bg-signal-soft px-2 py-0.5 text-[11px] font-medium text-signal">Trial · {trialDays} days left</span>}
              </div>
              <div className="mt-1 text-[13px] text-ink-3">
                {eur(plan.price)} / month · {plan.maxAgents} agents per run · {plan.minutes.toLocaleString("en-US")} agent-minutes
              </div>
            </div>
            <Button variant="outline" onClick={() => setChange(ws.plan === "team" ? "developer" : "team")} className="h-8 shrink-0 bg-card px-3 text-[12.5px]">
              {ws.plan === "team" ? "Change plan" : "Upgrade to Team"}
            </Button>
          </div>
          <ul className="mt-5 grid gap-2 sm:grid-cols-2">
            {plan.features.map((f) => (
              <li key={f} className="flex items-center gap-2 text-[12.5px] text-ink-2">
                <Check className="size-3.5 text-pass" /> {f}
              </li>
            ))}
          </ul>
          {trialDays > 0 && (
            <p className="mt-5 rounded-lg bg-paper-2/60 px-3.5 py-2.5 text-[12.5px] text-ink-2">
              {ws.card ? `Your card will be charged ${eur(plan.price)} on ${date(ws.trialEndsAt)}.` : `Add a card before ${date(ws.trialEndsAt)} to keep your runs, evidence and tests.`}
            </p>
          )}
        </Panel>
        <Panel title="Payment method">
          {ws.card ? (
            <div className="flex items-center gap-3 rounded-lg border border-line bg-paper/50 p-3.5">
              <span className="grid h-8 w-11 place-items-center rounded-md bg-ink font-mono text-[10px] font-bold text-paper">{ws.card.brand.toUpperCase().slice(0, 4)}</span>
              <div className="min-w-0 flex-1">
                <div className="text-[13.5px] font-medium text-ink">
                  {ws.card.brand} •••• {ws.card.last4}
                </div>
                <div className="text-[12px] text-ink-3">
                  Expires {ws.card.exp} · {ws.card.name}
                </div>
              </div>
              <Button variant="ghost" onClick={() => setCard(true)} className="h-8 px-2.5 text-[12.5px]">
                Replace
              </Button>
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-line-strong p-5 text-center">
              <CreditCard className="mx-auto size-5 text-ink-3" />
              <p className="mt-2 text-[13px] text-ink-3">No card on file.</p>
              <Button onClick={() => setCard(true)} className="mt-3 h-8 px-3 text-[12.5px]">
                Add card
              </Button>
            </div>
          )}
          <p className="mt-3 flex items-center gap-1.5 text-[11.5px] text-ink-3">
            <ShieldCheck className="size-3.5" /> Card details are tokenized by our payment processor. Feena never stores the number.
          </p>
        </Panel>
      </div>

      <Panel title="Usage this month" description={`${Math.round(used).toLocaleString("en-US")} of ${plan.minutes.toLocaleString("en-US")} agent-minutes · ${projects.length} of ${plan.projects} apps`}>
        <div className="flex h-[120px] items-end gap-[2px]">
          {daily.map((v, i) => (
            <div key={i} className="group relative flex h-full flex-1 items-end" title={`Day ${i + 1}: ${v.toFixed(1)} agent-minutes`}>
              <div className={cn("w-full rounded-t-[3px]", i === today ? "bg-signal" : i > today ? "bg-paper-3" : "bg-ink/80")} style={{ height: i > today ? 2 : Math.max(2, (v / max) * 110) }} />
            </div>
          ))}
        </div>
        <div className="mt-2 flex justify-between font-mono text-[10.5px] text-ink-3">
          <span>{date(monthStart)}</span>
          <span>today</span>
        </div>
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-paper-3">
          <div className="h-full rounded-full bg-ink" style={{ width: `${Math.min(100, (used / plan.minutes) * 100)}%` }} />
        </div>
      </Panel>

      <Panel title="Invoices" bodyClassName="p-0">
        {ws.invoices.length === 0 ? (
          <div className="px-5 py-10 text-center text-[13px] text-ink-3">No invoices yet. Your first one arrives when the trial ends.</div>
        ) : (
          ws.invoices.map((inv) => (
            <div key={inv.id} className="flex items-center gap-4 border-b border-line/70 px-5 py-3 text-[13px] last:border-0">
              <span className="w-[110px] text-ink">{date(inv.date)}</span>
              <span className="min-w-0 flex-1 truncate text-ink-3">{inv.period}</span>
              <span className="font-mono text-ink">{eur(inv.amount)}</span>
              <span className="rounded-full bg-pass/10 px-2 py-px text-[11px] text-pass">Paid</span>
              <button
                onClick={() =>
                  download(
                    `feena-invoice-${inv.id}.txt`,
                    `Feena, Inc.\nInvoice ${inv.id}\nDate: ${date(inv.date)}\nBilled to: ${ws.name}\n\n${inv.period}    ${eur(inv.amount)}\nVAT (reverse charge)    €0.00\nTotal    ${eur(inv.amount)}\n\nPaid with ${ws.card?.brand ?? "card"} •••• ${ws.card?.last4 ?? "----"}\n`,
                  )
                }
                className="grid size-8 place-items-center rounded-md text-ink-3 hover:bg-paper-2 hover:text-ink"
                aria-label="Download invoice"
              >
                <Download className="size-4" />
              </button>
            </div>
          ))
        )}
      </Panel>

      <Dialog open={change !== null} onOpenChange={(v) => !v && setChange(null)}>
        <DialogContent className="sm:max-w-[620px]">
          <DialogHeader>
            <DialogTitle>Choose a plan</DialogTitle>
            <DialogDescription>Changes apply immediately. Upgrades are prorated for the rest of the month.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            {(["developer", "team"] as PlanId[]).map((id) => {
              const p = PLANS[id];
              const on = change === id;
              return (
                <button
                  key={id}
                  onClick={() => setChange(id)}
                  className={cn("rounded-xl border bg-card p-4 text-left transition-[border-color,box-shadow]", on ? "border-ink shadow-[0_0_0_1px_var(--ink)]" : "border-line hover:border-line-strong")}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[14px] font-medium text-ink">{p.name}</span>
                    {ws.plan === id && <span className="text-[11px] text-ink-3">Current</span>}
                  </div>
                  <div className="mt-1 text-[22px] font-semibold tracking-tight text-ink">
                    {eur(p.price)}
                    <span className="text-[12px] font-normal text-ink-3"> / month</span>
                  </div>
                  <ul className="mt-3 space-y-1.5">
                    {p.features.slice(0, 5).map((f) => (
                      <li key={f} className="flex items-center gap-2 text-[12px] text-ink-2">
                        <Check className="size-3 text-pass" /> {f}
                      </li>
                    ))}
                  </ul>
                </button>
              );
            })}
          </div>
          {change === "developer" && ws.plan === "team" && projects.length > 1 && (
            <p className="rounded-lg border border-warn/30 bg-warn/[0.06] px-3.5 py-2.5 text-[12.5px] text-ink-2">Developer includes 1 app. Delete {projects.length - 1} before downgrading.</p>
          )}
          <p className="text-[12px] text-ink-3">Need more than 100 agents, SAML or a DPA? Email sales@feena.dev for a custom plan.</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setChange(null)} className="h-9 bg-card px-3">
              Cancel
            </Button>
            <Button
              disabled={!change || change === ws.plan || (change === "developer" && projects.length > 1)}
              onClick={() => {
                wsActions.setPlan(change!);
                toast.add({ title: `Switched to ${PLANS[change!].name}`, type: "success" });
                setChange(null);
              }}
              className="h-9 px-3"
            >
              {change && change !== ws.plan ? `Switch to ${PLANS[change].name}` : "Current plan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={card} onOpenChange={setCard}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>{ws.card ? "Replace card" : "Add a card"}</DialogTitle>
            <DialogDescription>You won’t be charged until your trial ends.</DialogDescription>
          </DialogHeader>
          <form
            className="space-y-3"
            onSubmit={async (e) => {
              e.preventDefault();
              setErr(null);
              if (!luhn(num)) return setErr("That card number isn't valid.");
              if (!expOk) return setErr("Use MM/YY for the expiry date.");
              setSaving(true);
              await new Promise((r) => setTimeout(r, 1100));
              wsActions.setCard({ brand: brandOf(num), last4: num.replace(/\D/g, "").slice(-4), exp, name: holder.trim() });
              setSaving(false);
              setCard(false);
              setNum("");
              setExp("");
              setCvc("");
              toast.add({ title: "Card saved", type: "success" });
            }}
          >
            <Field label="Card number" error={err ?? undefined}>
              <TextInput
                inputMode="numeric"
                autoComplete="cc-number"
                value={num}
                onChange={(e) =>
                  setNum(
                    e.target.value
                      .replace(/\D/g, "")
                      .slice(0, 16)
                      .replace(/(\d{4})(?=\d)/g, "$1 "),
                  )
                }
                placeholder="1234 1234 1234 1234"
                mono
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Expiry">
                <TextInput
                  autoComplete="cc-exp"
                  value={exp}
                  onChange={(e) => {
                    const d = e.target.value.replace(/\D/g, "").slice(0, 4);
                    setExp(d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d);
                  }}
                  placeholder="MM/YY"
                  mono
                />
              </Field>
              <Field label="CVC">
                <TextInput autoComplete="cc-csc" value={cvc} onChange={(e) => setCvc(e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="123" mono />
              </Field>
            </div>
            <Field label="Name on card">
              <TextInput autoComplete="cc-name" value={holder} onChange={(e) => setHolder(e.target.value)} />
            </Field>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setCard(false)} className="h-9 bg-card px-3">
                Cancel
              </Button>
              <Button type="submit" disabled={!cardOk || saving} className="h-9 gap-1.5 px-3">
                {saving && <Loader2 className="size-3.5 animate-spin" />} Save card
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ApiKeys({ session }: { session: Session }) {
  const now = useNow();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [secret, setSecret] = useState<string | null>(null);
  const keys = session.ws.apiKeys;
  return (
    <Panel
      title="API keys"
      description="Start runs from CI, read findings and fetch evidence with the REST API."
      actions={
        <Button onClick={() => setOpen(true)} className="h-8 gap-1.5 px-3 text-[12.5px]">
          <KeyRound className="size-3.5" /> Create key
        </Button>
      }
      bodyClassName="p-0"
    >
      {keys.length === 0 && <div className="px-5 py-10 text-center text-[13px] text-ink-3">No API keys yet.</div>}
      {keys.map((k) => (
        <div key={k.id} className={cn("flex items-center gap-4 border-b border-line/70 px-5 py-3 last:border-0", k.revokedAt && "opacity-50")}>
          <div className="min-w-0 flex-1">
            <div className="text-[13.5px] font-medium text-ink">{k.name}</div>
            <div className="mt-0.5 font-mono text-[11.5px] text-ink-3">{k.prefix}••••••••••••••••</div>
          </div>
          <div className="hidden text-right text-[12px] text-ink-3 sm:block">
            <div>Created {date(k.createdAt)}</div>
            <div>{k.revokedAt ? `Revoked ${ago(k.revokedAt, now)}` : k.lastUsedAt ? `Last used ${ago(k.lastUsedAt, now)}` : "Never used"}</div>
          </div>
          {!k.revokedAt && (
            <Button variant="ghost" onClick={() => wsActions.revokeKey(k.id)} className="h-8 px-2.5 text-[12.5px] text-ink-3 hover:text-fail">
              Revoke
            </Button>
          )}
        </div>
      ))}
      <Dialog
        open={open}
        onOpenChange={(v) => {
          setOpen(v);
          if (!v) setTimeout(() => setSecret(null), 200);
        }}
      >
        <DialogContent className="sm:max-w-[460px]">
          {secret ? (
            <>
              <DialogHeader>
                <DialogTitle>Copy your new key</DialogTitle>
                <DialogDescription>This is the only time it’s shown. Store it as a secret in your CI.</DialogDescription>
              </DialogHeader>
              <CopyField value={secret} />
              <DialogFooter>
                <Button onClick={() => setOpen(false)} className="h-9 px-3">
                  Done
                </Button>
              </DialogFooter>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>Create an API key</DialogTitle>
                <DialogDescription>Keys have full access to this workspace. Name it after where it will live.</DialogDescription>
              </DialogHeader>
              <Field label="Name">
                <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="GitHub Actions" autoFocus />
              </Field>
              <DialogFooter>
                <Button variant="outline" onClick={() => setOpen(false)} className="h-9 bg-card px-3">
                  Cancel
                </Button>
                <Button
                  disabled={!name.trim()}
                  onClick={() => {
                    setSecret(wsActions.createKey(name.trim()));
                    setName("");
                  }}
                  className="h-9 px-3"
                >
                  Create key
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </Panel>
  );
}

function Security({ session }: { session: Session }) {
  const now = useNow();
  const ws = session.ws;
  const max = PLANS[ws.plan].retention;
  return (
    <div className="space-y-6">
      <Panel title="Evidence retention" description="Recordings, screenshots, console and network logs are deleted after this period. Findings and tests are kept.">
        <div className="flex flex-wrap gap-1.5">
          {[7, 30, 90].map((d) => (
            <button
              key={d}
              disabled={d > max}
              onClick={() => {
                wsActions.update({ retentionDays: d });
                toast.add({ title: `Evidence kept for ${d} days`, type: "success" });
              }}
              className={cn(
                "h-9 rounded-lg border px-3.5 text-[13px] transition-colors disabled:cursor-not-allowed disabled:opacity-40",
                ws.retentionDays === d ? "border-ink bg-ink text-paper" : "border-line-strong bg-card text-ink-2 hover:border-ink-3",
              )}
            >
              {d} days
            </button>
          ))}
        </div>
        {max < 90 && <p className="mt-3 text-[12.5px] text-ink-3">Longer retention is available on Team.</p>}
      </Panel>
      <Panel title="How agents reach your app">
        <ul className="space-y-3 text-[13px] leading-relaxed text-ink-2">
          {[
            "Every agent gets its own isolated, ephemeral headless browser. Nothing is shared between sessions and the container is destroyed when the run ends.",
            "Traffic leaves from fixed egress IPs per region and carries X-Feena-Run and X-Feena-Agent headers.",
            "Test credentials are encrypted with AES-256 and only decrypted inside the run sandbox. They are masked in logs, screenshots and exported tests.",
            "Customer data is never used to train models.",
          ].map((t) => (
            <li key={t} className="flex gap-2.5">
              <Check className="mt-0.5 size-4 shrink-0 text-pass" /> {t}
            </li>
          ))}
        </ul>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {Object.entries(REGIONS).map(([k, r]) => (
            <div key={k} className="rounded-lg border border-line bg-paper/50 p-3.5">
              <div className="text-[12.5px] font-medium text-ink">
                {r.label} <span className="font-mono text-[11px] text-ink-3">{k}</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1">
                {r.ips.map((ip) => (
                  <span key={ip} className="rounded border border-line bg-card px-1.5 py-0.5 font-mono text-[11px] text-ink-2">
                    {ip}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Panel>
      <Panel title="Audit log" description="Who changed what in this workspace." bodyClassName="p-0">
        <div className="max-h-[360px] overflow-y-auto">
          {ws.audit.map((e) => (
            <div key={e.id} className="flex items-center gap-4 border-b border-line/70 px-5 py-2.5 text-[12.5px] last:border-0">
              <span className="w-[120px] shrink-0 font-mono text-[11px] text-ink-3">{dateTime(e.at)}</span>
              <span className="min-w-0 flex-1 truncate text-ink-2">
                <span className="text-ink">{e.actor}</span> · {e.action}
                {e.target && <span className="font-mono text-[11.5px] text-ink-3"> {e.target}</span>}
              </span>
              <span className="hidden shrink-0 text-[11px] text-ink-3 sm:inline">{ago(e.at, now)}</span>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

function Notifications({ session }: { session: Session }) {
  const n = session.ws.notify;
  const slack = session.ws.integrations.slack;
  return (
    <Panel title="Notifications" description="Where Feena tells you about finished runs and new findings.">
      <div className="max-w-[640px] divide-y divide-line">
        <ToggleRow title="Email me when a run finds something" body="One email per run with new findings, not one per agent." checked={n.email} onChange={(v) => wsActions.update({ notify: { ...n, email: v } })} />
        <ToggleRow
          title="Post to Slack"
          body={slack?.connected ? `New findings go to ${slack.account}.` : "Connect Slack under Integrations first."}
          checked={n.slack && Boolean(slack?.connected)}
          disabled={!slack?.connected}
          onChange={(v) => wsActions.update({ notify: { ...n, slack: v } })}
        />
        <ToggleRow title="Weekly digest" body="Monday summary of runs, findings, fixes and test health." checked={n.digest} onChange={(v) => wsActions.update({ notify: { ...n, digest: v } })} />
      </div>
    </Panel>
  );
}

function Profile({ session }: { session: Session }) {
  const router = useRouter();
  const [name, setName] = useState(session.user.name);
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  return (
    <div className="space-y-6">
      <Panel title="Profile">
        <div className="grid max-w-[640px] gap-5 sm:grid-cols-2">
          <Field label="Name">
            <TextInput value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Email" hint="Contact support to change your login email.">
            <TextInput value={session.user.email} disabled />
          </Field>
        </div>
        <div className="mt-5 flex justify-end">
          <Button
            disabled={!name.trim() || name === session.user.name}
            onClick={() => {
              auth.updateProfile(name.trim());
              toast.add({ title: "Profile updated", type: "success" });
            }}
            className="h-9 px-3.5"
          >
            Save
          </Button>
        </div>
      </Panel>
      <Panel title="Password">
        <form
          className="grid max-w-[640px] gap-5 sm:grid-cols-2"
          onSubmit={async (e) => {
            e.preventDefault();
            setErr(null);
            if (next.length < 12) return setErr("Use at least 12 characters.");
            setSaving(true);
            try {
              await auth.changePassword(cur, next);
              setCur("");
              setNext("");
              toast.add({ title: "Password changed", type: "success" });
            } catch (x) {
              setErr((x as Error).message);
            }
            setSaving(false);
          }}
        >
          <Field label="Current password">
            <TextInput type="password" autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} />
          </Field>
          <Field label="New password" error={err ?? undefined} hint={next ? ["Too short", "Weak", "Fair", "Good", "Strong"][strength(next)] : "At least 12 characters"}>
            <TextInput type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
          </Field>
          <div className="sm:col-span-2 flex justify-end">
            <Button type="submit" disabled={!cur || !next || saving} className="h-9 px-3.5">
              Change password
            </Button>
          </div>
        </form>
      </Panel>
      <Panel title="Session">
        <div className="flex items-center justify-between gap-4">
          <p className="text-[13px] text-ink-3">Signed in as {session.user.email}.</p>
          <Button
            variant="outline"
            onClick={() => {
              auth.logout();
              router.push("/login");
            }}
            className="h-9 bg-card px-3"
          >
            Sign out
          </Button>
        </div>
      </Panel>
    </div>
  );
}

/* ——— Integrations page ——— */

const INTEGRATIONS: { id: IntegrationId; name: string; body: string; account: (slug: string, ws: string) => string; scopes: string[] }[] = [
  { id: "github", name: "GitHub", body: "Check runs on pull requests, and block merges when a critical journey fails.", account: (s) => `${s}/web`, scopes: ["Read repository metadata", "Write check runs", "Read pull requests"] },
  { id: "greptile", name: "Greptile", body: "Review hints from recent PRs point agents at the journeys a change puts at risk.", account: (s) => `${s}/web`, scopes: ["Read pull request reviews", "Read repository metadata"] },
  { id: "slack", name: "Slack", body: "New findings and finished runs in a channel, with the recording attached.", account: () => "#qa-alerts", scopes: ["Post messages to one channel"] },
  { id: "linear", name: "Linear", body: "Create issues from findings with steps, evidence and the generated test.", account: (_, w) => `${w} · ${w.slice(0, 3).toUpperCase()}`, scopes: ["Create and update issues", "Read teams"] },
  { id: "jira", name: "Jira", body: "Create tickets in any project, with severity mapped to priority.", account: (s) => `${s}.atlassian.net`, scopes: ["Create and update issues", "Read projects"] },
  { id: "pagerduty", name: "PagerDuty", body: "Page on-call when a P0 is confirmed on a production run.", account: () => "QA on-call", scopes: ["Trigger incidents on one service"] },
];

export function IntegrationsView({ session }: { session: Session }) {
  const [connect, setConnect] = useState<(typeof INTEGRATIONS)[number] | null>(null);
  const now = useNow();
  return (
    <div className="space-y-6">
      <PageHeader title="Integrations" description="Send findings where your team already works, and start runs from the tools you ship with." />
      <div className="grid gap-3 md:grid-cols-2">
        {INTEGRATIONS.map((i) => {
          const s = session.ws.integrations[i.id];
          return (
            <div key={i.id} className="flex flex-col rounded-xl border border-line bg-card p-5">
              <div className="flex items-start gap-3">
                <ProviderMarkInline id={i.id} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[14px] font-medium text-ink">{i.name}</span>
                    {s?.connected && <span className="rounded-full bg-pass/10 px-2 py-px text-[11px] text-pass">Connected</span>}
                  </div>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-ink-3">{i.body}</p>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3.5">
                <span className="truncate font-mono text-[11.5px] text-ink-3">{s?.connected ? `${s.account} · ${s.connectedAt ? ago(s.connectedAt, now) : ""}` : "Not connected"}</span>
                {s?.connected ? (
                  <Button variant="ghost" onClick={() => wsActions.disconnect(i.id)} className="h-8 px-2.5 text-[12.5px] text-ink-3 hover:text-fail">
                    Disconnect
                  </Button>
                ) : (
                  <Button variant="outline" onClick={() => setConnect(i)} className="h-8 bg-card px-3 text-[12.5px]">
                    Connect
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {connect && (
        <ConnectDialog
          open
          onOpenChange={(v) => !v && setConnect(null)}
          name={connect.name}
          account={connect.account(session.ws.slug, session.ws.name)}
          scopes={connect.scopes}
          onConnect={(acct) => {
            wsActions.connect(connect.id, acct);
            toast.add({ title: `${connect.name} connected`, type: "success" });
          }}
        />
      )}
    </div>
  );
}
