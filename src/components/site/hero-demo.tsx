"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { Bug, Check, FileCode2, GitPullRequest, Video, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar, HelixSidebar, HelixTopbar, PEOPLE } from "./helix";
import { BrowserFrame, Cursor, EASE } from "./primitives";

type Tone = "info" | "fail" | "pass";
type Log = { id: number; t: string; text: string; tone: Tone };
type Row = { n: string; e: string; r: string; c: string; invited?: boolean };

const BASE: Row[] = PEOPLE.slice(0, 4);
const FIRST = "Yuki@Acme.com";

/* The fleet: 50 journeys on PR #482. Most finished before the demo starts,
   the rest settle while agent-07 works; agent-07's own cell is OURS. */
const JOURNEYS = 50;
const SETTLED = 31;
const OURS = 37;
const LATER = Array.from({ length: JOURNEYS - SETTLED }, (_, k) => SETTLED + k).filter((i) => i !== OURS);
type Cell = "pass" | "fail" | "run";
const SECOND = "yuki@acme.com";

export function HeroDemo() {
  const root = useRef<HTMLDivElement>(null);
  const app = useRef<HTMLDivElement>(null);
  const inviteRef = useRef<HTMLSpanElement>(null);
  const inputRef = useRef<HTMLDivElement>(null);
  const sendRef = useRef<HTMLSpanElement>(null);
  const seatsRef = useRef<HTMLDivElement>(null);
  const inView = useInView(root, { margin: "-80px" });

  const [rows, setRows] = useState<Row[]>(BASE);
  const [modal, setModal] = useState(false);
  const [email, setEmail] = useState("");
  const [flagged, setFlagged] = useState(false);
  const [logs, setLogs] = useState<Log[]>([]);
  const [stage, setStage] = useState<0 | 1 | 2>(0);
  const [cursor, setCursor] = useState({ x: 0, y: 0 });
  const [clicks, setClicks] = useState(0);
  const [cycle, setCycle] = useState(0);
  const [settled, setSettled] = useState(0);

  const pointAt = useCallback((el: HTMLElement | null, fx = 0.55, fy = 0.6) => {
    if (!el || !app.current) return;
    const a = app.current.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    setCursor({ x: r.left - a.left + r.width * fx, y: r.top - a.top + r.height * fy });
  }, []);

  useEffect(() => {
    if (!inView) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const at = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms));
    let id = 0;
    const log = (t: string, text: string, tone: Tone = "info") =>
      setLogs((l) => [...l, { id: id++, t, text, tone }]);
    const click = () => setClicks((c) => c + 1);
    const type = (from: number, text: string) =>
      text.split("").forEach((_, i) => at(from + i * 55, () => setEmail(text.slice(0, i + 1))));
    const invite = (start: number, addr: string, t: string, note: string) => {
      at(start, () => pointAt(inviteRef.current));
      at(start + 650, () => {
        click();
        setEmail("");
        setModal(true);
      });
      at(start + 1000, () => pointAt(inputRef.current));
      type(start + 1500, addr);
      at(start + 2500, () => pointAt(sendRef.current));
      at(start + 3100, () => {
        click();
        setModal(false);
        setRows((r) => [...r, { n: addr, e: addr, r: "Invited", c: "#f0d49a", invited: true }]);
        log(t, note);
      });
    };

    at(0, () => {
      setRows(BASE);
      setModal(false);
      setEmail("");
      setFlagged(false);
      setLogs([]);
      setStage(0);
      setSettled(0);
      if (app.current) {
        const a = app.current.getBoundingClientRect();
        setCursor({ x: a.width * 0.72, y: a.height * 0.8 });
      }
    });
    at(150, () => log("00:00.0", "Persona: admin on a deadline · Chrome"));
    at(400, () => log("00:00.6", "Opened Settings → Members"));
    invite(500, FIRST, "00:03.4", `Invited ${FIRST}`);
    invite(3800, SECOND, "00:07.1", `Invited ${SECOND} (same person)`);
    at(7200, () => pointAt(seatsRef.current, 1, 0.1)); // agent reads the seat count
    at(7900, () => {
      click();
      setFlagged(true);
      log("00:07.9", "Assertion failed: 1 person, 2 paid seats", "fail");
    });
    at(8400, () => log("00:08.0", "Captured video, HAR, console, DOM"));
    at(9000, () => {
      setStage(1);
      log("00:08.4", "Filed FEE-1284 → Linear", "pass");
    });
    at(10200, () => {
      setStage(2);
      log("00:09.6", "Wrote regression test", "pass");
    });
    // the rest of the fleet keeps finishing around agent-07
    LATER.forEach((_, k) => at(600 + k * 620, () => setSettled(k + 1)));
    at(16000, () => setCycle((c) => c + 1));

    return () => timers.forEach(clearTimeout);
  }, [inView, cycle, pointAt]);

  const seats = 12 + (rows.length - BASE.length);
  const cells: Cell[] = Array.from({ length: JOURNEYS }, (_, i) => {
    if (i < SETTLED) return "pass";
    if (i === OURS) return flagged ? "fail" : "run";
    return LATER.indexOf(i) < settled ? "pass" : "run";
  });
  const passed = cells.filter((c) => c === "pass").length;
  const running = cells.filter((c) => c === "run").length;
  const isDupe = (i: number) => flagged && i >= BASE.length;

  return (
    <div ref={root}>
      <BrowserFrame
        url="app.helix.so/acme/settings/members"
        right={
          <span className="inline-flex items-center gap-1 font-mono text-[10px] text-fail">
            <span className="size-1.5 animate-pulse rounded-full bg-fail" />
            REC
          </span>
        }
      >
        <div className="grid grid-cols-[minmax(0,1fr)] md:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
          {/* ——— the app under test: Helix ——— */}
          <div ref={app} className="relative flex min-h-[440px] overflow-hidden bg-white text-[#18181b] md:border-r md:border-line">
            <div className="hidden lg:flex">
              <HelixSidebar active="members" />
            </div>
            <div className="flex min-w-0 flex-1 flex-col">
              <HelixTopbar crumb={["Settings", "Members"]} />
              <div className="flex-1 p-5">
                <div className="mb-4 flex items-start justify-between">
                  <div>
                    <div className="text-[18px] font-semibold tracking-[-0.02em]">Members</div>
                    <div
                      ref={seatsRef}
                      className={cn(
                        "mt-0.5 text-[12px] transition-colors",
                        flagged ? "font-medium text-fail" : "text-[#71717a]"
                      )}
                    >
                      <motion.span key={seats} initial={{ opacity: 0.2 }} animate={{ opacity: 1 }}>
                        {seats}
                      </motion.span>{" "}
                      of 15 seats · ${seats * 24}/mo
                    </div>
                  </div>
                  <span ref={inviteRef} className="rounded-md bg-[#18181b] px-3 py-1.5 text-[11.5px] font-medium text-white">
                    Invite
                  </span>
                </div>

                <div className="relative">
                  <div className="overflow-hidden rounded-lg border border-black/[0.07]">
                    <div className="grid grid-cols-[1.5fr_1fr] border-b border-black/[0.07] bg-[#fafaf9] px-3.5 py-2 text-[10.5px] font-medium text-[#71717a] sm:grid-cols-[1.4fr_1.5fr_0.8fr]">
                      <span>Name</span>
                      <span className="hidden sm:block">Email</span>
                      <span>Role</span>
                    </div>
                    <AnimatePresence initial={false}>
                      {rows.map((p, i) => (
                        <motion.div
                          key={`${cycle}-${p.e}-${i}`}
                          initial={{ opacity: 0, height: 0, backgroundColor: "rgba(42,69,255,0.08)" }}
                          animate={{
                            opacity: 1,
                            height: "auto",
                            backgroundColor: isDupe(i) ? "rgba(229,72,77,0.08)" : "rgba(255,255,255,0)",
                          }}
                          transition={{ duration: 0.5, ease: EASE }}
                          className="grid grid-cols-[1.5fr_1fr] items-center border-b border-black/[0.05] px-3.5 py-2.5 text-[12px] last:border-0 sm:grid-cols-[1.4fr_1.5fr_0.8fr]"
                        >
                          <span className="flex min-w-0 items-center gap-2 font-medium">
                            <Avatar name={p.invited ? "Y" : p.n} color={p.c} className="size-5" />
                            <span className="truncate">{p.invited ? "Yuki" : p.n}</span>
                          </span>
                          <span className={cn("hidden truncate sm:block", isDupe(i) ? "text-fail" : "text-[#71717a]")}>{p.e}</span>
                          <span>
                            {p.invited ? (
                              <span className="rounded-full bg-[#2a45ff]/10 px-1.5 py-px text-[10px] text-[#2a45ff]">Pending</span>
                            ) : (
                              <span className="text-[#52525b]">{p.r}</span>
                            )}
                          </span>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                  <AnimatePresence>
                    {flagged && (
                      <motion.div
                        initial={{ opacity: 0, scale: 1.04 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.35, ease: EASE }}
                        className="pointer-events-none absolute inset-x-[-4px] bottom-[-4px] h-[calc(2*41px+8px)] rounded-lg border-[1.5px] border-dashed border-fail"
                      >
                        <span className="absolute -top-2.5 right-2 rounded bg-fail px-1.5 py-px font-mono text-[9.5px] font-medium tracking-wide text-white">
                          BUG · FEE-1284
                        </span>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>

            {/* invite modal */}
            <AnimatePresence>
              {modal && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="absolute inset-0 z-[5] grid place-items-center bg-black/20"
                >
                  <motion.div
                    initial={{ scale: 0.96, y: 8 }}
                    animate={{ scale: 1, y: 0 }}
                    exit={{ scale: 0.97, opacity: 0 }}
                    transition={{ duration: 0.25, ease: EASE }}
                    className="w-[min(340px,88%)] rounded-xl bg-white p-5 shadow-[0_20px_50px_-12px_rgba(0,0,0,.35)]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[14px] font-semibold">Invite to Acme</span>
                      <X className="size-3.5 text-[#a1a1aa]" />
                    </div>
                    <div className="mt-1 text-[11.5px] text-[#71717a]">They&apos;ll get an email to join your workspace.</div>
                    <div className="mt-4 mb-1.5 text-[11px] font-medium">Email address</div>
                    <div
                      ref={inputRef}
                      className={cn(
                        "flex h-8 items-center rounded-md border px-2.5 text-[12px]",
                        email ? "border-[#18181b] ring-2 ring-black/5" : "border-black/[0.12]"
                      )}
                    >
                      {email ? (
                        <span>
                          {email}
                          <span className="ml-px inline-block h-3 w-px translate-y-0.5 animate-pulse bg-black" />
                        </span>
                      ) : (
                        <span className="text-[#a1a1aa]">name@company.com</span>
                      )}
                    </div>
                    <div className="mt-4 flex justify-end gap-2 text-[11.5px] font-medium">
                      <span className="rounded-md border border-black/[0.1] px-3 py-1.5">Cancel</span>
                      <span ref={sendRef} className="rounded-md bg-[#18181b] px-3 py-1.5 text-white">
                        Send invite
                      </span>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            <motion.div
              className="absolute top-0 left-0 z-10"
              animate={{ x: cursor.x, y: cursor.y }}
              transition={{ duration: 0.7, ease: [0.45, 0, 0.2, 1] }}
            >
              <AnimatePresence>
                <motion.span
                  key={clicks}
                  initial={{ scale: 0, opacity: 0.6 }}
                  animate={{ scale: 2.4, opacity: 0 }}
                  transition={{ duration: 0.5 }}
                  className="absolute -top-2 -left-2 size-5 rounded-full bg-signal/40"
                />
              </AnimatePresence>
              <Cursor label="agent-07" />
            </motion.div>
          </div>

          {/* ——— the Feena run panel ——— */}
          <div className="flex flex-col border-t border-line bg-card md:min-h-[360px] md:border-t-0">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-signal/50" />
                  <span className="relative inline-flex size-2 rounded-full bg-signal" />
                </span>
                <span className="text-[12.5px] font-medium text-ink">Run #48,213</span>
              </div>
              <span className="font-mono text-[10px] text-ink-3">us-west · chrome 131</span>
            </div>

            <div className="flex-1 space-y-1.5 px-4 py-3 font-mono text-[11px]">
              <AnimatePresence initial={false}>
                {logs.map((l) => (
                  <motion.div
                    key={`${cycle}-${l.id}`}
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, ease: EASE }}
                    className="flex gap-3"
                  >
                    <span className="shrink-0 text-ink-3/70">{l.t}</span>
                    <span
                      className={cn(
                        "truncate",
                        l.tone === "fail" && "text-fail",
                        l.tone === "pass" && "text-pass",
                        l.tone === "info" && "text-ink-2"
                      )}
                    >
                      {l.text}
                    </span>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            <div className="space-y-2 p-3">
              <AnimatePresence>
                {stage >= 1 && (
                  <motion.div
                    key={`bug-${cycle}`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.45, ease: EASE }}
                    className="rounded-lg border border-line bg-paper/60 p-3"
                  >
                    <div className="flex items-center gap-2 text-[11px] text-ink-3">
                      <Bug className="size-3.5 text-fail" />
                      <span className="font-mono">FEE-1284</span>
                      <span className="ml-auto rounded-full bg-fail/10 px-1.5 py-px font-mono text-[9.5px] text-fail">
                        P1 · billing
                      </span>
                    </div>
                    <div className="mt-1.5 text-[12.5px] leading-snug font-medium text-ink">
                      Email casing creates duplicate members and bills an extra seat
                    </div>
                    <div className="mt-2 flex items-center gap-3 font-mono text-[10px] text-ink-3">
                      <span className="flex items-center gap-1">
                        <Video className="size-3" /> 0:08
                      </span>
                      <span>6 steps</span>
                      <span>reproduced 3/3</span>
                    </div>
                  </motion.div>
                )}
                {stage >= 2 && (
                  <motion.div
                    key={`test-${cycle}`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.45, ease: EASE }}
                    className="overflow-hidden rounded-lg border border-[#2a2824] bg-[#171613]"
                  >
                    <div className="flex items-center gap-2 border-b border-white/8 px-3 py-2 font-mono text-[10px] text-white/50">
                      <FileCode2 className="size-3" />
                      invite-dedupe.spec.ts
                      <span className="ml-auto flex items-center gap-1 text-[#5fd69b]">
                        <Check className="size-3" /> added to suite
                      </span>
                    </div>
                    <TypedCode />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
        <GateBar cells={cells} passed={passed} running={running} flagged={flagged} />
      </BrowserFrame>
    </div>
  );
}

/* PR check bar: the whole fleet for this PR, and what it means for the merge. */
function GateBar({
  cells,
  passed,
  running,
  flagged,
}: {
  cells: Cell[];
  passed: number;
  running: number;
  flagged: boolean;
}) {
  return (
    <div className="flex h-11 items-center gap-4 border-t border-line bg-paper-2/60 px-3.5 font-mono text-[10.5px] text-ink-3">
      <span className="hidden shrink-0 items-center gap-1.5 sm:flex">
        <GitPullRequest className="size-3.5 text-ink-2" />
        <span className="text-ink-2">#482</span>
        <span className="hidden lg:inline">feat/bulk-invites</span>
      </span>

      <div className="hidden h-3.5 min-w-0 flex-1 items-center gap-[3px] md:flex" aria-hidden>
        {cells.map((c, i) => (
          <motion.span
            key={i}
            animate={{
              backgroundColor: c === "pass" ? "#1f8a5b" : c === "fail" ? "#e5484d" : "#2a45ff",
              opacity: c === "run" ? 0.35 : c === "pass" ? 0.55 : 1,
              scaleY: c === "fail" ? 1.25 : 1,
            }}
            transition={{ duration: 0.4, ease: EASE }}
            className={cn("h-full min-w-[3px] flex-1 rounded-[2px]", c === "run" && "animate-pulse")}
          />
        ))}
      </div>

      <span className="shrink-0 tabular-nums">
        <span className="text-ink-2">{passed}</span>/{JOURNEYS} journeys passed
        {running > 0 && <span className="hidden sm:inline"> · {running} running</span>}
      </span>

      <AnimatePresence mode="wait" initial={false}>
        {flagged ? (
          <motion.span
            key="blocked"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.3, ease: EASE }}
            className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-full bg-fail/10 px-2 py-0.5 font-medium text-fail md:ml-0"
          >
            <X className="size-3" /> Merge blocked
          </motion.span>
        ) : (
          <motion.span
            key="running"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.3, ease: EASE }}
            className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-full bg-signal/10 px-2 py-0.5 font-medium text-signal md:ml-0"
          >
            <span className="size-1.5 animate-pulse rounded-full bg-signal" /> Checks running
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}

const CODE: [string, string][] = [
  ["k", "test('invites dedupe by email', async ({ page }) => {"],
  ["p", "  await invite(page, 'Yuki@Acme.com')"],
  ["p", "  await invite(page, 'yuki@acme.com')"],
  ["p", "  await expect(members(page, /yuki@acme/i)).toHaveCount(1)"],
  ["k", "})"],
];

function TypedCode() {
  return (
    <pre className="overflow-hidden px-3 py-2.5 font-mono text-[10.5px] leading-[1.6]">
      {CODE.map(([kind, text], i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, clipPath: "inset(0 100% 0 0)" }}
          animate={{ opacity: 1, clipPath: "inset(0 0% 0 0)" }}
          transition={{ delay: 0.15 + i * 0.22, duration: 0.4, ease: "linear" }}
          className={cn("truncate", kind === "k" ? "text-[#c4a7ff]" : "text-[#a9a398]")}
        >
          {text}
        </motion.div>
      ))}
    </pre>
  );
}
