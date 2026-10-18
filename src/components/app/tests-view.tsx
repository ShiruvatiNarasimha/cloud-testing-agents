"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, ChevronDown, Download, FlaskConical, GitBranch, Loader2, Play, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { allFindings, ciConfig, findingAgent, testSource } from "@/lib/feena/findings";
import { ago, dateTime } from "@/lib/feena/format";
import { findings as findingActions, tests as testActions, useNow, useWorkspaceData, type Session } from "@/lib/feena/store";
import type { Project, RegressionTest } from "@/lib/feena/types";
import { zip } from "@/lib/feena/zip";
import { EmptyState, FindingStatusBadge, PageHeader, Stat } from "./bits";
import { CodeView } from "./code-view";

function sourceFor(session: Session, t: RegressionTest, now: number) {
  const project = session.db.projects.find((p) => p.id === t.projectId)!;
  const f = allFindings(session.db, now).find((x) => x.key === `${t.projectId}:${t.bugId}`);
  if (!f) return "";
  const ctx = findingAgent(session.db, f);
  return testSource(project, f, ctx?.run, ctx?.agent);
}

const PW_CONFIG = (project: Project) => `import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/feena',
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: process.env.BASE_URL ?? '${project.url}',
    trace: 'retain-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    { name: 'setup', testMatch: /auth\\.setup\\.ts/ },
    { name: 'chromium', use: { ...devices['Desktop Chrome'] }, dependencies: ['setup'] },
    { name: 'webkit', use: { ...devices['Desktop Safari'] }, dependencies: ['setup'] },
  ],
});
`;

const AUTH_SETUP = (project: Project) => `import { test as setup, expect } from '@playwright/test';

// Signs in once with your staging test account and saves the session.
setup('authenticate', async ({ page }) => {
  await page.goto('${project.access.loginUrl || "/login"}');
  await page.getByLabel('Email').fill(process.env.FEENA_TEST_EMAIL ?? '${project.access.accounts[0]?.username ?? "member@yourapp.test"}');
  await page.getByLabel('Password').fill(process.env.FEENA_TEST_PASSWORD!);
  await page.getByRole('button', { name: /sign in|log in/i }).click();
  await expect(page).not.toHaveURL(/login/);
  await page.context().storageState({ path: '.auth/member.json' });
});
`;

const FIXTURES = `import { test as base, expect } from '@playwright/test';

// Reads emails sent to your Feena inbox, for flows like password reset.
type Inbox = { latestLink(q: { to: string; subject: RegExp }): Promise<string> };

export const test = base.extend<{ inbox: Inbox; account: { email: string } }>({
  account: async ({}, use) => use({ email: process.env.FEENA_TEST_EMAIL ?? 'member@yourapp.test' }),
  inbox: async ({ request }, use) =>
    use({
      async latestLink({ to, subject }) {
        const res = await request.get('https://api.feena.dev/v1/inbox/latest', {
          params: { to, subject: subject.source },
          headers: { authorization: \`Bearer \${process.env.FEENA_API_KEY}\` },
        });
        return (await res.json()).link;
      },
    }),
});

export { expect };
`;

