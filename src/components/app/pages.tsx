"use client";

/* Client entry points for each /app route. The shell guarantees a session
   before any of these render. */

import { useParams } from "next/navigation";
import { useSession } from "@/lib/feena/store";
import { FindingDetail, FindingsList } from "./findings-view";
import { NewProject } from "./new-project";
import { Overview, RunsList } from "./overview";
import { ProjectView } from "./project-view";
import { RunView } from "./run-view";
import { SessionView } from "./session-view";
import { IntegrationsView, SettingsView } from "./settings-view";
import { TestsView } from "./tests-view";

function useP() {
  return useParams<Record<string, string>>();
}

export function OverviewPage() {
  const s = useSession();
  return s ? <Overview session={s} /> : null;
}
export function RunsPage() {
  const s = useSession();
  return s ? <RunsList session={s} /> : null;
}
export function RunPage() {
  const s = useSession();
  const p = useP();
  return s ? <RunView key={p.runId} session={s} runId={p.runId} /> : null;
}
export function AgentPage() {
  const s = useSession();
  const p = useP();
  return s ? <SessionView key={`${p.runId}:${p.agentId}`} session={s} runId={p.runId} agentId={p.agentId} /> : null;
}
export function FindingsPage() {
  const s = useSession();
  return s ? <FindingsList session={s} /> : null;
}
export function FindingPage() {
  const s = useSession();
  const p = useP();
  return s ? <FindingDetail key={p.findingId} session={s} findingId={p.findingId} /> : null;
}
export function TestsPage() {
  const s = useSession();
  return s ? <TestsView session={s} /> : null;
}
export function NewProjectPage() {
  const s = useSession();
  return s ? <NewProject session={s} /> : null;
}
export function ProjectPage() {
  const s = useSession();
  const p = useP();
  return s ? <ProjectView key={p.projectId} session={s} projectId={p.projectId} /> : null;
}
export function SettingsPage() {
  const s = useSession();
  return s ? <SettingsView session={s} /> : null;
}
export function IntegrationsPage() {
  const s = useSession();
  return s ? <IntegrationsView session={s} /> : null;
}
