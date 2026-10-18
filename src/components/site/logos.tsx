import { Reveal } from "./primitives";

/* Placeholder customer wordmarks — swap for real SVG logos. Each is styled
   differently so the row reads like a set of real brands, not a font sample. */
const marks: { name: string; className: string }[] = [
  { name: "Northwind", className: "font-serif italic text-[22px] tracking-tight" },
  { name: "HALCYON", className: "font-semibold tracking-[0.22em] text-[15px]" },
  { name: "parallel", className: "font-mono font-medium text-[18px] tracking-tight" },
  { name: "Oakline", className: "font-bold text-[20px] tracking-[-0.06em]" },
  { name: "meridian", className: "font-light text-[22px] tracking-[-0.02em]" },
  { name: "KESTREL", className: "font-black text-[17px] tracking-[0.04em]" },
  { name: "Lumen&Co", className: "font-serif text-[20px] tracking-tight" },
  { name: "verso", className: "font-semibold text-[21px] tracking-[-0.05em]" },
];

export function Logos() {
  return (
    <section id="customers" className="border-y border-line bg-paper py-14">
      <div className="container-page">
        <Reveal>
          <p className="text-center text-[14px] text-ink-3">
            Teams that ship every day let Feena break it first.
          </p>
        </Reveal>
        <Reveal delay={0.1}>
          <div className="mt-10 grid grid-cols-2 items-center gap-x-6 gap-y-9 sm:grid-cols-4">
            {marks.map((m) => (
              <div
                key={m.name}
                className={`text-center text-ink/45 transition-colors duration-300 hover:text-ink ${m.className}`}
              >
                {m.name}
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
