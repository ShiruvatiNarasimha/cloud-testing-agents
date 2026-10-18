"use client";

import { useRef } from "react";
import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import { cn } from "@/lib/utils";
import { Reveal, SectionHeading } from "./primitives";

const points = [
  {
    k: "01",
    title: "Code is cheap now.",
    body: "Copilots and agents write more code in a week than your team reviewed in a quarter.",
  },
  {
    k: "02",
    title: "Clicking through it isn't.",
    body: "Manual QA scales with headcount. Scripted E2E suites rot the moment the UI moves.",
  },
  {
    k: "03",
    title: "So users test it for you.",
    body: "Every untested path ships to production, where your customers find it and churn.",
  },
];

export function Problem() {
  return (
    <section className="py-24 md:py-36">
      <div className="container-page grid gap-16 lg:grid-cols-[1fr_1.15fr] lg:gap-20">
        <div>
          <SectionHeading
            eyebrow="The gap"
            title="Teams ship ten times faster. QA didn't."
            body="Quality used to be a phase. Now it is the bottleneck between what your team builds and what your users can trust."
          />
          <div className="mt-12 space-y-0">
            {points.map((p, i) => (
              <Reveal key={p.k} delay={0.1 + i * 0.06}>
                <div className="flex gap-5 border-t border-line py-5">
                  <span className="font-mono text-[11px] text-ink-3 pt-1">{p.k}</span>
                  <div>
                    <div className="text-[15.5px] font-medium tracking-tight text-ink">{p.title}</div>
                    <div className="mt-1 text-[14.5px] leading-relaxed text-ink-3">{p.body}</div>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>

        <Reveal delay={0.1} className="self-center">
          <GapChart />
        </Reveal>
      </div>
    </section>
  );
}

const SHIPPED = "M40 250 C 220 243, 340 222, 430 176 S 545 70, 580 34";
const QA = "M40 250 C 200 247, 400 239, 580 228";
const GAP = `${SHIPPED} L 580 228 C 400 239, 200 247, 40 250 Z`;
const YEARS = ["2023", "2024", "2025", "2026"];

function GapChart() {
  const ref = useRef<HTMLDivElement>(null);
  const shippedRef = useRef<SVGPathElement>(null);
  const qaRef = useRef<SVGPathElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 90%", "center 45%"] });
  const spring = useSpring(scrollYProgress, { stiffness: 90, damping: 26, restDelta: 0.0005 });
  const p = useTransform(spring, (v) => Math.min(1, Math.max(0, v)));

  const hx = useMotionValue(40);
  const hy = useMotionValue(250);
  const qx = useMotionValue(40);
  const qy = useMotionValue(250);
  useMotionValueEvent(p, "change", (v) => {
    const s = shippedRef.current;
    const q = qaRef.current;
    if (!s || !q) return;
    const a = s.getPointAtLength(s.getTotalLength() * v);
    const b = q.getPointAtLength(q.getTotalLength() * v);
    hx.set(a.x);
    hy.set(a.y);
    qx.set(b.x);
    qy.set(b.y);
  });

  const reveal = useTransform(p, (v) => 540 * v);
  const shipped = useTransform(p, (v) => Math.round(40 * Math.pow(30, v)).toLocaleString("en-US"));
  const tested = useTransform(p, (v) => Math.round(40 + 60 * v).toString());
  const untested = useTransform(p, (v) => {
    const s = 40 * Math.pow(30, v);
    return `${Math.max(0, Math.round((1 - (40 + 60 * v) / s) * 100))}%`;
  });
  const year = useTransform(p, (v) => YEARS[Math.min(3, Math.floor(v * 3.999))]);
  const labelOpacity = useTransform(p, [0.55, 0.75], [0, 1]);

  return (
    <div ref={ref} className="rounded-2xl border border-line bg-card p-5 shadow-[0_30px_60px_-40px_rgba(21,19,15,.3)] md:p-7">
      <div className="grid grid-cols-3 gap-4 border-b border-line pb-5">
        <Stat label="PRs shipped / mo" value={shipped} />
        <Stat label="Actually tested" value={tested} />
        <Stat label="Untested" value={untested} tone="fail" />
      </div>

      <svg viewBox="0 0 620 300" className="mt-5 w-full overflow-visible">
        <defs>
          <pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <animate attributeName="x" from="0" to="7" dur="0.9s" repeatCount="indefinite" />
            <line x1="0" y1="0" x2="0" y2="7" stroke="var(--fail)" strokeOpacity=".35" strokeWidth="1.5" />
          </pattern>
          <clipPath id="reveal">
            <motion.rect x="40" y="0" height="300" width={reveal} />
          </clipPath>
        </defs>
        {[60, 120, 180, 240].map((y) => (
          <line key={y} x1="40" x2="580" y1={y} y2={y} stroke="var(--line)" strokeDasharray="2 4" />
        ))}
        <path d={GAP} fill="url(#hatch)" clipPath="url(#reveal)" />
        <path d={QA} fill="none" stroke="var(--line)" strokeWidth="2" />
        <path d={SHIPPED} fill="none" stroke="var(--line)" strokeWidth="2" />
        <motion.path ref={qaRef} d={QA} fill="none" stroke="var(--ink-3)" strokeWidth="2" style={{ pathLength: p }} />
        <motion.path ref={shippedRef} d={SHIPPED} fill="none" stroke="var(--ink)" strokeWidth="2.5" strokeLinecap="round" style={{ pathLength: p }} />

        <motion.circle cx={qx} cy={qy} r="4" fill="var(--card)" stroke="var(--ink-3)" strokeWidth="2" />
        <motion.g style={{ x: hx, y: hy }}>
          <circle r="11" fill="var(--signal)" opacity=".15">
            <animate attributeName="r" values="6;14;6" dur="1.6s" repeatCount="indefinite" />
            <animate attributeName="opacity" values=".3;0;.3" dur="1.6s" repeatCount="indefinite" />
          </circle>
          <circle r="5" fill="var(--ink)" stroke="var(--card)" strokeWidth="2" />
          <g transform="translate(-58 -30)">
            <rect width="50" height="20" rx="5" fill="var(--ink)" />
            <motion.text x="25" y="14" textAnchor="middle" fontSize="10.5" fontFamily="var(--font-geist-mono)" fill="var(--paper)">
              {year}
            </motion.text>
          </g>
        </motion.g>

        <motion.g style={{ opacity: labelOpacity }}>
          <path d="M364 135 L 500 190" stroke="var(--fail)" strokeOpacity=".5" strokeDasharray="3 3" />
          <circle cx="500" cy="190" r="3" fill="var(--fail)" />
          <rect x="200" y="110" width="164" height="50" rx="8" fill="var(--card)" stroke="var(--fail)" strokeOpacity=".4" />
          <text x="212" y="130" fontSize="11" fontFamily="var(--font-geist-mono)" fill="var(--fail)">UNTESTED SURFACE</text>
          <text x="212" y="148" fontSize="12" fill="var(--ink-2)">Your users test this part.</text>
        </motion.g>

        {YEARS.map((y, i) => (
          <text key={y} x={40 + i * 180} y="290" fontSize="11" fontFamily="var(--font-geist-mono)" fill="var(--ink-3)" textAnchor={i === 0 ? "start" : i === 3 ? "end" : "middle"}>
            {y}
          </text>
        ))}
      </svg>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: MotionValue<string>; tone?: "fail" }) {
  return (
    <div>
      <div className="eyebrow text-ink-3">{label}</div>
      <motion.div className={cn("mt-1.5 text-[1.5rem] font-semibold tracking-[-0.03em] tabular-nums md:text-[1.75rem]", tone === "fail" ? "text-fail" : "text-ink")}>
        {value}
      </motion.div>
    </div>
  );
}
