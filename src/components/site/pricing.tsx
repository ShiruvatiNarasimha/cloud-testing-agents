import { ArrowRight, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { PLANS } from "@/lib/feena/catalog";
import { Reveal, SectionHeading } from "./primitives";

const tiers = [
  { ...PLANS.developer, href: "/signup?plan=developer", cta: "Start free trial", featured: false },
  { ...PLANS.team, href: "/signup?plan=team", cta: "Start free trial", featured: true },
];

export function Pricing() {
  return (
    <section id="pricing" className="border-t border-line py-24 md:py-36">
      <div className="container-page">
        <SectionHeading
          eyebrow="Pricing"
          title="Pay for agents, not seats."
          body="Every plan starts with a 14-day trial on your own staging app. No card until it ends."
        />
        <div className="mt-14 grid gap-3 lg:grid-cols-3">
          {tiers.map((t, i) => (
            <Reveal key={t.id} delay={i * 0.06} className="h-full">
              <div
                className={cn(
                  "flex h-full flex-col rounded-2xl border bg-card p-7",
                  t.featured ? "border-ink shadow-[0_0_0_1px_var(--ink),0_30px_60px_-40px_rgba(21,19,15,.45)]" : "border-line",
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[15px] font-medium text-ink">{t.name}</span>
                  {t.featured && <span className="rounded-full bg-signal-soft px-2 py-0.5 font-mono text-[10px] tracking-[0.06em] text-signal uppercase">Most teams</span>}
                </div>
                <div className="mt-5 flex items-baseline gap-1.5">
                  <span className="text-[44px] leading-none font-semibold tracking-[-0.04em] text-ink">€{t.price}</span>
                  <span className="text-[14px] text-ink-3">/ month</span>
                </div>
                <p className="mt-3 text-[14px] text-ink-3">{t.blurb}</p>
                <ul className="mt-7 flex-1 space-y-2.5">
                  {t.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5 text-[14px] text-ink-2">
                      <Check className="mt-0.5 size-4 shrink-0 text-ink" /> {f}
                    </li>
                  ))}
                </ul>
                <a
                  href={t.href}
                  className={cn(
                    "group mt-8 inline-flex h-11 items-center justify-center gap-1.5 rounded-full text-[14.5px] font-medium transition-colors",
                    t.featured ? "bg-ink text-paper hover:bg-ink/85" : "border border-line-strong text-ink hover:bg-paper-2",
                  )}
                >
                  {t.cta} <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                </a>
              </div>
            </Reveal>
          ))}
          <Reveal delay={0.12} className="h-full">
            <div className="flex h-full flex-col rounded-2xl border border-line bg-paper-2/50 p-7">
              <span className="text-[15px] font-medium text-ink">Custom</span>
              <div className="mt-5 text-[44px] leading-none font-semibold tracking-[-0.04em] text-ink">Let’s talk</div>
              <p className="mt-3 text-[14px] text-ink-3">For larger fleets, production checks and procurement.</p>
              <ul className="mt-7 flex-1 space-y-2.5">
                {["More than 100 agents per run", "Production read-only checks", "SAML SSO and SCIM", "DPA, custom retention, EU-only", "Dedicated support channel"].map((f) => (
                  <li key={f} className="flex items-start gap-2.5 text-[14px] text-ink-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-ink" /> {f}
                  </li>
                ))}
              </ul>
              <a href="mailto:sales@feena.dev" className="mt-8 inline-flex h-11 items-center justify-center rounded-full border border-line-strong text-[14.5px] font-medium text-ink transition-colors hover:bg-paper">
                Contact sales
              </a>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
