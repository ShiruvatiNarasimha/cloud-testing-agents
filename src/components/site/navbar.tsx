"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, Menu } from "lucide-react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { EASE, Logo } from "./primitives";

const product = [
  { title: "Exploratory agents", body: "Wander your app like a curious first-time user." },
  { title: "Adversarial agents", body: "Double-click, back-button, and fat-finger everything." },
  { title: "Regression suite", body: "Every caught bug becomes a test that runs forever." },
  { title: "Release gates", body: "Block merges and deploys on real user journeys." },
];

const links = [
  { label: "Platform", href: "#platform" },
  { label: "Bug book", href: "#caught" },
  { label: "Customers", href: "#customers" },
  { label: "Pricing", href: "#pricing" },
  { label: "FAQ", href: "#faq" },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  // over a dark band (data-nav="dark") the bar turns to dark glass instead of muddy grey
  const [dark, setDark] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 8);
      setDark(
        Array.from(document.querySelectorAll("[data-nav='dark']")).some((el) => {
          const r = el.getBoundingClientRect();
          return r.top <= 32 && r.bottom >= 32;
        }),
      );
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 transition-[background-color,border-color,color,backdrop-filter] duration-300",
        !scrolled
          ? "border-b border-transparent"
          : dark
            ? "border-b border-white/[0.08] bg-night/70 backdrop-blur-xl backdrop-saturate-150"
            : "border-b border-line/80 bg-paper/75 backdrop-blur-xl backdrop-saturate-150"
      )}
    >
      <div className="container-page flex h-16 items-center gap-8">
        <a href="#" aria-label="Feena home" className={cn("transition-colors duration-300", dark && scrolled ? "text-[#f2efe8]" : "text-ink")}>
          <Logo />
        </a>

        <nav
          className={cn(
            "hidden items-center gap-1 text-[14px] transition-colors duration-300 md:flex",
            dark && scrolled ? "text-white/65 [&>a:hover]:text-white [&>div>button:hover]:text-white" : "text-ink-2",
          )}
        >
          <div
            className="relative"
            onMouseEnter={() => setOpen(true)}
            onMouseLeave={() => setOpen(false)}
          >
            <button
              className="flex items-center gap-1 rounded-md px-3 py-2 transition-colors hover:text-ink"
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
            >
              Product
              <ChevronDown className={cn("size-3.5 transition-transform", open && "rotate-180")} />
            </button>
            <AnimatePresence>
              {open && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.98 }}
                  transition={{ duration: 0.2, ease: EASE }}
                  className="absolute top-full left-0 pt-2"
                >
                  <div className="grid w-[520px] grid-cols-2 gap-1 rounded-xl border border-line bg-card p-2 shadow-[0_24px_48px_-24px_rgba(21,19,15,.25)]">
                    {product.map((p) => (
                      <a
                        key={p.title}
                        href="#how"
                        className="rounded-lg p-3 transition-colors hover:bg-paper-2"
                      >
                        <div className="text-[13.5px] font-medium text-ink">{p.title}</div>
                        <div className="mt-1 text-[12.5px] leading-snug text-ink-3">{p.body}</div>
                      </a>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          {links.map((l) => (
            <a
              key={l.label}
              href={l.href}
              className="rounded-md px-3 py-2 transition-colors hover:text-ink"
            >
              {l.label}
            </a>
          ))}
        </nav>

        <div className="ml-auto hidden items-center gap-2 md:flex">
          <a
            href="/login"
            className={cn(
              "px-3 py-2 text-[14px] transition-colors",
              dark && scrolled ? "text-white/65 hover:text-white" : "text-ink-2 hover:text-ink",
            )}
          >
            Sign in
          </a>
          <a
            href="/signup"
            className={cn(
              buttonVariants({ size: "lg" }),
              "h-9 rounded-full px-4 text-[13.5px] transition-colors duration-300",
              dark && scrolled ? "bg-[#f2efe8] text-night hover:bg-white" : "hover:bg-ink/85"
            )}
          >
            Get started
          </a>
        </div>

        <Sheet>
          <SheetTrigger
            className={cn(
              "ml-auto inline-flex size-9 items-center justify-center rounded-md transition-colors duration-300 md:hidden",
              dark && scrolled ? "text-[#f2efe8]" : "text-ink",
            )}
            aria-label="Open menu"
          >
            <Menu className="size-5" />
          </SheetTrigger>
          <SheetContent side="right" className="w-full max-w-sm bg-paper p-6">
            <SheetTitle className="sr-only">Menu</SheetTitle>
            <Logo className="text-ink" />
            <div className="mt-10 flex flex-col gap-1">
              {[{ label: "Product", href: "#how" }, ...links].map((l) => (
                <a
                  key={l.label}
                  href={l.href}
                  className="border-b border-line py-3 text-lg tracking-tight text-ink"
                >
                  {l.label}
                </a>
              ))}
            </div>
            <a
              href="/signup"
              className={cn(buttonVariants({ size: "lg" }), "mt-8 h-11 w-full rounded-full")}
            >
              Get started
            </a>
            <a href="/login" className="mt-3 block text-center text-[14px] text-ink-2">
              Sign in
            </a>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
