"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Eye, EyeOff } from "lucide-react";
import { Scaled } from "@/components/site/helix";
import { cn } from "@/lib/utils";
import type { AgentState } from "@/lib/feena/plan";
import type { FindingStatus, RunPhase, ScreenSpec, Severity } from "@/lib/feena/types";
import { TargetScreen, type Brand } from "./target-screen";

export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  eyebrow?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="min-w-0">
        {eyebrow && <div className="mb-2 flex items-center gap-2 font-mono text-[11px] text-ink-3">{eyebrow}</div>}
        <h1 className="text-[24px] leading-tight font-semibold tracking-[-0.035em] text-ink text-balance">{title}</h1>
        {description && <p className="mt-1.5 max-w-[64ch] text-[14px] leading-relaxed text-ink-3 text-pretty">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({
  title,
  description,
  actions,
  children,
  className,
  bodyClassName,
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn("min-w-0 rounded-xl border border-line bg-card", className)}>
      {(title || actions) && (
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-3.5">
          <div className="min-w-0">
            {title && <h2 className="text-[14px] font-medium tracking-[-0.01em] text-ink">{title}</h2>}
            {description && <p className="mt-0.5 text-[12.5px] text-ink-3">{description}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className={cn("p-5", bodyClassName)}>{children}</div>
    </section>
  );
}

export function Stat({
  label,
  value,
  sub,
  tone,
  className,
}: {
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  tone?: "signal" | "fail" | "pass" | "warn";
  className?: string;
}) {
  return (
    <div className={cn("min-w-0 rounded-xl border border-line bg-card px-4 py-3.5", className)}>
      <div className="eyebrow truncate text-ink-3">{label}</div>
      <div
        className={cn(
          "mt-1.5 text-[24px] leading-none font-semibold tracking-[-0.03em] tabular-nums",
          tone === "signal" ? "text-signal" : tone === "fail" ? "text-fail" : tone === "pass" ? "text-pass" : tone === "warn" ? "text-warn" : "text-ink",
        )}
      >
        {value}
      </div>
      {sub && <div className="mt-1.5 truncate text-[12px] text-ink-3">{sub}</div>}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  body,
  action,
  className,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  body?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center rounded-xl border border-dashed border-line-strong px-6 py-14 text-center", className)}>
      <div className="grid size-10 place-items-center rounded-xl border border-line bg-card text-ink-3">
        <Icon className="size-4.5" />
      </div>
      <div className="mt-4 text-[15px] font-medium tracking-tight text-ink">{title}</div>
      {body && <p className="mt-1.5 max-w-[46ch] text-[13.5px] leading-relaxed text-ink-3">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Kbd({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <kbd className={cn("inline-flex h-5 min-w-5 items-center justify-center rounded border border-line bg-card px-1 font-mono text-[10px] text-ink-3", className)}>
      {children}
    </kbd>
  );
}

export function LiveDot({ className, tone = "signal" }: { className?: string; tone?: "signal" | "fail" | "pass" | "warn" }) {
  const c = { signal: "bg-signal", fail: "bg-fail", pass: "bg-pass", warn: "bg-warn" }[tone];
  return (
    <span className={cn("relative flex size-2 shrink-0", className)}>
      <span className={cn("absolute inline-flex size-full animate-ping rounded-full opacity-50", c)} />
      <span className={cn("relative inline-flex size-2 rounded-full", c)} />
    </span>
  );
}

const PHASE: Record<RunPhase, { label: string; cls: string; live?: boolean }> = {
  queued: { label: "Queued", cls: "border-line-strong text-ink-2 bg-paper-2", live: true },
  provisioning: { label: "Provisioning", cls: "border-signal/25 text-signal bg-signal-soft", live: true },
  running: { label: "Running", cls: "border-signal/25 text-signal bg-signal-soft", live: true },
  confirming: { label: "Confirming", cls: "border-signal/25 text-signal bg-signal-soft", live: true },
  completed: { label: "Completed", cls: "border-line text-ink-2 bg-card" },
  canceled: { label: "Canceled", cls: "border-line text-ink-3 bg-paper-2" },
};

export function PhaseBadge({ phase, findings, className }: { phase: RunPhase; findings?: number; className?: string }) {
  const p = PHASE[phase];
  const failed = phase === "completed" && findings;
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.5 rounded-full border px-2.5 text-[11.5px] font-medium whitespace-nowrap",
        failed ? "border-fail/25 bg-fail/[0.07] text-fail" : phase === "completed" ? "border-pass/25 bg-pass/[0.07] text-pass" : p.cls,
        className,
      )}
    >
      {p.live ? <LiveDot className="size-1.5 [&>span]:size-1.5" /> : <span className={cn("size-1.5 rounded-full", failed ? "bg-fail" : phase === "completed" ? "bg-pass" : "bg-ink-3")} />}
      {phase === "completed" ? (findings ? `${findings} finding${findings === 1 ? "" : "s"}` : "Passed") : p.label}
    </span>
  );
}

export const AGENT_TONE: Record<AgentState, { label: string; dot: string; text: string; ring: string }> = {
  booting: { label: "Booting", dot: "bg-line-strong", text: "text-ink-3", ring: "border-line" },
  running: { label: "Running", dot: "bg-signal", text: "text-signal", ring: "border-signal/40" },
  pass: { label: "Passed", dot: "bg-pass", text: "text-pass", ring: "border-line" },
  fail: { label: "Failed", dot: "bg-fail", text: "text-fail", ring: "border-fail/50" },
  blocked: { label: "Blocked", dot: "bg-warn", text: "text-warn", ring: "border-warn/50" },
  canceled: { label: "Canceled", dot: "bg-ink-3", text: "text-ink-3", ring: "border-line" },
};

export function AgentBadge({ state, className }: { state: AgentState; className?: string }) {
  const t = AGENT_TONE[state];
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-[11.5px] font-medium", t.text, className)}>
      {state === "running" ? <LiveDot className="size-1.5 [&>span]:size-1.5" /> : <span className={cn("size-1.5 rounded-full", t.dot)} />}
      {t.label}
    </span>
  );
}

export function SeverityBadge({ severity, className }: { severity: Severity; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center rounded px-1.5 font-mono text-[10.5px] font-medium",
        severity === "P0" && "bg-fail text-white",
        severity === "P1" && "bg-fail/10 text-fail",
        severity === "P2" && "bg-warn/12 text-warn",
        severity === "P3" && "bg-paper-3 text-ink-3",
        className,
      )}
    >
      {severity}
    </span>
  );
}

