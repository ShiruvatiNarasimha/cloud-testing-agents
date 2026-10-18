import { Navbar } from "@/components/site/navbar";
import { Hero } from "@/components/site/hero";
import { Logos } from "@/components/site/logos";
import { Problem } from "@/components/site/problem";
import { HowItWorks } from "@/components/site/how-it-works";
import { Lifecycle } from "@/components/site/lifecycle";
import { Scale } from "@/components/site/scale";
import { Platform } from "@/components/site/platform";
import { BugFeed } from "@/components/site/bug-feed";
import { Proof } from "@/components/site/proof";
import { FAQ } from "@/components/site/faq";
import { Pricing } from "@/components/site/pricing";
import { FinalCTA, Footer } from "@/components/site/cta-footer";

export default function Home() {
  return (
    <>
      <Navbar />
      <main className="flex-1">
        <Hero />
        <Logos />
        <Problem />
        <HowItWorks />
        <Lifecycle />
        <Scale />
        <Platform />
        <BugFeed />
        <Proof />
        <Pricing />
        <FAQ />
        <FinalCTA />
      </main>
      <Footer />
    </>
  );
}
