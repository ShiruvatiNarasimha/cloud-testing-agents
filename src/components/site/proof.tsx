"use client";

import { useEffect, useRef } from "react";
import { animate, useInView } from "motion/react";
import { Reveal, SectionHeading } from "./primitives";

/* Placeholder outcomes and quotes — replace with real customer data before launch. */
const stats = [
  { value: 23, suffix: "", label: "production bugs caught in the first 90 days", who: "Northwind" },
  { value: 96, suffix: "%", label: "less time spent on release regression", who: "Halcyon" },
  { value: 10, suffix: "×", label: "more deploys per week, same QA headcount", who: "Oakline" },
];

const quotes = [
  {
    q: "We stopped finding out about billing bugs from support tickets. Feena finds them on the PR, with a replay, before anyone reviews the code.",
    name: "Maya Okafor",
    role: "VP Engineering, Northwind",
  },
  {
    q: "Our regression suite used to be the thing everyone was scared to touch. Now it writes itself. Every bug we hit becomes a test we never maintain.",
    name: "Daniel Reyes",
    role: "Head of QA, Halcyon",
  },
  {
    q: "The localization agent caught a currency bug in Japan in its first hour. That one would have cost us a launch.",
    name: "Priya Natarajan",
    role: "Director of Product, Meridian",
  },
];

export function Proof() {
  return (
    <section className="py-24 md:py-36">
      <div className="container-page">
        <SectionHeading
          eyebrow="Outcomes"
          title="Quality stops being the thing that slows you down."
        />

        <div className="mt-14 grid border-y border-line md:grid-cols-3">
          {stats.map((s, i) => (
            <Reveal
              key={s.label}
              delay={i * 0.06}
              className="border-line py-8 not-first:border-t md:px-8 md:not-first:border-t-0 md:not-first:border-l md:first:pl-0"
            >
              <div className="text-[3.5rem] leading-none font-semibold tracking-[-0.05em] text-ink md:text-[4.5rem]">
                <Counter to={s.value} />
                <span className="text-ink-3">{s.suffix}</span>
              </div>
              <p className="mt-4 max-w-[26ch] text-[14.5px] leading-relaxed text-ink-2">{s.label}</p>
              <p className="mt-3 font-mono text-[11px] text-ink-3">{s.who}</p>
            </Reveal>
          ))}
        </div>

        <div className="mt-16 grid gap-3 md:grid-cols-3">
          {quotes.map((t, i) => (
            <Reveal key={t.name} delay={i * 0.06}>
              <figure className="flex h-full flex-col justify-between rounded-2xl border border-line bg-card p-7">
                <blockquote className="text-[16px] leading-relaxed tracking-[-0.01em] text-ink">
                  &ldquo;{t.q}&rdquo;
                </blockquote>
                <figcaption className="mt-8 flex items-center gap-3">
                  <div className="grid size-9 place-items-center rounded-full bg-paper-2 text-[12px] font-medium text-ink-2">
                    {t.name.split(" ").map((n) => n[0]).join("")}
                  </div>
                  <div>
                    <div className="text-[13.5px] font-medium text-ink">{t.name}</div>
                    <div className="text-[12.5px] text-ink-3">{t.role}</div>
                  </div>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Counter({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  useEffect(() => {
    if (!inView || !ref.current) return;
    const el = ref.current;
    const c = animate(0, to, {
      duration: 1.6,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => (el.textContent = Math.round(v).toString()),
    });
    return () => c.stop();
  }, [inView, to]);
  return <span ref={ref}>0</span>;
}