export function TestsView({ session }: { session: Session }) {
  const now = useNow();
  const { tests, projects } = useWorkspaceData(session);
  const findings = allFindings(session.db, now);
  const [running, setRunning] = useState<{ ids: string[]; done: number } | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [ci, setCi] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const last = (t: RegressionTest) => t.runs[t.runs.length - 1];
  const passing = tests.filter((t) => last(t)?.result === "pass").length;
  const failing = tests.length - passing;
  const lastRun = tests.reduce((m, t) => Math.max(m, last(t)?.at ?? 0), 0);
  const project = projects[0];

  function runSuite(ids = tests.map((t) => t.id)) {
    if (!ids.length) return;
    setRunning({ ids, done: 0 });
    let acc = 0;
    ids.forEach((id, i) => {
      const t = tests.find((x) => x.id === id)!;
      acc += Math.max(900, Math.min(2600, (last(t)?.ms ?? 2400) / 1.6));
      timers.current.push(
        setTimeout(() => {
          setRunning((r) => (r ? { ...r, done: i + 1 } : r));
          if (i === ids.length - 1) {
            testActions.record(ids);
            setRunning(null);
            const fails = ids.filter((x) => {
              const tt = tests.find((y) => y.id === x)!;
              return session.db.findingState[`${tt.projectId}:${tt.bugId}`]?.status !== "fixed";
            }).length;
            toast.add({
              title: fails ? `${fails} of ${ids.length} tests failing` : `All ${ids.length} tests passed`,
              description: fails ? "Failing tests point at bugs that aren't fixed yet." : "Every regression test passed against staging.",
              type: fails ? "warning" : "success",
            });
          }
        }, acc),
      );
    });
  }

  function exportZip() {
    if (!project) return;
    const files = [
      { name: "playwright.config.ts", content: PW_CONFIG(project) },
      { name: "tests/feena/auth.setup.ts", content: AUTH_SETUP(project) },
      { name: "tests/feena/fixtures.ts", content: FIXTURES },
      ...tests.map((t) => ({ name: t.file, content: sourceFor(session, t, now) })),
      { name: ".github/workflows/feena.yml", content: ciConfig(project) },
      {
        name: "tests/feena/README.md",
        content: `# Feena regression suite\n\n${tests.length} tests generated from confirmed findings on ${project.host}.\n\n\`\`\`sh\nnpm i -D @playwright/test\nnpx playwright install\nFEENA_TEST_PASSWORD=… npx playwright test\n\`\`\`\n\nEach test is plain Playwright. You can keep running them without a Feena account.\n`,
      },
    ];
    const blob = zip(files);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `feena-tests-${project.host.replace(/\W+/g, "-")}.zip`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const openTest = tests.find((t) => t.id === open);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Regression tests"
        description="Every confirmed bug becomes a deterministic Playwright test. A test fails until its bug is fixed, then guards against it coming back."
        actions={
          tests.length > 0 && (
            <>
              <DropdownMenu>
                <DropdownMenuTrigger className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-card px-3 text-[13px] font-medium text-ink transition-colors hover:bg-paper-2">
                  <Download className="size-3.5" /> Export <ChevronDown className="size-3.5 text-ink-3" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-[240px]">
                  <DropdownMenuItem onClick={exportZip}>
                    <Download /> Download suite (.zip)
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setCi(true)}>
                    <GitBranch /> Run in CI (GitHub Actions)
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <Button onClick={() => runSuite()} disabled={Boolean(running)} className="h-9 gap-1.5 px-3.5">
                {running ? <Loader2 className="size-3.5 animate-spin" /> : <Play className="size-3.5 fill-current" />}
                {running ? `Running ${running.done}/${running.ids.length}` : "Run suite"}
              </Button>
            </>
          )
        }
      />

      {tests.length === 0 ? (
        <EmptyState
          icon={FlaskConical}
          title="No regression tests yet"
          body="Open a finding and choose “Generate Playwright test”. Feena writes it from the failing steps, and you decide whether it joins the suite."
          action={
            <Link href="/app/findings" className="inline-flex h-9 items-center rounded-lg bg-ink px-3.5 text-[13px] font-medium text-paper hover:bg-ink/85">
              Review findings
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Tests" value={tests.length} sub="plain Playwright" />
            <Stat label="Passing" value={passing} tone={passing ? "pass" : undefined} sub="bug fixed and staying fixed" />
            <Stat label="Failing" value={failing} tone={failing ? "fail" : undefined} sub="bug not fixed yet" />
            <Stat label="Last run" value={lastRun ? ago(lastRun, now) : "never"} sub="also runs after every Feena run" />
          </div>

          <div className="overflow-hidden rounded-xl border border-line bg-card">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] table-fixed text-[13px]">
                <thead>
                  <tr className="border-b border-line bg-paper-2/40 text-left text-[11.5px] text-ink-3">
                    <th className="w-[40%] px-5 py-2.5 font-medium">Test</th>
                    <th className="w-[20%] px-3 py-2.5 font-medium">Finding</th>
                    <th className="w-[20%] px-3 py-2.5 font-medium">History</th>
                    <th className="px-3 py-2.5 text-right font-medium">Duration</th>
                    <th className="px-5 py-2.5 text-right font-medium">Result</th>
                  </tr>
                </thead>
                <tbody>
                  {tests.map((t) => {
                    const f = findings.find((x) => x.key === `${t.projectId}:${t.bugId}`);
                    const isRunning = running && running.ids.indexOf(t.id) === running.done;
                    const queued = running && running.ids.indexOf(t.id) > running.done;
                    const l = last(t);
                    return (
                      <tr key={t.id} onClick={() => setOpen(t.id)} className="cursor-pointer border-b border-line/70 transition-colors last:border-0 hover:bg-paper-2/40">
                        <td className="px-5 py-3">
                          <div className="truncate font-medium text-ink">{t.name}</div>
                          <div className="mt-0.5 truncate font-mono text-[11px] text-ink-3">{t.file}</div>
                        </td>
                        <td className="px-3 py-3">
                          {f && (
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-[11.5px] text-ink-2">{f.id}</span>
                              <FindingStatusBadge status={f.status} className="h-5 px-2 text-[10.5px]" />
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex gap-0.5">
                            {t.runs.slice(-14).map((r, i) => (
                              <span key={i} title={`${r.result} · ${dateTime(r.at)}`} className={cn("h-4 w-1.5 rounded-[2px]", r.result === "pass" ? "bg-pass" : "bg-fail")} />
                            ))}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-right font-mono text-[12px] text-ink-3">{((l?.ms ?? 0) / 1000).toFixed(1)}s</td>
                        <td className="px-5 py-3 text-right">
                          {isRunning ? (
                            <span className="inline-flex items-center gap-1.5 text-[12px] text-signal">
                              <Loader2 className="size-3.5 animate-spin" /> running
                            </span>
                          ) : queued ? (
                            <span className="text-[12px] text-ink-3">queued</span>
                          ) : l?.result === "pass" ? (
                            <span className="inline-flex items-center gap-1 text-[12px] font-medium text-pass">
                              <Check className="size-3.5" /> passed
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[12px] font-medium text-fail">
                              <X className="size-3.5" /> failed
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <Sheet open={Boolean(openTest)} onOpenChange={(v) => !v && setOpen(null)}>
        <SheetContent side="right" className="w-full gap-0 overflow-y-auto bg-paper p-0 sm:max-w-[720px] data-[side=right]:sm:max-w-[720px]">
          {openTest && (
            <>
              <SheetHeader className="border-b border-line px-6 py-5">
                <SheetTitle className="pr-8 text-[17px] tracking-tight">{openTest.name}</SheetTitle>
                <SheetDescription className="font-mono text-[11.5px]">{openTest.file}</SheetDescription>
              </SheetHeader>
              <div className="space-y-5 px-6 py-5">
                <div className="flex flex-wrap gap-2">
                  <Button onClick={() => runSuite([openTest.id])} disabled={Boolean(running)} className="h-8 gap-1.5 px-3 text-[12.5px]">
                    {running ? <Loader2 className="size-3.5 animate-spin" /> : <Play className="size-3 fill-current" />} Run this test
                  </Button>
                  <Link href={`/app/findings/${openTest.findingId}`} className="inline-flex h-8 items-center rounded-lg border border-line bg-card px-3 text-[12.5px] font-medium text-ink hover:bg-paper-2">
                    Open {openTest.findingId}
                  </Link>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      findingActions.removeTest(openTest.id);
                      setOpen(null);
                      toast.add({ title: "Test removed from the suite", type: "info" });
                    }}
                    className="ml-auto h-8 gap-1.5 px-2.5 text-[12.5px] text-ink-3 hover:text-fail"
                  >
                    <Trash2 className="size-3.5" /> Remove
                  </Button>
                </div>
                <CodeView code={sourceFor(session, openTest, now)} file={openTest.file} maxHeight={520} />
                <div className="rounded-xl border border-line bg-card">
                  <div className="border-b border-line px-4 py-3 text-[13px] font-medium text-ink">Run history</div>
                  <div className="max-h-[260px] divide-y divide-line overflow-y-auto">
                    {openTest.runs
                      .slice()
                      .reverse()
                      .map((r, i) => (
                        <div key={i} className="flex items-center gap-3 px-4 py-2 text-[12.5px]">
                          <span className={cn("size-1.5 rounded-full", r.result === "pass" ? "bg-pass" : "bg-fail")} />
                          <span className={r.result === "pass" ? "text-pass" : "text-fail"}>{r.result === "pass" ? "passed" : "failed"}</span>
                          <span className="font-mono text-[11.5px] text-ink-3">{(r.ms / 1000).toFixed(1)}s</span>
                          <span className="ml-auto font-mono text-[11px] text-ink-3">{dateTime(r.at)}</span>
                        </div>
                      ))}
                  </div>
                </div>
                <p className="text-[12px] text-ink-3">
                  Created by {openTest.createdBy} {ago(openTest.createdAt, now)}.
                </p>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      <Dialog open={ci} onOpenChange={setCi}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-[640px]">
          <DialogHeader>
            <DialogTitle>Run the suite in CI</DialogTitle>
            <DialogDescription>
              Add this workflow to your repository. It runs on every pull request and after each successful deploy. Store the test account password as the FEENA_TEST_PASSWORD secret.
            </DialogDescription>
          </DialogHeader>
          {project && <CodeView code={ciConfig(project)} language="yaml" file=".github/workflows/feena.yml" maxHeight={360} />}
          <div className="flex items-center justify-between gap-3">
            <span className="text-[12.5px] text-ink-3">The .zip export includes this file, the config and every test.</span>
            <Button onClick={exportZip} variant="outline" className="h-8 gap-1.5 bg-card px-3 text-[12.5px]">
              <Download className="size-3.5" /> Download .zip
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