const FS: Record<FindingStatus, { label: string; cls: string }> = {
  needs_review: { label: "Needs review", cls: "border-signal/25 bg-signal-soft text-signal" },
  confirmed: { label: "Confirmed", cls: "border-fail/25 bg-fail/[0.07] text-fail" },
  dismissed: { label: "Dismissed", cls: "border-line bg-paper-2 text-ink-3" },
  fixed: { label: "Fixed", cls: "border-pass/25 bg-pass/[0.07] text-pass" },
};

export function FindingStatusBadge({ status, className }: { status: FindingStatus; className?: string }) {
  const s = FS[status];
  return <span className={cn("inline-flex h-6 items-center rounded-full border px-2.5 text-[11.5px] font-medium whitespace-nowrap", s.cls, className)}>{s.label}</span>;
}

export function CopyButton({ value, className, label }: { value: string; className?: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(t);
  }, [copied]);
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard?.writeText(value).then(() => setCopied(true)).catch(() => setCopied(true));
      }}
      className={cn("inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2 text-[12px] text-ink-3 transition-colors hover:bg-paper-2 hover:text-ink", className)}
      aria-label={label ?? "Copy"}
    >
      {copied ? <Check className="size-3.5 text-pass" /> : <Copy className="size-3.5" />}
      {label && <span>{copied ? "Copied" : label}</span>}
    </button>
  );
}

export function CopyField({ value, secret, className, mono = true }: { value: string; secret?: boolean; className?: string; mono?: boolean }) {
  const [show, setShow] = useState(!secret);
  return (
    <div className={cn("flex h-9 min-w-0 items-center gap-1 rounded-lg border border-line bg-paper/60 pr-1 pl-3", className)}>
      <span className={cn("min-w-0 flex-1 truncate text-[12.5px] text-ink-2", mono && "font-mono text-[12px]")}>
        {show ? value : "•".repeat(Math.min(value.length, 28))}
      </span>
      {secret && (
        <button type="button" onClick={() => setShow((v) => !v)} className="grid size-7 place-items-center rounded-md text-ink-3 hover:bg-paper-2 hover:text-ink" aria-label={show ? "Hide" : "Reveal"}>
          {show ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
        </button>
      )}
      <CopyButton value={value} className="size-7 justify-center px-0" />
    </div>
  );
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: React.ReactNode; count?: number }[];
  className?: string;
}) {
  return (
    <div className={cn("inline-flex h-8 items-center gap-0.5 rounded-lg border border-line bg-paper-2/60 p-0.5", className)} role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "inline-flex h-full items-center gap-1.5 rounded-md px-2.5 text-[12.5px] whitespace-nowrap transition-colors",
            value === o.value ? "bg-card font-medium text-ink shadow-[0_1px_2px_rgba(21,19,15,.08)]" : "text-ink-3 hover:text-ink",
          )}
        >
          {o.label}
          {o.count !== undefined && <span className={cn("font-mono text-[10.5px]", value === o.value ? "text-ink-3" : "text-ink-3/70")}>{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

/* A screenshot of the customer's app, scaled to its container. */
export function Shot({ spec, brand, className }: { spec: ScreenSpec; brand: Brand; className?: string }) {
  if (spec.mobile) {
    return (
      <div className={cn("flex h-full w-full items-center justify-center bg-paper-2/60", className)}>
        <div className="h-full max-h-full overflow-hidden rounded-[10px] border border-line-strong bg-white" style={{ aspectRatio: "390 / 780" }}>
          <Scaled width={390} height={780}>
            <TargetScreen spec={spec} brand={brand} />
          </Scaled>
        </div>
      </div>
    );
  }
  return (
    <div className={cn("bg-white", className)}>
      <Scaled width={1024} height={640}>
        <TargetScreen spec={spec} brand={brand} />
      </Scaled>
    </div>
  );
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  const palette = ["#e8b4a0", "#a8c5e8", "#c8b8e8", "#b8dcc0", "#f0d49a", "#d6c4b0"];
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const initials = name
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
  return (
    <span
      className={cn("grid size-6 shrink-0 place-items-center rounded-full text-[9.5px] font-semibold text-black/60", className)}
      style={{ background: palette[h % palette.length] }}
    >
      {initials}
    </span>
  );
}
