"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Input } from "@/components/ui/input";
import { EASE, Logo, Reveal } from "./primitives";

export function FinalCTA() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  return (
    <section id="demo" className="px-3 pb-3 md:px-4 md:pb-4">
      <div className="relative overflow-hidden rounded-[28px] bg-[#121110] px-6 py-24 text-center text-[#f2efe8] md:py-36">
        <div className="pointer-events-none absolute inset-0 [background-image:radial-gradient(rgba(255,255,255,.07)_1px,transparent_1px)] [background-size:18px_18px] [mask-image:radial-gradient(ellipse_60%_60%_at_50%_100%,black,transparent)]" />
        <div className="pointer-events-none absolute bottom-[-260px] left-1/2 h-[480px] w-[900px] -translate-x-1/2 rounded-full bg-signal/30 blur-[120px]" />

        <div className="relative">
          <Reveal>
            <h2 className="mx-auto max-w-[14ch] text-balance text-[2.6rem] leading-[0.98] font-semibold tracking-[-0.05em] md:text-[4.75rem]">
              Don&apos;t let your users find it first.
            </h2>
          </Reveal>
          <Reveal delay={0.08}>
            <p className="mx-auto mt-6 max-w-[48ch] text-[1.0625rem] leading-relaxed text-white/55">
              Start a 14-day trial on your own staging app. Most teams see their first real bug the same day.
            </p>
          </Reveal>
          <Reveal delay={0.16}>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!email) return;
                setSent(true);
                router.push(`/signup?email=${encodeURIComponent(email)}`);
              }}
              className="mx-auto mt-10 flex max-w-md flex-col gap-2 sm:flex-row"
            >
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                aria-label="Work email"
                className="h-11 flex-1 rounded-full border-white/12 bg-white/[0.06] px-5 text-[14.5px] text-white placeholder:text-white/35 focus-visible:border-signal focus-visible:ring-signal/30"
              />
              <button
                type="submit"
                className="group inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-[#f2efe8] px-5 text-[14.5px] font-medium text-ink transition-colors hover:bg-white"
              >
                <AnimatePresence mode="wait" initial={false}>
                  {sent ? (
                    <motion.span key="sent" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ ease: EASE }} className="flex items-center gap-1.5">
                      <Check className="size-4 text-pass" /> Opening signup
                    </motion.span>
                  ) : (
                    <motion.span key="cta" exit={{ opacity: 0, y: -6 }} className="flex items-center gap-1.5">
                      Start free trial
                      <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                    </motion.span>
                  )}
                </AnimatePresence>
              </button>
            </form>
          </Reveal>
          <Reveal delay={0.22}>
            <p className="mt-5 font-mono text-[11px] text-white/35">SOC 2 Type II · No credit card · Cancel anytime</p>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

const columns = [
  { h: "Product", l: ["Exploratory agents", "Regression suite", "Release gates", "Mobile", "Changelog"] },
  { h: "Agents", l: ["Functional", "Localization", "Accessibility", "UI / UX", "AI features"] },
  { h: "Resources", l: ["Docs", "Bug book", "Guides", "ROI calculator", "Security"] },
  { h: "Company", l: ["About", "Customers", "Careers", "Blog", "Contact"] },
];

export function Footer() {
  return (
    <footer className="pt-20">
      <div className="container-page">
        <div className="grid gap-12 md:grid-cols-[1.2fr_2fr]">
          <div>
            <Logo className="text-ink" />
            <p className="mt-4 max-w-[30ch] text-[14px] leading-relaxed text-ink-3">
              Agents that break your app before your users do.
            </p>
            <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-line px-3 py-1.5 font-mono text-[11px] text-ink-3">
              <span className="size-1.5 rounded-full bg-pass" />
              All systems operational
            </div>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            {columns.map((c) => (
              <div key={c.h}>
                <div className="text-[13px] font-medium text-ink">{c.h}</div>
                <ul className="mt-4 space-y-2.5">
                  {c.l.map((l) => (
                    <li key={l}>
                      <a href="#" className="text-[13.5px] text-ink-3 transition-colors hover:text-ink">
                        {l}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-16 flex flex-col gap-4 border-t border-line py-6 text-[12.5px] text-ink-3 sm:flex-row sm:items-center sm:justify-between">
          <span>© 2026 Feena, Inc.</span>
          <div className="flex gap-6">
            <a href="#" className="hover:text-ink">Privacy</a>
            <a href="#" className="hover:text-ink">Terms</a>
            <a href="#" className="hover:text-ink">DPA</a>
            <a href="#" className="hover:text-ink">X</a>
            <a href="#" className="hover:text-ink">LinkedIn</a>
          </div>
        </div>
      </div>

      {/* oversized wordmark, cropped by the viewport edge */}
      <div className="pointer-events-none relative h-[18vw] overflow-hidden select-none" aria-hidden>
        <div className="absolute inset-x-0 top-0 flex items-start justify-center gap-[2vw]">
          <span className="text-[25vw] leading-[0.8] font-semibold tracking-[-0.07em] text-ink/[0.07]">feena</span>
        </div>
      </div>
    </footer>
  );
}
