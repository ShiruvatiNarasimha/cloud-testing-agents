"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import { ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { HeroDemo } from "./hero-demo";
import { EASE } from "./primitives";

const checking = ["sign-up", "invites", "billing", "SSO login", "onboarding", "permissions"];

function CheckingChip() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % checking.length), 2000);
    return () => clearInterval(t);
  }, []);
  // the slot animates to each word's measured width, so it never leaves a gap
  const [w, setW] = useState<number>();
  const measure = useCallback((el: HTMLSpanElement | null) => {
    if (el) setW(el.offsetWidth);
  }, []);
  return (
    <div className="inline-flex h-8 items-center gap-2.5 rounded-full border border-line bg-card/80 pr-3.5 pl-1 text-[12.5px] text-ink-2 shadow-[0_1px_2px_rgba(21,19,15,.05)]">
      <span className="inline-flex h-6 items-center gap-1.5 rounded-full bg-signal-soft px-2 font-mono text-[10px] font-medium tracking-[0.06em] text-signal uppercase">
        <span className="relative flex size-1.5">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-signal/60" />
          <span className="relative inline-flex size-1.5 rounded-full bg-signal" />
        </span>
        Live
      </span>
      <span>Agents are checking</span>
      <motion.span
        animate={{ width: w ?? "auto" }}
        transition={{ duration: 0.45, ease: EASE }}
        className="relative inline-flex h-5 overflow-hidden"
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={checking[i]}
            ref={measure}
            initial={{ y: 14, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -14, opacity: 0 }}
            transition={{ duration: 0.45, ease: EASE }}
            className="leading-5 font-medium whitespace-nowrap text-ink"
          >
            {checking[i]}
          </motion.span>
        </AnimatePresence>
      </motion.span>
    </div>
  );
}

const rise = (delay: number) => ({
  initial: { opacity: 0, y: 16, filter: "blur(6px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)" },
  transition: { duration: 0.9, delay, ease: EASE },
});

/* Each word rises out of its own mask, so the headline sets like type. */
const LINES = [["Break", "your", "app"], ["before", "your", "users", "do."]];

function Headline() {
  let n = 0;
  return (
    <h1 className="text-[3.1rem] leading-[0.96] font-semibold tracking-[-0.05em] text-ink sm:text-[4.5rem] lg:text-[5.75rem] xl:text-[6.25rem]">
      <span className="sr-only">Break your app before your users do.</span>
      <span aria-hidden>
        {LINES.map((line, li) => (
          <span key={li} className="sm:block">
            {line.map((w) => {
              const d = 0.12 + n++ * 0.055;
              return (
                <span
                  key={`${li}-${w}`}
                  className="-mb-[0.12em] inline-block overflow-hidden pb-[0.12em] align-bottom"
                >
                  <motion.span
                    className="inline-block"
                    initial={{ y: "105%" }}
                    animate={{ y: "0%" }}
                    transition={{ duration: 1, delay: d, ease: EASE }}
                  >
                    {w}
                  </motion.span>
                  {" "}
                </span>
              );
            })}
          </span>
        ))}
      </span>
    </h1>
  );
}

/* Hairline construction lines at the container edges, like a drawing sheet. */
function Blueprint() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 hidden md:block">
      <div className="mx-auto h-full max-w-[1200px] border-x border-line/80" />
    </div>
  );
}

/* Full-bleed rule with crosshairs where it meets the edge lines. */
function Rule({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("relative left-1/2 hidden h-px w-screen -translate-x-1/2 bg-line/80 md:block", className)}>
      <div className="relative mx-auto h-full max-w-[1200px]">
        {["left-0 -translate-x-1/2", "right-0 translate-x-1/2"].map((pos) => (
          <span key={pos} className={cn("absolute top-1/2 size-[11px] -translate-y-1/2", pos)}>
            <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-ink-3/60" />
            <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-ink-3/60" />
          </span>
        ))}
      </div>
    </div>
  );
}

const md = "(min-width: 768px)";
function subscribe(cb: () => void) {
  const m = window.matchMedia(md);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
}
function useDesktop() {
  return useSyncExternalStore(subscribe, () => window.matchMedia(md).matches, () => false);
}

function Stage() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const tilt = useDesktop() && !reduce;
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "start 0.3"] });
  const rotateX = useTransform(scrollYProgress, [0, 1], [16, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [0.94, 1]);

  return (
    <div ref={ref} className="relative mt-10 [perspective:2000px] md:mt-12">
      {/* one soft signal bloom, sitting behind the product */}
      <div className="pointer-events-none absolute top-[12%] left-1/2 h-[60%] w-[80%] -translate-x-1/2 rounded-full bg-signal/[0.09] blur-[110px]" />
      <motion.div
        initial={{ opacity: 0, y: 48 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1.2, delay: 0.55, ease: EASE }}
        style={tilt ? { rotateX, scale, transformOrigin: "50% 0%" } : undefined}
        className="relative"
      >
        <HeroDemo />
      </motion.div>
    </div>
  );
}

export function Hero() {
  return (
    <section className="relative overflow-hidden pt-10 pb-20 md:pt-14 md:pb-28">
      <Blueprint />

      <div className="container-page relative">
        <motion.div {...rise(0)}>
          <CheckingChip />
        </motion.div>

        <div className="mt-7 md:mt-8">
          <Headline />
        </div>

        <div className="mt-7 flex flex-col gap-8 md:mt-9 lg:flex-row lg:items-end lg:justify-between lg:gap-16">
          <motion.p
            {...rise(0.45)}
            className="max-w-[46ch] text-pretty text-[1.0625rem] leading-relaxed text-ink-3 md:text-[1.1875rem]"
          >
            Feena deploys cloud agents that use your product the way real people
            do: <span className="text-ink-2">curious, impatient, careless.</span>{" "}
            Every failure becomes a reproducible bug and a regression test.
          </motion.p>

          <motion.div {...rise(0.55)} className="flex shrink-0 flex-col gap-4 lg:items-end">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
              <a
                href="/signup"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "group h-11 rounded-full pr-4 pl-5 text-[14.5px] shadow-[0_1px_0_rgba(255,255,255,.12)_inset,0_10px_24px_-12px_rgba(21,19,15,.6)] hover:bg-ink/85",
                )}
              >
                Get started
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </a>
              <a
                href="#caught"
                className="group inline-flex h-11 items-center gap-1.5 text-[14.5px] font-medium text-ink-2 transition-colors hover:text-ink"
              >
                See what agents caught
                <ArrowRight className="size-4 text-ink-3 transition-all group-hover:translate-x-0.5 group-hover:text-ink" />
              </a>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-ink-3">
              <span>No SDK</span>
              <span className="text-line-strong">/</span>
              <span>No test scripts</span>
              <span className="text-line-strong">/</span>
              <span>First bugs in under an hour</span>
            </div>
          </motion.div>
        </div>

        <Rule className="mt-12" />
        <Stage />
      </div>
    </section>
  );
}
