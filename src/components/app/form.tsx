"use client";

import { forwardRef } from "react";
import { Check } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

export const inputCls =
  "h-10 w-full min-w-0 rounded-lg border border-line-strong bg-card px-3 text-[14px] text-ink outline-none transition-[border-color,box-shadow] placeholder:text-ink-3/70 focus:border-signal focus:ring-3 focus:ring-signal/15 disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-fail aria-invalid:ring-3 aria-invalid:ring-fail/15";

export const TextInput = forwardRef<HTMLInputElement, React.ComponentProps<"input"> & { mono?: boolean }>(function TextInput(
  { className, mono, ...props },
  ref,
) {
  return <input ref={ref} className={cn(inputCls, mono && "font-mono text-[13px]", className)} {...props} />;
});

export function TextArea({ className, ...props }: React.ComponentProps<"textarea">) {
  return <textarea className={cn(inputCls, "h-auto min-h-[88px] resize-y py-2.5 leading-relaxed", className)} {...props} />;
}

export function Select({ className, children, ...props }: React.ComponentProps<"select">) {
  return (
    <div className="relative">
      <select className={cn(inputCls, "appearance-none pr-9", className)} {...props}>
        {children}
      </select>
      <svg className="pointer-events-none absolute top-1/2 right-3 size-3.5 -translate-y-1/2 text-ink-3" viewBox="0 0 16 16" fill="none">
        <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

export function Field({
  label,
  hint,
  error,
  children,
  className,
  htmlFor,
  aside,
}: {
  label?: React.ReactNode;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  htmlFor?: string;
  aside?: React.ReactNode;
}) {
  return (
    <div className={cn("min-w-0", className)}>
      {(label || aside) && (
        <div className="mb-1.5 flex items-center justify-between gap-3">
          {label && (
            <label htmlFor={htmlFor} className="text-[13px] font-medium text-ink">
              {label}
            </label>
          )}
          {aside}
        </div>
      )}
      {children}
      {error ? (
        <p className="mt-1.5 text-[12.5px] text-fail" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-3">{hint}</p>
      ) : null}
    </div>
  );
}

export function ToggleRow({
  title,
  body,
  checked,
  onChange,
  disabled,
  badge,
}: {
  title: React.ReactNode;
  body?: React.ReactNode;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  badge?: React.ReactNode;
}) {
  return (
    <label className={cn("flex cursor-pointer items-start justify-between gap-6 py-3.5", disabled && "cursor-not-allowed opacity-60")}>
      <span className="min-w-0">
        <span className="flex items-center gap-2 text-[13.5px] font-medium text-ink">
          {title}
          {badge}
        </span>
        {body && <span className="mt-0.5 block text-[12.5px] leading-relaxed text-ink-3">{body}</span>}
      </span>
      <Switch checked={checked} onCheckedChange={(v) => onChange(v)} disabled={disabled} className="mt-0.5 data-checked:bg-ink" />
    </label>
  );
}

/* A card-like radio/checkbox choice */
export function Choice({
  selected,
  onClick,
  title,
  body,
  icon,
  className,
  multi,
  disabled,
  right,
}: {
  selected: boolean;
  onClick: () => void;
  title: React.ReactNode;
  body?: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
  multi?: boolean;
  disabled?: boolean;
  right?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role={multi ? "checkbox" : "radio"}
      aria-checked={selected}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "group flex w-full min-w-0 items-start gap-3 rounded-xl border bg-card p-3.5 text-left transition-[border-color,box-shadow,background-color] disabled:cursor-not-allowed disabled:opacity-50",
        selected ? "border-ink shadow-[0_0_0_1px_var(--ink)]" : "border-line hover:border-line-strong",
        className,
      )}
    >
      {icon && <span className={cn("mt-0.5 shrink-0", selected ? "text-ink" : "text-ink-3")}>{icon}</span>}
      <span className="min-w-0 flex-1">
        <span className="block text-[13.5px] font-medium text-ink">{title}</span>
        {body && <span className="mt-0.5 block text-[12.5px] leading-relaxed text-ink-3">{body}</span>}
      </span>
      {right}
      <span
        className={cn(
          "mt-0.5 grid size-4 shrink-0 place-items-center border transition-colors",
          multi ? "rounded-[4px]" : "rounded-full",
          selected ? "border-ink bg-ink text-paper" : "border-line-strong bg-card",
        )}
      >
        {selected && (multi ? <Check className="size-3" strokeWidth={3} /> : <span className="size-1.5 rounded-full bg-paper" />)}
      </span>
    </button>
  );
}

export function Checkmark({ checked, onChange, label, className }: { checked: boolean; onChange: (v: boolean) => void; label?: React.ReactNode; className?: string }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn("inline-flex items-center gap-2.5 text-left text-[13.5px] text-ink-2", className)}
    >
      <span className={cn("grid size-4 shrink-0 place-items-center rounded-[4px] border transition-colors", checked ? "border-ink bg-ink text-paper" : "border-line-strong bg-card")}>
        {checked && <Check className="size-3" strokeWidth={3} />}
      </span>
      {label}
    </button>
  );
}

export function Chips({
  values,
  onChange,
  placeholder,
  mono = true,
}: {
  values: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
  mono?: boolean;
}) {
  return (
    <div className="flex min-h-10 flex-wrap items-center gap-1.5 rounded-lg border border-line-strong bg-card px-2 py-1.5 focus-within:border-signal focus-within:ring-3 focus-within:ring-signal/15">
      {values.map((v) => (
        <span key={v} className={cn("inline-flex h-6 items-center gap-1 rounded-md bg-paper-2 pr-1 pl-2 text-[12px] text-ink-2", mono && "font-mono text-[11.5px]")}>
          {v}
          <button type="button" onClick={() => onChange(values.filter((x) => x !== v))} className="grid size-4 place-items-center rounded text-ink-3 hover:bg-paper-3 hover:text-ink" aria-label={`Remove ${v}`}>
            ×
          </button>
        </span>
      ))}
      <input
        className={cn("h-6 min-w-[120px] flex-1 bg-transparent px-1 text-[13px] text-ink outline-none placeholder:text-ink-3/70", mono && "font-mono text-[12px]")}
        placeholder={placeholder}
        onKeyDown={(e) => {
          const el = e.currentTarget;
          const v = el.value.trim().replace(/,$/, "");
          if ((e.key === "Enter" || e.key === ",") && v) {
            e.preventDefault();
            if (!values.includes(v)) onChange([...values, v]);
            el.value = "";
          } else if (e.key === "Backspace" && !el.value && values.length) {
            onChange(values.slice(0, -1));
          }
        }}
        onBlur={(e) => {
          const v = e.currentTarget.value.trim();
          if (v && !values.includes(v)) onChange([...values, v]);
          e.currentTarget.value = "";
        }}
      />
    </div>
  );
}
