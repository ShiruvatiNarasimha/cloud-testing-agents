import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Reveal, SectionHeading } from "./primitives";

const faqs = [
  {
    q: "What do I need to provide?",
    a: "A public staging URL you own (Feena verifies it with a meta tag, DNS record or file), a way in if pages need a login (test accounts, basic auth or a bypass header), and optionally the journeys you care most about. You also set the limits: allowed paths, guardrails like “never submit payments”, request rate and budget. Nothing runs until you approve it.",
  },
  {
    q: "Do I need to install an SDK or write test scripts?",
    a: "No. Give Feena a URL (and test credentials if your app needs a login). Agents map your app and start exploring within minutes. You can steer them with plain-English goals, but you never have to write a selector.",
  },
  {
    q: "How is this different from Playwright or Cypress?",
    a: "Those run the paths you script. Feena discovers the paths you didn't think of, then writes deterministic Playwright tests for every bug it confirms. You get exploration and a growing regression suite, and you can export the tests any time.",
  },
  {
    q: "Won't AI agents produce flaky, noisy results?",
    a: "Every failure is re-run from a clean session before it's reported. If it doesn't reproduce, you don't hear about it. Agents also handle pop-ups, A/B variants, and slow third parties the way a person would, so UI changes don't break runs.",
  },
  {
    q: "Where do the browsers run?",
    a: "In the cloud. Each agent gets its own isolated, headless browser in Frankfurt or Virginia, with no window on your machine. You watch live screens, steps, console and network logs in Feena, and every session keeps its recording and screenshots as evidence.",
  },
  {
    q: "Can it test production safely?",
    a: "Yes. You define guardrails (test accounts, payment sandboxes, read-only flows, rate limits) and agents stay inside them. Most teams run exploration on staging and critical-journey checks on production.",
  },
  {
    q: "What does it cover besides web?",
    a: "Native iOS and Android on real devices, 40+ locales, accessibility (WCAG 2.2), and AI features like chat and search, which agents stress-test with adversarial prompts.",
  },
  {
    q: "How is Feena priced?",
    a: "Developer is €24 a month for one staging app, up to 10 agents per run and 300 agent-minutes. Team is €149 a month for 10 apps, up to 100 agents per run, 3,000 agent-minutes and unlimited seats. Both start with a 14-day trial on your own app, no card needed.",
  },
];

export function FAQ() {
  return (
    <section id="faq" className="border-t border-line py-24 md:py-36">
      <div className="container-page grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
        <div>
          <SectionHeading eyebrow="FAQ" title="Questions, answered." />
          <Reveal delay={0.1}>
            <p className="mt-6 text-[15px] text-ink-3">
              Something else?{" "}
              <a href="mailto:hello@feena.dev" className="text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink">
                hello@feena.dev
              </a>
            </p>
          </Reveal>
        </div>
        <Reveal delay={0.1}>
          <Accordion defaultValue={[0]} className="border-t border-line">
            {faqs.map((f, i) => (
              <AccordionItem key={f.q} value={i} className="border-b border-line">
                <AccordionTrigger className="py-5 text-[16px] font-medium tracking-tight text-ink hover:no-underline">
                  {f.q}
                </AccordionTrigger>
                <AccordionContent className="pb-6 text-[15px] leading-relaxed text-ink-3">
                  {f.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Reveal>
      </div>
    </section>
  );
}
