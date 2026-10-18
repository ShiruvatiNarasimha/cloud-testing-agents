import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { SectionHeading } from "./primitives";

type BugItem = { title: string; agent: string; app: string; sev: "P0" | "P1" | "P2" };

const row1: BugItem[] = [
  { title: "Search returns archived projects ahead of active ones", agent: "Exploratory", app: "Project mgmt", sev: "P1" },
  { title: "‘View invoice’ link in billing email leads to a 404", agent: "UI/UX", app: "SaaS", sev: "P2" },
  { title: "Double-tapping ‘Upgrade’ creates two subscriptions", agent: "Adversarial", app: "Fintech", sev: "P0" },
  { title: "Prices show in USD after switching to ‘Deutsch’", agent: "Localization", app: "Analytics", sev: "P1" },
  { title: "Onboarding skips plan selection on Safari", agent: "Functional", app: "SaaS", sev: "P1" },
  { title: "AI assistant recommends a discontinued plan", agent: "AI feature", app: "Telecom", sev: "P2" },
];

const row2: BugItem[] = [
  { title: "Back button after SSO login drops the invite token", agent: "Adversarial", app: "HR", sev: "P1" },
  { title: "Invite link expires before email is delivered", agent: "Functional", app: "SaaS", sev: "P1" },
  { title: "Modal traps focus; can't close with keyboard", agent: "Accessibility", app: "Health", sev: "P2" },
  { title: "Scheduled reports send a day early in UTC−8", agent: "Exploratory", app: "Analytics", sev: "P0" },
  { title: "Arabic layout hides the ‘Continue’ button", agent: "Localization", app: "Fintech", sev: "P1" },
  { title: "Support bot reveals another workspace’s ticket titles", agent: "AI feature", app: "CRM", sev: "P0" },
];

export function BugFeed() {
  return (
    <section id="caught" className="overflow-hidden border-y border-line bg-paper-2/50 py-24 md:py-32">
      <div className="container-page flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <SectionHeading
          eyebrow="Caught in the wild"
          title="Real bugs. Found before a single customer did."
        />
        <a href="#" className="group inline-flex items-center gap-1 text-[14px] font-medium text-ink">
          Browse the bug book
          <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </a>
      </div>

      <div className="mask-fade-x mt-14 space-y-3">
        <Track items={row1} />
        <Track items={row2} reverse />
      </div>
    </section>
  );
}

function Track({ items, reverse }: { items: BugItem[]; reverse?: boolean }) {
  return (
    <div className="group flex overflow-hidden">
      <div
        className={cn(
          "flex w-max animate-marquee gap-3 pr-3 [--marquee-duration:70s] group-hover:[animation-play-state:paused]",
          reverse && "[animation-direction:reverse]"
        )}
      >
        {[...items, ...items].map((b, i) => (
          <article
            key={i}
            className="flex w-[300px] shrink-0 flex-col justify-between rounded-xl border border-line bg-card p-4 transition-colors hover:border-line-strong md:w-[340px]"
          >
            <div className="flex items-center gap-2 font-mono text-[10px]">
              <span
                className={cn(
                  "rounded px-1.5 py-px",
                  b.sev === "P0" && "bg-fail/10 text-fail",
                  b.sev === "P1" && "bg-warn/10 text-warn",
                  b.sev === "P2" && "bg-paper-2 text-ink-3"
                )}
              >
                {b.sev}
              </span>
              <span className="text-ink-3">{b.agent} agent</span>
              <span className="ml-auto text-ink-3">{b.app}</span>
            </div>
            <p className="mt-3 text-[14.5px] leading-snug font-medium tracking-tight text-ink">{b.title}</p>
            <div className="mt-4 flex items-center gap-2 font-mono text-[10px] text-ink-3">
              <span className="size-1.5 rounded-full bg-pass" /> regression test added
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
