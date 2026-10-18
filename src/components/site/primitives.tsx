"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { motion, type HTMLMotionProps } from "motion/react";
import { cn } from "@/lib/utils";

export const EASE = [0.22, 1, 0.36, 1] as const;

export function Logo({ className, size = 30 }: { className?: string; size?: number }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <Image
        src="/opusgen-logo.png"
        alt=""
        width={size}
        height={size}
        priority
        className="-my-1 -ml-1 select-none"
        style={{ width: size, height: size }}
      />
      <span className="text-[17px] font-semibold tracking-[-0.03em]">feena</span>
    </span>
  );
}

export function Eyebrow({
  children,
  className,
  dot = true,
}: {
  children: React.ReactNode;
  className?: string;
  dot?: boolean;
}) {
  return (
    <div className={cn("eyebrow inline-flex items-center gap-2 text-ink-3", className)}>
      {dot && <span className="size-1.5 rounded-full bg-signal" />}
      {children}
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  body,
  align = "left",
  className,
  invert,
}: {
  eyebrow: string;
  title: React.ReactNode;
  body?: React.ReactNode;
  align?: "left" | "center";
  className?: string;
  invert?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-5",
        align === "center" && "items-center text-center",
        className
      )}
    >
      <Reveal>
        <Eyebrow className={invert ? "text-white/50" : undefined}>{eyebrow}</Eyebrow>
      </Reveal>
      <Reveal delay={0.05}>
        <h2
          className={cn(
            "max-w-[18ch] text-balance text-[2.25rem] leading-[1.02] font-semibold tracking-[-0.04em] md:text-[3.25rem]",
            align === "center" && "mx-auto",
            invert ? "text-[#f2efe8]" : "text-ink"
          )}
        >
          {title}
        </h2>
      </Reveal>
      {body && (
        <Reveal delay={0.1}>
          <p
            className={cn(
              "max-w-[52ch] text-pretty text-[1.0625rem] leading-relaxed",
              align === "center" && "mx-auto",
              invert ? "text-white/55" : "text-ink-3"
            )}
          >
            {body}
          </p>
        </Reveal>
      )}
    </div>
  );
}

export function Reveal({
  children,
  delay = 0,
  y = 14,
  className,
  ...rest
}: { delay?: number; y?: number } & HTMLMotionProps<"div">) {
  return (
    <motion.div
      initial={{ opacity: 0, y, filter: "blur(4px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.8, delay, ease: EASE }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

/* Fake-but-plausible browser chrome that frames every product surface. */
export function BrowserFrame({
  url,
  children,
  className,
  right,
}: {
  url: string;
  children: React.ReactNode;
  className?: string;
  right?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border border-line-strong/70 bg-card shadow-[0_1px_0_rgba(255,255,255,.6)_inset,0_30px_60px_-30px_rgba(21,19,15,.25),0_8px_20px_-12px_rgba(21,19,15,.12)]",
        className
      )}
    >
      <div className="flex h-9 items-center gap-3 border-b border-line bg-paper-2/60 px-3">
        <div className="flex gap-1.5">
          <span className="size-2.5 rounded-full bg-line-strong" />
          <span className="size-2.5 rounded-full bg-line-strong" />
          <span className="size-2.5 rounded-full bg-line-strong" />
        </div>
        <div className="mx-auto flex h-5 min-w-0 max-w-[60%] flex-1 items-center justify-center rounded-md bg-card px-3 font-mono text-[10.5px] text-ink-3">
          <span className="truncate">{url}</span>
        </div>
        <div className="w-10 text-right">{right}</div>
      </div>
      {children}
    </div>
  );
}

export function Cursor({ label, className }: { label?: string; className?: string }) {
  return (
    <div className={cn("pointer-events-none flex items-start", className)}>
      <svg width="18" height="18" viewBox="0 0 18 18" className="drop-shadow-[0_2px_3px_rgba(0,0,0,.25)]">
        <path
          d="M2 1.5 15.5 9.2l-5.9 1.4-2.6 5.6L2 1.5Z"
          fill="var(--signal)"
          stroke="white"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
      </svg>
      {label && (
        <span className="mt-3.5 -ml-1 rounded-md bg-signal px-1.5 py-0.5 font-mono text-[10px] whitespace-nowrap text-white shadow-sm">
          {label}
        </span>
      )}
    </div>
  );
}

/* Re-mounts its children every `ms` so a visual loops for as long as it is on screen. */
export function useLoop(ms: number) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setN((v) => v + 1), ms);
    return () => clearInterval(t);
  }, [ms]);
  return n;
}

/* Looping clock in units of `stepMs`, wrapping every `ms`. */
export function useClock(ms: number, stepMs: number) {
  const [t, setT] = useState(0);
  useEffect(() => {
    const start = performance.now();
    const id = setInterval(() => setT(((performance.now() - start) % ms) / stepMs), 80);
    return () => clearInterval(id);
  }, [ms, stepMs]);
  return t;
}

